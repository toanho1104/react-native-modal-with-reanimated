import * as React from 'react';
import { Text } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import * as reanimated from 'react-native-reanimated';

const { getAnimatedStyle } = reanimated;
import { ReanimatedModal, VERSION } from '../index';
import { getContentStyle } from '../animations';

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
const contentStyle = () =>
  getAnimatedStyle(screen.getByTestId('m-content')) as Style;
const scale = () =>
  contentStyle().transform?.find((t) => 'scale' in t)?.scale as number;
const backdropOpacity = () =>
  (getAnimatedStyle(screen.getByTestId('m-backdrop')) as Style)
    .opacity as number;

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

describe('AC1: open uses withSpring for bounce', () => {
  it('AC1: bounce opens with withSpring({ duration, dampingRatio: 0.55 }), not withTiming(1)', async () => {
    const spring = jest.mocked(reanimated.withSpring);
    const timing = jest.mocked(reanimated.withTiming);
    await render(modal({ visible: true, animation: 'bounce' }));
    expect(spring).toHaveBeenCalledTimes(1);
    expect(spring.mock.calls[0]?.[0]).toBe(1);
    expect(spring.mock.calls[0]?.[1]).toEqual({
      duration: DURATION,
      dampingRatio: 0.55,
    });
    expect(timing.mock.calls.some((c) => c[0] === 1)).toBe(false);
  });

  it.each(['fade', 'slide', 'scale'] as const)(
    'AC1: %s still opens with withTiming and not withSpring',
    async (animation) => {
      const spring = jest.mocked(reanimated.withSpring);
      const timing = jest.mocked(reanimated.withTiming);
      await render(modal({ visible: true, animation }));
      expect(spring).not.toHaveBeenCalled();
      expect(timing.mock.calls.some((c) => c[0] === 1)).toBe(true);
    }
  );
});

describe('AC2: bounce open result', () => {
  it('AC2: onOpened once and opacity 1, scale 1 after 1.5x duration plus margin', async () => {
    const onOpened = jest.fn();
    await render(modal({ visible: true, animation: 'bounce', onOpened }));
    await advance(DURATION * 1.5 + 400);
    expect(onOpened).toHaveBeenCalledTimes(1);
    expect(contentStyle().opacity).toBe(1);
    expect(scale()).toBeCloseTo(1, 2);
  });

  it('AC2: the spring overshoots (scale > 1) while opening, opacity never above 1', async () => {
    await render(modal({ visible: true, animation: 'bounce' }));
    let maxScale = 0;
    let maxOpacity = 0;
    for (let i = 0; i < 40; i++) {
      await advance(16);
      maxScale = Math.max(maxScale, scale());
      maxOpacity = Math.max(maxOpacity, contentStyle().opacity as number);
    }
    expect(maxScale).toBeGreaterThan(1);
    expect(maxOpacity).toBeLessThanOrEqual(1);
  });

  it('AC2: onOpened is not called before the spring is done', async () => {
    const onOpened = jest.fn();
    await render(modal({ visible: true, animation: 'bounce', onOpened }));
    await advance(DURATION / 2);
    expect(onOpened).not.toHaveBeenCalled();
  });
});

describe('AC3: bounce close uses withTiming', () => {
  it('AC3: close calls withTiming(0, { duration, easing }) and no spring', async () => {
    const easing = (t: number) => t;
    const view = await render(
      modal({ visible: true, animation: 'bounce', easing })
    );
    await advance(DURATION * 1.5 + 400);
    const spring = jest.mocked(reanimated.withSpring);
    const timing = jest.mocked(reanimated.withTiming);
    spring.mockClear();
    timing.mockClear();
    await view.rerender(modal({ visible: false, animation: 'bounce', easing }));
    expect(spring).not.toHaveBeenCalled();
    const call = timing.mock.calls.find((c) => c[0] === 0);
    expect(call?.[1]).toEqual({ duration: DURATION, easing });
  });

  it('AC3: unmounts after 0.8 x duration ms and calls onClosed once', async () => {
    const onClosed = jest.fn();
    const view = await render(
      modal({ visible: true, animation: 'bounce', onClosed })
    );
    await advance(DURATION * 1.5 + 400);
    await view.rerender(
      modal({ visible: false, animation: 'bounce', onClosed })
    );
    // polish AC4: default (no easing) exit is 80% of duration
    await advance(DURATION * 0.8 - 50);
    expect(screen.queryByTestId('m-content')).not.toBeNull();
    expect(onClosed).not.toHaveBeenCalled();
    await advance(60);
    expect(screen.queryByTestId('m-content')).toBeNull();
    expect(onClosed).toHaveBeenCalledTimes(1);
  });
});

describe('AC4: getContentStyle bounce', () => {
  const sc = (s: { transform?: unknown }) =>
    (s.transform as Record<string, number>[]).find((t) => 'scale' in t)
      ?.scale as number;

  it('AC4: p=0 gives opacity 0, scale 0.6', () => {
    const s = getContentStyle('bounce', 0, 800);
    expect(s.opacity).toBe(0);
    expect(sc(s)).toBeCloseTo(0.6, 5);
  });

  it('AC4: p=1 gives opacity 1, scale 1', () => {
    const s = getContentStyle('bounce', 1, 800);
    expect(s.opacity).toBe(1);
    expect(sc(s)).toBeCloseTo(1, 5);
  });

  it('AC4: p=1.1 gives opacity 1 (clamped), scale > 1', () => {
    const s = getContentStyle('bounce', 1.1, 800);
    expect(s.opacity).toBe(1);
    expect(sc(s)).toBeCloseTo(1.04, 5);
  });
});

describe('AC5: backdrop opacity is clamped', () => {
  it.each(['fade', 'slide', 'scale', 'bounce'] as const)(
    'AC5: %s with progress 1.1 gives backdrop opacity 1',
    async (animation) => {
      jest.mocked(reanimated.withTiming).mockImplementation(() => 1.1);
      jest.mocked(reanimated.withSpring).mockImplementation(() => 1.1);
      await render(modal({ visible: true, animation }));
      await advance(0);
      expect(backdropOpacity()).toBe(1);
    }
  );

  it('AC5: backdrop opacity stays within 0..1 during the real bounce', async () => {
    await render(modal({ visible: true, animation: 'bounce' }));
    for (let i = 0; i < 40; i++) {
      await advance(16);
      expect(backdropOpacity()).toBeLessThanOrEqual(1);
    }
  });
});

describe('AC6: type and README', () => {
  const types = fs.readFileSync(`${root}/src/types.ts`, 'utf8');
  const readme = fs.readFileSync(`${root}/README.md`, 'utf8');

  it("AC6: ModalAnimation includes 'bounce'", () => {
    const m = /export type ModalAnimation =([^;]*);/.exec(types);
    expect(m?.[1]).toContain("'bounce'");
  });

  it("AC6: the props table animation row mentions 'bounce'", () => {
    const row = readme.split('\n').find((l) => /^\|\s*`animation`/.test(l));
    expect(row).toContain('bounce');
  });

  it('AC6: README says easing applies to the bounce close only', () => {
    const lines = readme.split('\n');
    const hit = lines.some(
      (l) => /bounce/i.test(l) && /easing/i.test(l) && /clos/i.test(l)
    );
    expect(hit).toBe(true);
  });

  it('AC6: README intro lists bounce among the animations', () => {
    expect(readme).toMatch(/fade, slide, scale,? (and|or)? ?bounce|bounce/i);
    expect(readme.split('\n')[2]).toMatch(/bounce/i);
  });
});

describe('AC7: version', () => {
  it('AC7: package.json version is 0.1.0-beta.2', () => {
    const pkg = JSON.parse(fs.readFileSync(`${root}/package.json`, 'utf8')) as {
      version: string;
    };
    expect(pkg.version).toBe('0.1.0-beta.2');
  });

  it('AC7: VERSION is 0.1.0-beta.2', () => {
    expect(VERSION).toBe('0.1.0-beta.2');
  });
});
