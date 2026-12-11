import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

export type ModalAnimation = 'fade' | 'slide' | 'scale';

export type ReanimatedModalProps = {
  visible?: boolean;
  onClose?: () => void;
  onOpened?: () => void;
  onClosed?: () => void;
  animation?: ModalAnimation;
  duration?: number;
  backdropColor?: string;
  renderBackdrop?: (progress: SharedValue<number>) => ReactNode;
  closeOnBackdropPress?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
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
