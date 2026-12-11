import * as React from 'react';
import { Keyboard, Platform, StyleSheet, Text } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import { getAnimatedStyle } from 'react-native-reanimated';
import { ReanimatedModal } from '../index';

// Safe-area mock that behaves like the real library on the one point AC1
// depends on: useSafeAreaInsets throws without a SafeAreaProvider above it.
// The provider supplies the (mutable) mocked insets.
const mockInsets = { top: 47, bottom: 34, left: 0, right: 0 };
jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context');
  const React2 = jest.requireActual('react');
  return {
    ...actual,
    SafeAreaProvider: ({ children }: { children?: React.ReactNode }) =>
      React2.createElement(
        actual.SafeAreaInsetsContext.Provider,
        { value: { ...mockInsets } },
        children
      ),
    useSafeAreaInsets: () => {
      const insets = React2.useContext(actual.SafeAreaInsetsContext);
      if (insets == null) {
        throw new Error(
          'No safe area value available. Make sure you are rendering `<SafeAreaProvider>` at the top of your app.'
        );
      }
      return insets;
    },
  };
});

const DURATION = 200;
const KB = 300;

type Entry = { name: string; fn: (e: unknown) => void; removed: boolean };
let entries: Entry[] = [];

const activeCount = () => entries.filter((e) => !e.removed).length;

const emit = async (name: string, event: unknown) => {
  await act(async () => {
    entries
      .filter((e) => e.name === name && !e.removed)
      .forEach((e) => e.fn(event));
  });
};

const advance = async (ms: number) => {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
};

const showIOS = (height = KB, duration = 250) =>
  emit('keyboardWillShow', {
    duration,
    easing: 'keyboard',
    endCoordinates: { height },
  });
const hideIOS = (duration = 250) =>
  emit('keyboardWillHide', {
    duration,
    easing: 'keyboard',
    endCoordinates: { height: 0 },
  });
const showAndroid = (height = KB) =>
  emit('keyboardDidShow', { duration: 0, endCoordinates: { height } });
const hideAndroid = () =>
  emit('keyboardDidHide', { duration: 0, endCoordinates: { height: 0 } });

const content = () => {
  const node = screen.getByTestId('m-content');
  return {
    ...(StyleSheet.flatten(node.props.style) as Record<string, unknown>),
    ...(getAnimatedStyle(node) as Record<string, unknown>),
  };
};
const bottom = () => (content().paddingBottom ?? 0) as number;

type Props = React.ComponentProps<typeof ReanimatedModal>;
const renderModal = (props: Partial<Props> = {}) =>
  render(
    <ReanimatedModal duration={DURATION} visible testID="m" {...props}>
      <Text>hello</Text>
    </ReanimatedModal>
  );

const openModal = async (props: Partial<Props> = {}) => {
  const utils = await renderModal(props);
  await advance(DURATION * 2);
  return utils;
};

beforeEach(() => {
  jest.useFakeTimers();
  entries = [];
  Object.assign(mockInsets, { top: 47, bottom: 34, left: 0, right: 0 });
  jest.spyOn(Keyboard, 'addListener').mockImplementation((name, fn) => {
    const entry: Entry = {
      name,
      fn: fn as (e: unknown) => void,
      removed: false,
    };
    entries.push(entry);
    return {
      remove: () => {
        entry.removed = true;
      },
    } as ReturnType<typeof Keyboard.addListener>;
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

const asAndroid = () => jest.replaceProperty(Platform, 'OS', 'android');

describe('AC1: no SafeAreaProvider in the app', () => {
  it('AC1: does not throw and renders the content', async () => {
    await renderModal();
    expect(screen.getByText('hello')).toBeTruthy();
  });

  it('AC1: does not throw with safeArea false either', async () => {
    await renderModal({ safeArea: false });
    expect(screen.getByText('hello')).toBeTruthy();
  });
});

describe('AC2: safe-area padding', () => {
  it('AC2: pads top 47 and bottom 34 by default', async () => {
    await openModal();
    expect(content().paddingTop).toBe(47);
    expect(content().paddingBottom).toBe(34);
  });

  it('AC2: pads left and right with the insets', async () => {
    mockInsets.left = 10;
    mockInsets.right = 12;
    await openModal({ safeArea: true });
    expect(content().paddingLeft).toBe(10);
    expect(content().paddingRight).toBe(12);
  });

  it('AC2: safeArea false leaves every side 0 or absent', async () => {
    await openModal({ safeArea: false });
    const c = content();
    for (const k of [
      'paddingTop',
      'paddingBottom',
      'paddingLeft',
      'paddingRight',
    ]) {
      expect(c[k] ?? 0).toBe(0);
    }
  });
});

describe('AC3: keyboard shows', () => {
  it('AC3: iOS keyboardWillShow moves the bottom offset to 300', async () => {
    await openModal();
    await showIOS();
    await advance(1000);
    expect(bottom()).toBe(KB);
  });

  it('AC3: Android keyboardDidShow moves the bottom offset to 300', async () => {
    asAndroid();
    await openModal();
    await showAndroid();
    await advance(1000);
    expect(bottom()).toBe(KB);
  });

  it('AC3: the keyboard replaces the inset, it is not added (max)', async () => {
    await openModal();
    await showIOS(20);
    await advance(1000);
    expect(bottom()).toBe(34);
  });

  it('AC3: with safeArea false the offset is the keyboard height', async () => {
    await openModal({ safeArea: false });
    await showIOS();
    await advance(1000);
    expect(bottom()).toBe(KB);
  });
});

describe('AC4: keyboard hides', () => {
  it('AC4: iOS hide returns the offset to the bottom inset 34', async () => {
    await openModal();
    await showIOS();
    await advance(1000);
    await hideIOS();
    await advance(1000);
    expect(bottom()).toBe(34);
  });

  it('AC4: Android hide returns the offset to 34', async () => {
    asAndroid();
    await openModal();
    await showAndroid();
    await advance(1000);
    await hideAndroid();
    await advance(1000);
    expect(bottom()).toBe(34);
  });

  it('AC4: with safeArea false hide returns the offset to 0', async () => {
    await openModal({ safeArea: false });
    await showIOS();
    await advance(1000);
    await hideIOS();
    await advance(1000);
    expect(bottom()).toBe(0);
  });
});

describe('AC5: avoidKeyboard false', () => {
  it('AC5: iOS events do not change the bottom offset', async () => {
    await openModal({ avoidKeyboard: false });
    await showIOS();
    await advance(1000);
    expect(bottom()).toBe(34);
  });

  it('AC5: Android events do not change the bottom offset', async () => {
    asAndroid();
    await openModal({ avoidKeyboard: false });
    await showAndroid();
    await advance(1000);
    expect(bottom()).toBe(34);
  });
});

describe('AC6: listeners are removed', () => {
  it('AC6: subscribes while open, so the check below is meaningful', async () => {
    await openModal();
    expect(activeCount()).toBeGreaterThan(0);
  });

  it('AC6: removes every listener after the modal closes', async () => {
    const { rerender } = await openModal();
    expect(activeCount()).toBeGreaterThan(0);
    await rerender(
      <ReanimatedModal duration={DURATION} visible={false} testID="m">
        <Text>hello</Text>
      </ReanimatedModal>
    );
    await advance(DURATION * 3);
    expect(activeCount()).toBe(0);
  });

  it('AC6: removes every listener on unmount', async () => {
    const { unmount } = await openModal();
    expect(activeCount()).toBeGreaterThan(0);
    await unmount();
    expect(activeCount()).toBe(0);
  });

  it('AC6: Android listeners are removed on unmount', async () => {
    asAndroid();
    const { unmount } = await openModal();
    expect(activeCount()).toBeGreaterThan(0);
    await unmount();
    expect(activeCount()).toBe(0);
  });
});

describe('AC7: animation duration', () => {
  it('AC7: iOS animates over the event duration (1000 ms)', async () => {
    await openModal();
    await showIOS(KB, 1000);
    await advance(500);
    const mid = bottom();
    expect(mid).toBeGreaterThan(34);
    expect(mid).toBeLessThan(KB);
    await advance(600);
    expect(bottom()).toBe(KB);
  });

  it('AC7: Android uses a fixed 250 ms', async () => {
    asAndroid();
    await openModal();
    await showAndroid();
    await advance(100);
    const mid = bottom();
    expect(mid).toBeGreaterThan(34);
    expect(mid).toBeLessThan(KB);
    await advance(200);
    expect(bottom()).toBe(KB);
  });
});

// NOT-REPRODUCIBLE-BY-TEST: Risks "Android window shrank" rule — it compares
// Dimensions window height before/after on a real adjustResize window; the
// jest Dimensions mock is static, so no honest test exists. Device only.
