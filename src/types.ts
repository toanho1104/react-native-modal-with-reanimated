import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { EasingFunction, SharedValue } from 'react-native-reanimated';

export type ModalAnimation = 'fade' | 'slide' | 'scale' | 'bounce';

export type ReanimatedModalProps = {
  visible?: boolean;
  onClose?: () => void;
  onOpened?: () => void;
  onClosed?: () => void;
  animation?: ModalAnimation;
  duration?: number;
  /** Easing for open and close. Default: Easing.out(Easing.cubic). */
  easing?: EasingFunction;
  backdropColor?: string;
  renderBackdrop?: (progress: SharedValue<number>) => ReactNode;
  closeOnBackdropPress?: boolean;
  /** Screen-reader label of the backdrop button. Default: 'Close'. */
  backdropAccessibilityLabel?: string;
  contentStyle?: StyleProp<ViewStyle>;
  /** Lift the content above the keyboard. Default: true. */
  avoidKeyboard?: boolean;
  /** Pad the content by the safe-area insets. Default: true. */
  safeArea?: boolean;
  testID?: string;
  children?: ReactNode;
};

export type ReanimatedModalRef = {
  open(): void;
  close(): void;
};

export type UseReanimatedModalResult = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  props: { visible: boolean; onClose: () => void };
};
