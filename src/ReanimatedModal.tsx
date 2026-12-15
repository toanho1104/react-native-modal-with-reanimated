import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { EXIT_DURATION_RATIO, getContentStyle } from './animations';
import { useKeyboardOffset } from './useKeyboardOffset';
import type {
  ModalAnimation,
  ReanimatedModalProps,
  ReanimatedModalRef,
} from './types';

const DEFAULT_EASING = Easing.out(Easing.cubic);

type ContentProps = {
  animation: ModalAnimation;
  progress: SharedValue<number>;
  screenHeight: number;
  avoidKeyboard: boolean;
  safeArea: boolean;
  contentStyle: ReanimatedModalProps['contentStyle'];
  testID: string;
  children: ReanimatedModalProps['children'];
};

function ModalContent({
  animation,
  progress,
  screenHeight,
  avoidKeyboard,
  safeArea,
  contentStyle,
  testID,
  children,
}: ContentProps) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardOffset(avoidKeyboard);
  const top = safeArea ? insets.top : 0;
  const left = safeArea ? insets.left : 0;
  const right = safeArea ? insets.right : 0;
  const bottomInset = safeArea ? insets.bottom : 0;

  const animatedStyle = useAnimatedStyle(() =>
    getContentStyle(animation, progress.value, screenHeight)
  );
  const layoutStyle = useAnimatedStyle(() => ({
    paddingBottom: Math.max(bottomInset, keyboard.value),
  }));

  return (
    <Animated.View
      testID={`${testID}-content`}
      pointerEvents="box-none"
      style={[styles.content, animatedStyle]}
    >
      <Animated.View
        testID={`${testID}-layout`}
        pointerEvents="box-none"
        style={[
          styles.layout,
          { paddingTop: top, paddingLeft: left, paddingRight: right },
          contentStyle,
          layoutStyle,
        ]}
      >
        {children}
      </Animated.View>
    </Animated.View>
  );
}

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
    easing: easingProp,
    backdropColor = 'rgba(0,0,0,0.5)',
    renderBackdrop,
    closeOnBackdropPress = true,
    backdropAccessibilityLabel = 'Close',
    contentStyle,
    avoidKeyboard = true,
    safeArea = true,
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
  const easing = easingProp ?? DEFAULT_EASING;
  const easingRef = useRef(easing);
  easingRef.current = easing;
  const easingPassedRef = useRef(easingProp !== undefined);
  easingPassedRef.current = easingProp !== undefined;
  const animationRef = useRef(animation);
  animationRef.current = animation;
  const durationRef = useRef(duration);
  durationRef.current = duration;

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
      const onOpenEnd = (finished?: boolean) => {
        'worklet';
        if (finished) {
          scheduleOnRN(handleOpened);
        }
      };
      progress.value =
        animationRef.current === 'bounce'
          ? withSpring(
              1,
              { duration: durationRef.current, dampingRatio: 0.55 },
              onOpenEnd
            )
          : withTiming(
              1,
              { duration: durationRef.current, easing: easingRef.current },
              onOpenEnd
            );
    } else if (wasOpen.current) {
      wasOpen.current = false;
      const customEasing = easingPassedRef.current;
      progress.value = withTiming(
        0,
        {
          duration: customEasing
            ? durationRef.current
            : Math.round(durationRef.current * EXIT_DURATION_RATIO),
          easing: customEasing ? easingRef.current : Easing.in(Easing.cubic),
        },
        (finished) => {
          if (finished) {
            scheduleOnRN(handleClosed);
          }
        }
      );
    }
  }, [open, progress, handleOpened, handleClosed]);

  const openRef = useRef(open);
  openRef.current = open;

  const requestClose = useCallback(() => {
    if (!openRef.current) {
      return;
    }
    if (!controlled) {
      openRef.current = false;
      setInternalOpen(false);
    }
    onClose?.();
  }, [controlled, onClose]);

  const screenHeight = useWindowDimensions().height;

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: Math.min(progress.value, 1),
  }));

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
      <SafeAreaProvider style={styles.provider}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={closeOnBackdropPress ? requestClose : undefined}
          {...(closeOnBackdropPress
            ? {
                accessibilityRole: 'button' as const,
                accessibilityLabel: backdropAccessibilityLabel,
              }
            : {
                accessible: false,
                importantForAccessibility: 'no-hide-descendants' as const,
              })}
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
        <ModalContent
          animation={animation}
          progress={progress}
          screenHeight={screenHeight}
          avoidKeyboard={avoidKeyboard}
          safeArea={safeArea}
          contentStyle={contentStyle}
          testID={testID}
        >
          {children}
        </ModalContent>
      </SafeAreaProvider>
    </Modal>
  );
});

const styles = StyleSheet.create({
  provider: { flex: 1 },
  content: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  layout: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
