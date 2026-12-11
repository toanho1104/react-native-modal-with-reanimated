# react-native-modal-with-reanimated

A smooth React Native modal built on the native `Modal` and Reanimated. It offers three animations (fade, slide, scale), keyboard avoidance, safe-area padding and a custom backdrop.

> **Beta:** this package is a beta (`0.1.0-beta.1`). The API may change before 1.0.

## Install

```sh
npm install react-native-modal-with-reanimated
```

Peer dependencies (Reanimated 4 needs `react-native-worklets`):

- `react-native-reanimated` >= 4.7.1
- `react-native-worklets` >= 0.13.0
- `react-native-safe-area-context` >= 5.11.1

Install them in your app. With Expo:

```sh
npx expo install react-native-reanimated react-native-worklets react-native-safe-area-context
```

Without Expo, install them with your package manager and follow the Reanimated setup guide (Babel plugin / worklets).

## Quick start

```tsx
import { Button, Text, View } from 'react-native';
import {
  ReanimatedModal,
  useReanimatedModal,
} from 'react-native-modal-with-reanimated';

export function Example() {
  const modal = useReanimatedModal();

  return (
    <>
      <Button title="Open" onPress={modal.open} />
      <ReanimatedModal {...modal.props} animation="slide">
        <View style={{ backgroundColor: 'white', padding: 24 }}>
          <Text>Hello</Text>
          <Button title="Close" onPress={modal.close} />
        </View>
      </ReanimatedModal>
    </>
  );
}
```

`useReanimatedModal()` returns `{ isOpen, open, close, props }`. Spread `props` (`visible` and `onClose`) on the modal.

## Ref usage

Without a `visible` prop the modal manages its own state. Open and close it through a ref.

```tsx
import { useRef } from 'react';
import {
  ReanimatedModal,
  type ReanimatedModalRef,
} from 'react-native-modal-with-reanimated';

const ref = useRef<ReanimatedModalRef>(null);

<Button title="Open" onPress={() => ref.current?.open()} />
<ReanimatedModal ref={ref} animation="scale">
  <Button title="Close" onPress={() => ref.current?.close()} />
</ReanimatedModal>
```

## Controlled `visible` usage

Pass `visible` to control the modal yourself. Update your state in `onClose`, which is called on backdrop press and on the Android back button.

```tsx
const [visible, setVisible] = useState(false);

<ReanimatedModal visible={visible} onClose={() => setVisible(false)}>
  {/* content */}
</ReanimatedModal>
```

The modal stays mounted until the close animation ends, then calls `onClosed`.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `visible` | `boolean` | `undefined` | Controls the modal. When omitted, use the ref. |
| `onClose` | `() => void` | `undefined` | Called on backdrop press or Android back. |
| `onOpened` | `() => void` | `undefined` | Called when the open animation finishes. |
| `onClosed` | `() => void` | `undefined` | Called when the close animation finishes. |
| `animation` | `'fade' \| 'slide' \| 'scale'` | `'fade'` | Content animation. |
| `duration` | `number` | `250` | Animation time in ms. |
| `easing` | `EasingFunction` | `Easing.out(Easing.cubic)` | Easing for open and close. |
| `backdropColor` | `string` | `'rgba(0,0,0,0.5)'` | Backdrop color. |
| `renderBackdrop` | `(progress: SharedValue<number>) => ReactNode` | `undefined` | Replaces the default backdrop. |
| `closeOnBackdropPress` | `boolean` | `true` | Call `onClose` when the backdrop is pressed. |
| `contentStyle` | `StyleProp<ViewStyle>` | `undefined` | Style of the content container. |
| `avoidKeyboard` | `boolean` | `true` | Lift the content above the keyboard. |
| `safeArea` | `boolean` | `true` | Pad the content by the safe-area insets. |
| `testID` | `string` | `'reanimated-modal'` | Base test id (`-content` and `-backdrop` are appended). |
| `children` | `ReactNode` | `undefined` | Modal content. |

## Custom backdrop

`renderBackdrop` receives the animation `progress` shared value (0 closed, 1 open). Use it to build your own backdrop. It is rendered inside the backdrop press area, so `closeOnBackdropPress` still works.

```tsx
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

function Tint({ progress }: { progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ opacity: progress.value }));
  return (
    <Animated.View
      style={[{ flex: 1, backgroundColor: 'rgba(40,60,120,0.55)' }, style]}
    />
  );
}

<ReanimatedModal
  {...modal.props}
  renderBackdrop={(progress) => <Tint progress={progress} />}
>
  {/* content */}
</ReanimatedModal>
```

## Keyboard & safe area

- `avoidKeyboard` (default `true`) adds bottom padding equal to the keyboard height, so inputs stay visible.
- `safeArea` (default `true`) pads the content by the device safe-area insets (notch, home indicator). The modal provides its own `SafeAreaProvider`, because a native modal is outside the app tree.
- Set either to `false` to take over the layout yourself.

## Example app

The `example/` folder is an Expo app that demos every animation, the hook, the ref, a form with the keyboard, a custom backdrop and a custom easing.

```sh
yarn
yarn example start
```

## Contributing

- [Development workflow](CONTRIBUTING.md#development-workflow)
- [Sending a pull request](CONTRIBUTING.md#sending-a-pull-request)
- [Code of conduct](CODE_OF_CONDUCT.md)

## License

MIT
