import * as React from 'react';
import { Text } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import { Easing, getAnimatedStyle } from 'react-native-reanimated';
import { ReanimatedModal, VERSION } from '../index';

const DURATION = 200;

const advance = async (ms: number) => {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
};

type Props = React.ComponentProps<typeof ReanimatedModal>;

const modal = (props: Partial<Props> = {}) => (
  <ReanimatedModal duration={DURATION} testID="m" {...props}>
    <Text>hello</Text>
  </ReanimatedModal>
);

const contentStyle = () =>
  getAnimatedStyle(screen.getByTestId('m-content')) as {
    opacity?: number;
    transform?: Record<string, number>[];
  };
const opacity = () => contentStyle().opacity as number;
const translateY = () =>
  contentStyle().transform?.find((t) => 'translateY' in t)?.translateY;

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('AC1: easing prop', () => {
  it('AC1: Easing.linear gives ~0.5 at half the duration', async () => {
    await render(modal({ visible: true, easing: Easing.linear }));
    await advance(DURATION / 2);
    expect(opacity()).toBeCloseTo(0.5, 1);
  });

  it('AC1: the default easing (out cubic) is above 0.5 at half time', async () => {
    await render(modal({ visible: true }));
    await advance(DURATION / 2);
    expect(opacity()).toBeGreaterThan(0.6);
  });

  it('AC1: a custom easing function is used (ease-in is below 0.5)', async () => {
    await render(modal({ visible: true, easing: Easing.in(Easing.cubic) }));
    await advance(DURATION / 2);
    expect(opacity()).toBeLessThan(0.4);
  });

  it('AC1: easing also applies to closing', async () => {
    const { rerender } = await render(
      modal({ visible: true, easing: Easing.linear })
    );
    await advance(DURATION * 2);
    expect(opacity()).toBe(1);
    await rerender(modal({ visible: false, easing: Easing.linear }));
    await advance(DURATION / 2);
    expect(opacity()).toBeCloseTo(0.5, 1);
  });
});

describe('AC3: slide uses the live window height', () => {
  // Spy on the real module object (a namespace import is a per-file copy).
  const mockHeight = (height: number) =>
    jest
      .spyOn(require('react-native'), 'useWindowDimensions')
      .mockReturnValue({ width: 400, height, scale: 1, fontScale: 1 });

  it('AC3: starts offset by the mocked height 800', async () => {
    mockHeight(800);
    await render(modal({ visible: true, animation: 'slide' }));
    expect(translateY()).toBe(800);
  });

  it('AC3: after the height changes 800 -> 400 while closed, opens from 400', async () => {
    const spy = mockHeight(800);
    const { rerender } = await render(
      modal({ visible: false, animation: 'slide' })
    );
    spy.mockReturnValue({ width: 400, height: 400, scale: 1, fontScale: 1 });
    await rerender(modal({ visible: false, animation: 'slide' }));
    await rerender(modal({ visible: true, animation: 'slide' }));
    expect(translateY()).toBe(400);
  });
});

describe('AC5: version', () => {
  it('AC5: package.json version is 0.1.0-beta.1', () => {
    const pkg = require('../../package.json') as { version: string };
    expect(pkg.version).toBe('0.1.0-beta.1');
  });

  it('AC5: VERSION export equals package.json version', () => {
    const pkg = require('../../package.json') as { version: string };
    expect(VERSION).toBe('0.1.0-beta.1');
    expect(VERSION).toBe(pkg.version);
  });
});
