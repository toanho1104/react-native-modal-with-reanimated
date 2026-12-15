import { useEffect } from 'react';
import { Dimensions, Keyboard, Platform } from 'react-native';
import {
  Easing,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

const ANDROID_DURATION = 250;

/**
 * Tracks the on-screen keyboard height in a SharedValue while `enabled`.
 * iOS uses keyboardWillShow/WillHide and animates over the event duration;
 * Android uses keyboardDidShow/DidHide with a fixed 250 ms.
 * Listeners are removed on disable and unmount.
 */
export function useKeyboardOffset(enabled: boolean): SharedValue<number> {
  const offset = useSharedValue(0);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    const ios = Platform.OS === 'ios';
    let baselineHeight = Dimensions.get('window').height;

    const onDimensions = ({ window }: { window: { height: number } }) => {
      if (offset.value === 0) {
        baselineHeight = window.height;
      }
    };
    const dims = ios
      ? undefined
      : Dimensions.addEventListener('change', onDimensions);

    const animateTo = (value: number, duration: number) => {
      offset.value = withTiming(value, {
        duration,
        easing: Easing.out(Easing.cubic),
      });
    };

    const show = Keyboard.addListener(
      ios ? 'keyboardWillShow' : 'keyboardDidShow',
      (event) => {
        // Android adjustResize may already have shrunk the window: skip then.
        if (!ios && Dimensions.get('window').height < baselineHeight) {
          return;
        }
        animateTo(
          event.endCoordinates.height,
          ios ? event.duration : ANDROID_DURATION
        );
      }
    );
    const hide = Keyboard.addListener(
      ios ? 'keyboardWillHide' : 'keyboardDidHide',
      (event) => {
        animateTo(0, ios ? event.duration : ANDROID_DURATION);
      }
    );

    return () => {
      show.remove();
      hide.remove();
      dims?.remove();
    };
  }, [enabled, offset]);

  return offset;
}
