import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Dimensions, Modal, Pressable, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { getContentStyle } from './animations';
import type { ReanimatedModalProps, ReanimatedModalRef } from './types';

export const ReanimatedModal = forwardRef<
  ReanimatedModalRef,
  ReanimatedModalProps
>(function ReanimatedModalImpl(
  {
    visible,
    onClose,
    onOpened,
    onClosed,
    animation = 'fade',
    duration = 250,
    backdropColor = 'rgba(0,0,0,0.5)',
    renderBackdrop,
    closeOnBackdropPress = true,
    contentStyle,
    testID = 'reanimated-modal',
    children,
  },
  ref
) {
  const controlled = visible !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlled ? visible : internalOpen;
  const [mounted, setMounted] = useState(open);
  const progress = useSharedValue(0);
  const wasOpen = useRef(false);

  const callbacks = useRef({ onOpened, onClosed });
  callbacks.current = { onOpened, onClosed };

  useImperativeHandle(
    ref,
    () => ({
      open: () => setInternalOpen(true),
      close: () => setInternalOpen(false),
    }),
    []
  );

  const handleOpened = useCallback(() => callbacks.current.onOpened?.(), []);
  const handleClosed = useCallback(() => {
    setMounted(false);
    callbacks.current.onClosed?.();
  }, []);

  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      setMounted(true);
      progress.value = withTiming(
        1,
        { duration, easing: Easing.out(Easing.cubic) },
        (finished) => {
          if (finished) {
            scheduleOnRN(handleOpened);
          }
        }
      );
    } else if (wasOpen.current) {
      wasOpen.current = false;
      progress.value = withTiming(
        0,
        { duration, easing: Easing.out(Easing.cubic) },
        (finished) => {
          if (finished) {
            scheduleOnRN(handleClosed);
          }
        }
      );
    }
  }, [open, duration, progress, handleOpened, handleClosed]);

  const requestClose = useCallback(() => {
    if (!controlled) {
      setInternalOpen(false);
    }
    onClose?.();
  }, [controlled, onClose]);

  const screenHeight = Dimensions.get('window').height;

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const contentAnimatedStyle = useAnimatedStyle(() =>
    getContentStyle(animation, progress.value, screenHeight)
  );

  if (!mounted && !open) {
    return null;
  }

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={requestClose}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={closeOnBackdropPress ? requestClose : undefined}
      >
        {renderBackdrop ? (
          renderBackdrop(progress)
        ) : (
          <Animated.View
            testID={`${testID}-backdrop`}
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: backdropColor },
              backdropStyle,
            ]}
          />
        )}
      </Pressable>
      <Animated.View
        testID={`${testID}-content`}
        pointerEvents="box-none"
        style={[styles.content, contentStyle, contentAnimatedStyle]}
      >
        {children}
      </Animated.View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  content: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
