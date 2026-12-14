import * as React from 'react';
import { Text } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import * as reanimated from 'react-native-reanimated';

const { Easing, getAnimatedStyle } = reanimated;
import { ReanimatedModal } from '../index';
import { EXIT_DURATION_RATIO, getContentStyle } from '../animations';

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  const wrapped: Record<string, unknown> = {};
  for (const key of Reflect.ownKeys(actual)) {
    const d = Object.getOwnPropertyDescriptor(actual, key);
    if (d) {
      Object.defineProperty(wrapped, key, { ...d, configurable: true });
    }
  }
  Object.defineProperty(wrapped, 'withSpring', {
    value: jest.fn(actual.withSpring),
    enumerable: true,
    configurable: true,
  });
  Object.defineProperty(wrapped, 'withTiming', {
    value: jest.fn(actual.withTiming),
    enumerable: true,
    configurable: true,
  });
  return wrapped;
});

declare const __dirname: string;
type Fs = { readFileSync(p: string, enc: string): string };
const fs = jest.requireActual<Fs>('fs');
const root = `${__dirname}/../..`;

const DURATION = 250;
const EXIT = 200;
const SETTLE = DURATION * 1.5 + 400;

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

type Style = { opacity?: number; transform?: Record<string, number>[] };
const opacity = () =>
  (getAnimatedStyle(screen.getByTestId('m-content')) as Style)
    .opacity as number;

type TimingOpts = { duration?: number; easing?: (t: number) => number };
const timing = () => jest.mocked(reanimated.withTiming);
const spring = () => jest.mocked(reanimated.withSpring);
const closeCall = () => timing().mock.calls.find((c) => c[0] === 0);
const openCall = () => timing().mock.calls.find((c) => c[0] === 1);

const openThenClose = async (props: Partial<Props> = {}) => {
  const view = await render(modal({ visible: true, ...props }));
  await advance(SETTLE);
  timing().mockClear();
  spring().mockClear();
  await view.rerender(modal({ visible: false, ...props }));
};

beforeEach(() => {
  jest.useFakeTimers();
});

const actualMotion = jest.requireActual('react-native-reanimated');

afterEach(() => {
  jest.mocked(reanimated.withSpring).mockReset();
  jest
    .mocked(reanimated.withSpring)
    .mockImplementation(actualMotion.withSpring);
  jest.mocked(reanimated.withTiming).mockReset();
  jest
    .mocked(reanimated.withTiming)
    .mockImplementation(actualMotion.withTiming);
  jest.useRealTimers();
});

describe('AC1: default exit is 80% of duration with ease-in', () => {
  it('AC1: close is withTiming(0, { duration: 200, easing }) for duration 250', async () => {
    await openThenClose();
    const opts = closeCall()?.[1] as TimingOpts;
    expect(opts.duration).toBe(EXIT);
    expect(typeof opts.easing).toBe('function');
  });

  it('AC1: the close easing is ease-in (moves less than half at half time)', async () => {
    await openThenClose();
    const easing = (closeCall()?.[1] as TimingOpts).easing as (
      t: number
    ) => number;
    expect(easing(0.5)).toBeLessThan(0.5);
  });

  it('AC1: progress after half the exit time is above 0.5', async () => {
    await openThenClose();
    await advance(EXIT / 2);
    expect(opacity()).toBeGreaterThan(0.5);
    expect(opacity()).toBeLessThan(1);
  });

  it('AC1: unmounts and calls onClosed after 200 ms, not before', async () => {
    const onClosed = jest.fn();
    await openThenClose({ onClosed });
    await advance(EXIT - 50);
    expect(screen.queryByTestId('m-content')).not.toBeNull();
    expect(onClosed).not.toHaveBeenCalled();
    await advance(60);
    expect(screen.queryByTestId('m-content')).toBeNull();
    expect(onClosed).toHaveBeenCalledTimes(1);
  });

  it('AC1: the ratio constant is 0.8', () => {
    expect(EXIT_DURATION_RATIO).toBe(0.8);
  });

  it.each(['fade', 'slide', 'scale'] as const)(
    'AC1: %s closes with duration 200 by default',
    async (animation) => {
      await openThenClose({ animation });
      expect((closeCall()?.[1] as TimingOpts).duration).toBe(EXIT);
    }
  );
});

describe('AC2: open is unchanged', () => {
  it.each(['fade', 'slide', 'scale'] as const)(
    'AC2: %s opens with withTiming(1, { duration 250, out-cubic })',
    async (animation) => {
      await render(modal({ visible: true, animation }));
      const opts = openCall()?.[1] as TimingOpts;
      expect(opts.duration).toBe(DURATION);
      const easing = opts.easing as (t: number) => number;
      expect(easing(0.5)).toBeCloseTo(0.875, 5);
    }
  );

  it('AC2: opening still ends at opacity 1', async () => {
    await render(modal({ visible: true }));
    await advance(SETTLE);
    expect(opacity()).toBe(1);
  });
});

describe('AC3: a passed easing is used for close with the full duration', () => {
  it('AC3: close uses Easing.linear and duration 200 for duration 200', async () => {
    const view = await render(
      modal({ visible: true, duration: 200, easing: Easing.linear })
    );
    await advance(SETTLE);
    timing().mockClear();
    await view.rerender(
      modal({ visible: false, duration: 200, easing: Easing.linear })
    );
    const opts = closeCall()?.[1] as TimingOpts;
    expect(opts.duration).toBe(200);
    expect(opts.easing).toBe(Easing.linear);
  });

  it('AC3: a passed easing keeps the full duration (250) on close', async () => {
    await openThenClose({ easing: Easing.linear });
    const opts = closeCall()?.[1] as TimingOpts;
    expect(opts.duration).toBe(DURATION);
    expect(opts.easing).toBe(Easing.linear);
  });

  it('AC3: linear close is at about 0.5 after half the duration', async () => {
    await openThenClose({ easing: Easing.linear });
    await advance(DURATION / 2);
    expect(opacity()).toBeCloseTo(0.5, 1);
  });

  it('AC3: with a passed easing the modal is still mounted at 200 ms and gone at 250 ms', async () => {
    await openThenClose({ easing: Easing.linear });
    await advance(EXIT);
    expect(screen.queryByTestId('m-content')).not.toBeNull();
    await advance(100);
    expect(screen.queryByTestId('m-content')).toBeNull();
  });
});

describe('AC4: bounce close follows the default exit rule', () => {
  it('AC4: bounce close is withTiming(0, 200, ease-in) and no spring', async () => {
    await openThenClose({ animation: 'bounce' });
    expect(spring()).not.toHaveBeenCalled();
    const opts = closeCall()?.[1] as TimingOpts;
    expect(opts.duration).toBe(EXIT);
    expect((opts.easing as (t: number) => number)(0.5)).toBeLessThan(0.5);
  });

  it('AC4: bounce still opens with withSpring', async () => {
    await render(modal({ visible: true, animation: 'bounce' }));
    expect(spring().mock.calls[0]?.[0]).toBe(1);
    expect(openCall()).toBeUndefined();
  });

  it('AC4: bounce unmounts and calls onClosed after 200 ms, not before', async () => {
    const onClosed = jest.fn();
    await openThenClose({ animation: 'bounce', onClosed });
    await advance(EXIT - 50);
    expect(screen.queryByTestId('m-content')).not.toBeNull();
    expect(onClosed).not.toHaveBeenCalled();
    await advance(60);
    expect(screen.queryByTestId('m-content')).toBeNull();
    expect(onClosed).toHaveBeenCalledTimes(1);
  });

  it('AC4: bounce with a passed easing keeps the full duration', async () => {
    await openThenClose({ animation: 'bounce', easing: Easing.linear });
    const opts = closeCall()?.[1] as TimingOpts;
    expect(opts.duration).toBe(DURATION);
    expect(opts.easing).toBe(Easing.linear);
  });
});

describe('AC5: slide has no fade', () => {
  const ty = (s: { transform?: unknown }) =>
    (s.transform as Record<string, number>[]).find((t) => 'translateY' in t)
      ?.translateY;

  it.each([0, 0.5, 1])('AC5: opacity is 1 at p=%s', (p) => {
    expect(getContentStyle('slide', p, 800).opacity).toBe(1);
  });

  it.each([0, 0.25, 0.5, 1])(
    'AC5: translateY is (1 - p) * height at p=%s',
    (p) => {
      expect(ty(getContentStyle('slide', p, 800))).toBeCloseTo(
        (1 - p) * 800,
        5
      );
    }
  );

  it('AC5: the rendered slide content stays at opacity 1 while opening', async () => {
    await render(modal({ visible: true, animation: 'slide' }));
    expect(opacity()).toBe(1);
    await advance(DURATION / 2);
    expect(opacity()).toBe(1);
  });

  it('AC5: the backdrop still fades while the slide opens', async () => {
    await render(modal({ visible: true, animation: 'slide' }));
    const b = () =>
      (getAnimatedStyle(screen.getByTestId('m-backdrop')) as Style)
        .opacity as number;
    expect(b()).toBeLessThan(0.5);
    await advance(SETTLE);
    expect(b()).toBe(1);
  });
});

describe('AC6: scale starts at 0.9', () => {
  const sc = (s: { transform?: unknown }) =>
    (s.transform as Record<string, number>[]).find((t) => 'scale' in t)
      ?.scale as number;

  it('AC6: p=0 gives scale 0.9, opacity 0', () => {
    const s = getContentStyle('scale', 0, 800);
    expect(sc(s)).toBeCloseTo(0.9, 5);
    expect(s.opacity).toBe(0);
  });

  it('AC6: p=1 gives scale 1, opacity 1', () => {
    const s = getContentStyle('scale', 1, 800);
    expect(sc(s)).toBeCloseTo(1, 5);
    expect(s.opacity).toBe(1);
  });

  it('AC6: p=0.5 gives scale 0.95 and opacity 0.5', () => {
    const s = getContentStyle('scale', 0.5, 800);
    expect(sc(s)).toBeCloseTo(0.95, 5);
    expect(s.opacity).toBe(0.5);
  });
});

describe('AC7: README documents the new behaviour', () => {
  const readme = fs.readFileSync(`${root}/README.md`, 'utf8');
  const lines = readme.split('\n');

  it('AC7: the exit rule is described (ease-in, 80%, only without easing)', () => {
    const hit = lines.some(
      (l) => /ease-in/i.test(l) && /80\s*%/.test(l) && /easing/i.test(l)
    );
    expect(hit).toBe(true);
  });

  it('AC7: slide is described without fade', () => {
    const hit = lines.some(
      (l) => /slide/i.test(l) && /(no|without)\s+(a\s+)?fad/i.test(l)
    );
    expect(hit).toBe(true);
  });

  it('AC7: scale is described as starting from 0.9', () => {
    const hit = lines.some((l) => /scale/i.test(l) && /0\.9\b/.test(l));
    expect(hit).toBe(true);
  });

  it('AC7: README no longer mentions the old 0.85 scale start', () => {
    expect(readme).not.toMatch(/0\.85/);
  });
});

describe('C3: props changed while open do not restart the animation', () => {
  it('changing easing, animation and duration while open adds no withTiming/withSpring call', async () => {
    const view = await render(modal({ visible: true }));
    await advance(SETTLE);
    timing().mockClear();
    spring().mockClear();
    await view.rerender(
      modal({
        visible: true,
        easing: Easing.linear,
        animation: 'scale',
        duration: 500,
      })
    );
    await advance(50);
    expect(timing()).not.toHaveBeenCalled();
    expect(spring()).not.toHaveBeenCalled();
    expect(opacity()).toBe(1);
  });
});
