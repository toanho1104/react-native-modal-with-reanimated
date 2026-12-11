import { Text } from 'react-native';
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react-native';
import { ReanimatedModal, useReanimatedModal } from '../index';

const DURATION = 200;

const advance = async (ms: number) => {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
};

type Api = ReturnType<typeof useReanimatedModal>;

const Harness = ({ apiRef }: { apiRef: { current: Api | null } }) => {
  const modal = useReanimatedModal();
  apiRef.current = modal;
  return (
    <ReanimatedModal duration={DURATION} {...modal.props}>
      <Text testID="body">hello</Text>
    </ReanimatedModal>
  );
};

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('AC7: useReanimatedModal', () => {
  it('AC7: starts closed and returns isOpen, open, close, props', async () => {
    const { result } = await renderHook(() => useReanimatedModal());
    expect(result.current.isOpen).toBe(false);
    expect(typeof result.current.open).toBe('function');
    expect(typeof result.current.close).toBe('function');
    expect(result.current.props.visible).toBe(false);
    expect(typeof result.current.props.onClose).toBe('function');
  });

  it('AC7: open() sets isOpen and shows the modal', async () => {
    const apiRef: { current: Api | null } = { current: null };
    await render(<Harness apiRef={apiRef} />);
    expect(screen.queryByTestId('body')).toBeNull();
    await act(async () => {
      apiRef.current?.open();
    });
    expect(apiRef.current?.isOpen).toBe(true);
    expect(screen.getByTestId('body')).toBeTruthy();
  });

  it('AC7: close() sets isOpen false and unmounts after the animation', async () => {
    const apiRef: { current: Api | null } = { current: null };
    await render(<Harness apiRef={apiRef} />);
    await act(async () => {
      apiRef.current?.open();
    });
    await advance(DURATION * 2);
    await act(async () => {
      apiRef.current?.close();
    });
    expect(apiRef.current?.isOpen).toBe(false);
    expect(screen.getByTestId('body')).toBeTruthy();
    await advance(DURATION * 2);
    expect(screen.queryByTestId('body')).toBeNull();
  });

  it('AC7: a backdrop press closes it', async () => {
    const apiRef: { current: Api | null } = { current: null };
    await render(<Harness apiRef={apiRef} />);
    await act(async () => {
      apiRef.current?.open();
    });
    await advance(DURATION * 2);
    await fireEvent.press(screen.getByTestId('reanimated-modal-backdrop'));
    expect(apiRef.current?.isOpen).toBe(false);
    await advance(DURATION * 2);
    expect(screen.queryByTestId('body')).toBeNull();
  });

  it('AC7: props.onClose closes it', async () => {
    const apiRef: { current: Api | null } = { current: null };
    await render(<Harness apiRef={apiRef} />);
    await act(async () => {
      apiRef.current?.open();
    });
    await act(async () => {
      apiRef.current?.props.onClose();
    });
    expect(apiRef.current?.isOpen).toBe(false);
  });
});
