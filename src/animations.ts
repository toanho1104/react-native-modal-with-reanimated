import type { ModalAnimation } from './types';

export const SCALE_START = 0.85;
export const BOUNCE_START = 0.6;

export function getContentStyle(
  animation: ModalAnimation,
  progress: number,
  screenHeight: number
) {
  'worklet';
  if (animation === 'slide') {
    return {
      opacity: progress,
      transform: [{ translateY: (1 - progress) * screenHeight }],
    };
  }
  if (animation === 'scale') {
    return {
      opacity: progress,
      transform: [{ scale: SCALE_START + (1 - SCALE_START) * progress }],
    };
  }
  if (animation === 'bounce') {
    return {
      opacity: Math.min(progress, 1),
      transform: [{ scale: BOUNCE_START + (1 - BOUNCE_START) * progress }],
    };
  }
  return { opacity: progress };
}
