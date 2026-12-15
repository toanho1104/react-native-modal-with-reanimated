import * as React from 'react';
import { Keyboard, Platform, StyleSheet, Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { getAnimatedStyle } from 'react-native-reanimated';
import { ReanimatedModal, type ReanimatedModalRef, VERSION } from '../index';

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
        throw new Error('No safe area value available.');
      }
      return insets;
    },
  };
});

declare const __dirname: string;
type Fs = { readFileSync(p: string, enc: string): string };
const fs = jest.requireActual<Fs>('fs');
const root = `${__dirname}/../..`;

const DURATION = 200;
const KB = 300;

type Entry = { name: string; fn: (e: unknown) => void; removed: boolean };
let kbEntries: Entry[] = [];
let dimEntries: Entry[] = [];
let windowHeight = 800;

const emitTo = async (list: Entry[], name: string, event: unknown) => {
  await act(async () => {
    list
      .filter((e) => e.name === name && !e.removed)
      .forEach((e) => e.fn(event));
  });
};
const advance = async (ms: number) => {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
};
const showAndroid = (height = KB) =>
  emitTo(kbEntries, 'keyboardDidShow', {
    duration: 0,
    endCoordinates: { height },
  });

const styleOf = (id: string) => {
  const node = screen.getByTestId(id);
  return {
    ...(StyleSheet.flatten(node.props.style) as Record<string, unknown>),
    ...(getAnimatedStyle(node) as Record<string, unknown>),
  };
};
const animatedOf = (id: string) =>
  getAnimatedStyle(screen.getByTestId(id)) as Record<string, unknown>;

type Props = React.ComponentProps<typeof ReanimatedModal>;
const modal = (props: Partial<Props> = {}) => (
  <ReanimatedModal duration={DURATION} testID="m" {...props}>
    <Text>hello</Text>
  </ReanimatedModal>
);
const openModal = async (props: Partial<Props> = {}) => {
  const utils = await render(modal({ visible: true, ...props }));
  await advance(DURATION * 2);
  return utils;
};

const findProp = (id: string, prop: string, hidden = false) => {
  type N = { props: Record<string, unknown>; parent: N | null };
  let node: N | null = screen.getByTestId(id, { hidden }) as unknown as N;
  while (node) {
    if (node.props[prop] !== undefined) {
      return node.props[prop];
    }
    node = node.parent;
  }
  return undefined;
};

beforeEach(() => {
  jest.useFakeTimers();
  kbEntries = [];
  dimEntries = [];
  windowHeight = 800;
  Object.assign(mockInsets, { top: 47, bottom: 34, left: 0, right: 0 });
  jest.spyOn(Keyboard, 'addListener').mockImplementation((name, fn) => {
    const entry: Entry = {
      name,
      fn: fn as (e: unknown) => void,
      removed: false,
    };
    kbEntries.push(entry);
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

const mockDimensions = () => {
  const rn = require('react-native');
  jest.spyOn(rn.Dimensions, 'get').mockImplementation(() => ({
    width: 400,
    height: windowHeight,
    scale: 1,
    fontScale: 1,
  }));
  jest
    .spyOn(rn.Dimensions, 'addEventListener')
    .mockImplementation((name: unknown, fn: unknown) => {
      const entry: Entry = {
        name: name as string,
        fn: fn as (e: unknown) => void,
        removed: false,
      };
      dimEntries.push(entry);
      return {
        remove: () => {
          entry.removed = true;
        },
      };
    });
};

describe('AC1: content and layout layers', () => {
  it('AC1: content has opacity/transform and no padding keys', async () => {
    await openModal({ animation: 'slide' });
    const s = styleOf('m-content');
    expect(s.opacity).toBe(1);
    expect(s.transform).toBeDefined();
    const keys = Object.keys(s).filter((k) => k.startsWith('padding'));
    expect(keys).toEqual([]);
  });

  it('AC1: layout pads top/left/right from insets and bottom = inset', async () => {
    Object.assign(mockInsets, { top: 47, bottom: 34, left: 5, right: 7 });
    await openModal();
    const s = styleOf('m-layout');
    expect(s.paddingTop).toBe(47);
    expect(s.paddingLeft).toBe(5);
    expect(s.paddingRight).toBe(7);
    expect(s.paddingBottom).toBe(34);
  });

  it('AC1: layout has no padding insets when safeArea is false', async () => {
    await openModal({ safeArea: false });
    const s = styleOf('m-layout');
    expect(s.paddingTop ?? 0).toBe(0);
    expect(s.paddingBottom ?? 0).toBe(0);
  });

  it('AC1: layout paddingBottom = max(inset, keyboard) on Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await openModal();
    await showAndroid(KB);
    await advance(400);
    expect(styleOf('m-layout').paddingBottom).toBe(KB);
  });

  it('AC1: both layers use box-none pointer events', async () => {
    await openModal();
    expect(screen.getByTestId('m-content').props.pointerEvents).toBe(
      'box-none'
    );
    expect(screen.getByTestId('m-layout').props.pointerEvents).toBe('box-none');
  });
});

describe('AC2: layout style is independent of progress', () => {
  it('AC2: layout paddingBottom is constant while content animates', async () => {
    await render(modal({ visible: true, animation: 'slide' }));
    const layoutBottoms: unknown[] = [];
    const transforms: string[] = [];
    for (let i = 0; i < 5; i++) {
      await advance(DURATION / 5);
      layoutBottoms.push(styleOf('m-layout').paddingBottom);
      transforms.push(JSON.stringify(animatedOf('m-content').transform));
    }
    expect(new Set(layoutBottoms)).toEqual(new Set([34]));
    expect(new Set(transforms).size).toBeGreaterThan(1);
  });

  it('AC2: layout paddingBottom stays constant while closing', async () => {
    const { rerender } = await openModal();
    await rerender(modal({ visible: false }));
    const seen: unknown[] = [];
    const opacities: unknown[] = [];
    for (let i = 0; i < 3; i++) {
      await advance(40);
      seen.push(styleOf('m-layout').paddingBottom);
      opacities.push(animatedOf('m-content').opacity);
    }
    expect(new Set(seen)).toEqual(new Set([34]));
    expect(new Set(opacities).size).toBeGreaterThan(1);
  });

  it('AC2: whole layout style is unchanged while progress animates', async () => {
    await render(modal({ visible: true, animation: 'slide' }));
    const snaps: string[] = [];
    const transforms: string[] = [];
    for (let i = 0; i < 5; i++) {
      await advance(DURATION / 5);
      snaps.push(JSON.stringify(styleOf('m-layout')));
      transforms.push(JSON.stringify(animatedOf('m-content').transform));
    }
    expect(new Set(snaps).size).toBe(1);
    expect(new Set(transforms).size).toBeGreaterThan(1);
  });
});

describe('AC3: contentStyle goes to the layout view', () => {
  it('AC3: justifyContent flex-end appears on layout', async () => {
    await openModal({ contentStyle: { justifyContent: 'flex-end' } });
    expect(styleOf('m-layout').justifyContent).toBe('flex-end');
  });

  it('AC3: content layer does not receive contentStyle', async () => {
    await openModal({ contentStyle: { justifyContent: 'flex-end' } });
    expect(styleOf('m-content').justifyContent).toBeUndefined();
  });

  it('AC3: layout keeps flex 1 and centered defaults', async () => {
    await openModal();
    const s = styleOf('m-layout');
    expect(s.flex).toBe(1);
    expect(s.alignItems).toBe('center');
    expect(s.justifyContent).toBe('center');
  });
});

describe('AC4: backdrop accessibility', () => {
  it('AC4: role button with default label Close', async () => {
    await openModal();
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  it('AC4: custom backdropAccessibilityLabel is used', async () => {
    await openModal({ backdropAccessibilityLabel: 'Đóng' });
    expect(screen.getByRole('button', { name: 'Đóng' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  it('AC4: closeOnBackdropPress false hides the backdrop from a11y', async () => {
    await openModal({ closeOnBackdropPress: false });
    expect(findProp('m-backdrop', 'accessible', true)).toBe(false);
    expect(findProp('m-backdrop', 'importantForAccessibility', true)).toBe(
      'no-hide-descendants'
    );
    expect(
      screen.queryByRole('button', { name: 'Close', hidden: true })
    ).toBeNull();
  });

  it('AC4: closeOnBackdropPress true does not hide descendants', async () => {
    await openModal();
    expect(findProp('m-backdrop', 'importantForAccessibility')).not.toBe(
      'no-hide-descendants'
    );
  });
});

describe('AC5: no duplicate onClose while closing', () => {
  it('AC5: uncontrolled, repeated backdrop press during exit calls onClose once', async () => {
    const onClose = jest.fn();
    const ref = React.createRef<ReanimatedModalRef>();
    await render(modal({ onClose, ref }));
    await act(async () => {
      ref.current?.open();
    });
    await advance(DURATION * 2);
    await fireEvent.press(screen.getByTestId('m-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
    await advance(20);
    expect(screen.queryByTestId('m-content')).not.toBeNull();
    await fireEvent.press(screen.getByTestId('m-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('AC5: uncontrolled, onRequestClose during exit calls onClose once', async () => {
    const onClose = jest.fn();
    const ref = React.createRef<ReanimatedModalRef>();
    await render(modal({ onClose, ref }));
    await act(async () => {
      ref.current?.open();
    });
    await advance(DURATION * 2);
    await fireEvent.press(screen.getByTestId('m-backdrop'));
    await advance(20);
    await act(async () => {
      (findProp('m-backdrop', 'onRequestClose') as () => void)();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('AC5: controlled, backdrop press after visible=false calls nothing', async () => {
    const onClose = jest.fn();
    const { rerender } = await openModal({ onClose });
    await rerender(modal({ visible: false, onClose }));
    await advance(20);
    await fireEvent.press(screen.getByTestId('m-backdrop'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('AC5: controlled, onRequestClose after visible=false calls nothing', async () => {
    const onClose = jest.fn();
    const { rerender } = await openModal({ onClose });
    await rerender(modal({ visible: false, onClose }));
    await advance(20);
    await act(async () => {
      (findProp('m-backdrop', 'onRequestClose') as () => void)();
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('AC5: controlled, press while open still calls onClose', async () => {
    const onClose = jest.fn();
    await openModal({ onClose });
    await fireEvent.press(screen.getByTestId('m-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('AC6: Android baseline follows Dimensions changes', () => {
  it('AC6: offset applies after window height changed 800 -> 400', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    mockDimensions();
    await openModal();
    windowHeight = 400;
    await emitTo(dimEntries, 'change', {
      window: { width: 400, height: 400, scale: 1, fontScale: 1 },
      screen: { width: 400, height: 400, scale: 1, fontScale: 1 },
    });
    await showAndroid(KB);
    await advance(400);
    expect(styleOf('m-layout').paddingBottom).toBe(KB);
  });

  it('AC6: subscribes to Dimensions change on Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    mockDimensions();
    await openModal();
    expect(dimEntries.some((e) => e.name === 'change' && !e.removed)).toBe(
      true
    );
  });

  it('AC6: Keyboard and Dimensions listeners are removed on unmount', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    mockDimensions();
    const { unmount } = await openModal();
    expect(dimEntries.length).toBeGreaterThan(0);
    expect(kbEntries.length).toBeGreaterThan(0);
    await unmount();
    expect(dimEntries.every((e) => e.removed)).toBe(true);
    expect(kbEntries.every((e) => e.removed)).toBe(true);
  });

  it('AC6: a shrunk window (adjustResize) still skips the offset', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    mockDimensions();
    await openModal();
    windowHeight = 500;
    await showAndroid(KB);
    await advance(400);
    expect(styleOf('m-layout').paddingBottom).toBe(34);
  });
});

describe('AC8: README and version', () => {
  const readme = fs.readFileSync(`${root}/README.md`, 'utf8');

  it('AC8: props table lists backdropAccessibilityLabel', () => {
    const row = readme
      .split('\n')
      .find(
        (l) => /^\s*\|/.test(l) && l.includes('`backdropAccessibilityLabel`')
      );
    expect(row).toBeDefined();
    expect(row).toContain("'Close'");
  });

  it('AC8: Testing section lists ${testID}-layout', () => {
    const testing = readme.slice(readme.indexOf('## Testing'));
    expect(testing).toContain('${testID}-layout');
  });

  it('AC8: package.json version is 0.1.0-beta.3', () => {
    const pkg = JSON.parse(fs.readFileSync(`${root}/package.json`, 'utf8')) as {
      version: string;
    };
    expect(pkg.version).toBe('0.1.0-beta.3');
  });

  it('AC8: VERSION is 0.1.0-beta.3', () => {
    expect(VERSION).toBe('0.1.0-beta.3');
  });
});
