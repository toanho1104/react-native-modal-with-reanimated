import * as React from 'react';
import { Text, View } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { getAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { ReanimatedModal, type ReanimatedModalRef } from '../index';

const DURATION = 200;

const advance = async (ms: number) => {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
};

const findModal = () =>
  screen.container.queryAll((node) => node.type === 'Modal')[0];

type Props = React.ComponentProps<typeof ReanimatedModal>;

const Body = () => <Text testID="body">hello</Text>;

const renderModal = (props: Partial<Props> = {}) =>
  render(
    <ReanimatedModal duration={DURATION} {...props}>
      <Body />
    </ReanimatedModal>
  );

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('AC1: closed', () => {
  it('AC1: mounts no Modal content while visible is false', async () => {
    await renderModal({ visible: false });
    expect(screen.queryByTestId('body')).toBeNull();
    expect(findModal()).toBeUndefined();
  });

  it('AC1: mounts nothing without the backdrop either', async () => {
    await renderModal({ visible: false });
    expect(screen.queryByTestId('reanimated-modal-backdrop')).toBeNull();
  });
});

describe('AC2: opening', () => {
  it('AC2: mounts a transparent Modal with animationType none and the children', async () => {
    await renderModal({ visible: true });
    const modal = findModal();
    expect(modal).toBeDefined();
    expect(modal?.props.transparent).toBe(true);
    expect(modal?.props.animationType).toBe('none');
    expect(screen.getByTestId('body')).toBeTruthy();
  });

  it('AC2: mounts after visible turns from false to true', async () => {
    const { rerender } = await renderModal({ visible: false });
    expect(screen.queryByTestId('body')).toBeNull();
    await rerender(
      <ReanimatedModal duration={DURATION} visible>
        <Body />
      </ReanimatedModal>
    );
    expect(screen.getByTestId('body')).toBeTruthy();
  });

  it('AC2: calls onOpened once, only after duration ms', async () => {
    const onOpened = jest.fn();
    await renderModal({ visible: true, onOpened });
    await advance(DURATION / 2);
    expect(onOpened).toHaveBeenCalledTimes(0);
    await advance(DURATION);
    expect(onOpened).toHaveBeenCalledTimes(1);
    await advance(DURATION * 2);
    expect(onOpened).toHaveBeenCalledTimes(1);
  });
});

describe('AC3: closing', () => {
  const openThenClose = async (props: Partial<Props> = {}) => {
    const { rerender } = await renderModal({ visible: true, ...props });
    await advance(DURATION * 2);
    await rerender(
      <ReanimatedModal duration={DURATION} {...props} visible={false}>
        <Body />
      </ReanimatedModal>
    );
  };

  it('AC3: keeps the content mounted until the exit animation ends', async () => {
    const onClosed = jest.fn();
    await openThenClose({ onClosed });
    expect(screen.getByTestId('body')).toBeTruthy();
    await advance(DURATION / 2);
    expect(screen.getByTestId('body')).toBeTruthy();
    expect(onClosed).toHaveBeenCalledTimes(0);
  });

  it('AC3: unmounts and calls onClosed once after duration ms', async () => {
    const onClosed = jest.fn();
    await openThenClose({ onClosed });
    await advance(DURATION * 2);
    expect(screen.queryByTestId('body')).toBeNull();
    expect(findModal()).toBeUndefined();
    expect(onClosed).toHaveBeenCalledTimes(1);
    await advance(DURATION * 2);
    expect(onClosed).toHaveBeenCalledTimes(1);
  });

  it('AC3: does not call onClosed on the first render with visible false', async () => {
    const onClosed = jest.fn();
    await renderModal({ visible: false, onClosed });
    await advance(DURATION * 2);
    expect(onClosed).toHaveBeenCalledTimes(0);
  });
});

describe('AC4: backdrop press', () => {
  it('AC4: calls onClose on a backdrop press (default testID)', async () => {
    const onClose = jest.fn();
    await renderModal({ visible: true, onClose });
    await fireEvent.press(screen.getByTestId('reanimated-modal-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('AC4: uses `${testID}-backdrop` when testID is given', async () => {
    const onClose = jest.fn();
    await renderModal({ visible: true, onClose, testID: 'm' });
    await fireEvent.press(screen.getByTestId('m-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('AC4: does not call onClose when closeOnBackdropPress is false', async () => {
    const onClose = jest.fn();
    await renderModal({
      visible: true,
      onClose,
      closeOnBackdropPress: false,
    });
    await fireEvent.press(
      screen.getByTestId('reanimated-modal-backdrop', { hidden: true })
    );
    expect(onClose).toHaveBeenCalledTimes(0);
  });

  it('AC4: controlled mode never closes itself on a backdrop press', async () => {
    await renderModal({ visible: true, onClose: jest.fn() });
    await fireEvent.press(screen.getByTestId('reanimated-modal-backdrop'));
    await advance(DURATION * 3);
    expect(screen.getByTestId('body')).toBeTruthy();
  });
});

describe('AC5: Android back', () => {
  it('AC5: Modal onRequestClose calls onClose', async () => {
    const onClose = jest.fn();
    await renderModal({ visible: true, onClose });
    const modal = findModal();
    await act(async () => {
      modal?.props.onRequestClose();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('AC5: controlled mode stays open after onRequestClose', async () => {
    await renderModal({ visible: true, onClose: jest.fn() });
    await act(async () => {
      findModal()?.props.onRequestClose();
    });
    await advance(DURATION * 3);
    expect(screen.getByTestId('body')).toBeTruthy();
  });
});

describe('AC6: uncontrolled via ref', () => {
  const renderWithRef = async (props: Partial<Props> = {}) => {
    const ref = React.createRef<ReanimatedModalRef>();
    await render(
      <ReanimatedModal ref={ref} duration={DURATION} {...props}>
        <Body />
      </ReanimatedModal>
    );
    return ref;
  };

  it('AC6: is closed until ref.open() is called', async () => {
    await renderWithRef();
    expect(screen.queryByTestId('body')).toBeNull();
  });

  it('AC6: open() mounts, close() unmounts after the exit animation', async () => {
    const onOpened = jest.fn();
    const onClosed = jest.fn();
    const ref = await renderWithRef({ onOpened, onClosed });
    await act(async () => {
      ref.current?.open();
    });
    expect(screen.getByTestId('body')).toBeTruthy();
    await advance(DURATION * 2);
    expect(onOpened).toHaveBeenCalledTimes(1);
    await act(async () => {
      ref.current?.close();
    });
    expect(screen.getByTestId('body')).toBeTruthy();
    await advance(DURATION * 2);
    expect(screen.queryByTestId('body')).toBeNull();
    expect(onClosed).toHaveBeenCalledTimes(1);
  });

  it('AC6: a backdrop press closes it and calls onClose', async () => {
    const onClose = jest.fn();
    const ref = await renderWithRef({ onClose });
    await act(async () => {
      ref.current?.open();
    });
    await advance(DURATION * 2);
    await fireEvent.press(screen.getByTestId('reanimated-modal-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
    await advance(DURATION * 2);
    expect(screen.queryByTestId('body')).toBeNull();
  });

  it('AC6: onRequestClose closes it too', async () => {
    const ref = await renderWithRef();
    await act(async () => {
      ref.current?.open();
    });
    await advance(DURATION * 2);
    await act(async () => {
      findModal()?.props.onRequestClose();
    });
    await advance(DURATION * 2);
    expect(screen.queryByTestId('body')).toBeNull();
  });
});

describe('AC8: renderBackdrop', () => {
  it('AC8: renders the custom node in place of the default backdrop', async () => {
    await renderModal({
      visible: true,
      renderBackdrop: () => <View testID="custom-backdrop" />,
    });
    expect(screen.getByTestId('custom-backdrop')).toBeTruthy();
    expect(screen.queryByTestId('reanimated-modal-backdrop')).toBeNull();
  });

  it('AC8: passes a progress SharedValue that ends at 1 when open', async () => {
    let progress: SharedValue<number> | undefined;
    await renderModal({
      visible: true,
      renderBackdrop: (p) => {
        progress = p;
        return <View testID="custom-backdrop" />;
      },
    });
    expect(progress).toBeDefined();
    await advance(DURATION * 2);
    expect(progress?.value).toBe(1);
  });

  it('AC8: a backdrop press still calls onClose', async () => {
    const onClose = jest.fn();
    await renderModal({
      visible: true,
      onClose,
      renderBackdrop: () => <View testID="custom-backdrop" />,
    });
    // The press target stays the `${testID}-backdrop` Pressable
    // (default: reanimated-modal-backdrop) wrapping the custom node.
    await fireEvent.press(screen.getByTestId('custom-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('AC9: animation presets', () => {
  // NEEDS-CONFIRMATION: the content wrapper testID is not named in the spec;
  // these tests assume `${testID}-content` (see test-report.md).
  const contentStyle = () =>
    getAnimatedStyle(screen.getByTestId('m-content')) as {
      opacity?: number;
      transform?: Record<string, number>[];
    };
  const translateY = () =>
    contentStyle().transform?.find((t) => 'translateY' in t)?.translateY;
  const scale = () =>
    contentStyle().transform?.find((t) => 'scale' in t)?.scale;

  it('AC9: fade ends at opacity 1', async () => {
    await renderModal({ visible: true, animation: 'fade', testID: 'm' });
    await advance(DURATION * 2);
    expect(contentStyle().opacity).toBe(1);
  });

  it('AC9: fade is the default animation', async () => {
    await renderModal({ visible: true, testID: 'm' });
    await advance(DURATION * 2);
    expect(contentStyle().opacity).toBe(1);
  });

  it('AC9: slide ends at opacity 1 and translateY 0', async () => {
    await renderModal({ visible: true, animation: 'slide', testID: 'm' });
    await advance(DURATION * 2);
    expect(contentStyle().opacity).toBe(1);
    expect(translateY()).toBe(0);
  });

  it('AC9: slide starts offset by the screen height', async () => {
    const { Dimensions } = require('react-native');
    await renderModal({ visible: true, animation: 'slide', testID: 'm' });
    expect(translateY()).toBe(Dimensions.get('window').height);
  });

  it('AC9: scale ends at opacity 1 and scale 1', async () => {
    await renderModal({ visible: true, animation: 'scale', testID: 'm' });
    await advance(DURATION * 2);
    expect(contentStyle().opacity).toBe(1);
    expect(scale()).toBe(1);
  });

  it('AC9: scale starts below 1', async () => {
    await renderModal({ visible: true, animation: 'scale', testID: 'm' });
    const start = scale();
    expect(start).toBeDefined();
    expect(start as number).toBeLessThan(1);
  });
});
