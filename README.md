# react-native-modal-with-reanimated

A smooth React Native modal built on the native `Modal` and Reanimated. It offers four animations (fade, slide, scale, bounce), keyboard avoidance, safe-area padding and a custom backdrop.

> **Beta:** this package is a beta (`0.1.0-beta.2`). The API may change before 1.0.

## Install

### Requirements

- React Native **New Architecture** is required. Reanimated 4 does not support the old architecture; apps still on the old architecture should stay on Reanimated 3.x, which this library does not support.
- Peer dependencies:
  - `react-native-reanimated` >= 4.7.1
  - `react-native-worklets` >= 0.13.0
  - `react-native-safe-area-context` >= 5.11.1

- Official setup guides, if you are new to Reanimated 4 or something does not work:
  [Reanimated — Getting started](https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started/)
  and [Worklets](https://docs.swmansion.com/react-native-worklets/docs/).

### Expo

```sh
npx expo install react-native-modal-with-reanimated@beta react-native-reanimated react-native-worklets react-native-safe-area-context
```

`babel-preset-expo` already configures the worklets Babel plugin, so no Babel change is needed.

Expo Go works only if its SDK bundles compatible Reanimated and Worklets versions. Otherwise, use a development build.

### React Native CLI

1. Install the library and its peer dependencies:

   ```sh
   npm install react-native-modal-with-reanimated@beta react-native-reanimated react-native-worklets react-native-safe-area-context
   # or
   yarn add react-native-modal-with-reanimated@beta react-native-reanimated react-native-worklets react-native-safe-area-context
   ```

2. Add the worklets plugin as the **last** entry of `plugins` in `babel.config.js` (see the [Reanimated getting started guide](https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started/) for details):

   ```js
   module.exports = {
     presets: ['module:@react-native/babel-preset'],
     plugins: [
       // ...other plugins
       'react-native-worklets/plugin', // must be last
     ],
   };
   ```

3. Install the iOS pods:

   ```sh
   cd ios && pod install
   ```

4. Restart Metro with a cache reset:

   ```sh
   npx react-native start --reset-cache
   ```

### Why these peer dependencies?

- `react-native-reanimated` runs the animations on the UI thread.
- `react-native-worklets` is required by Reanimated 4 itself (the worklet runtime moved there). This library also uses its `scheduleOnRN` to report when an animation ends. Its Babel plugin turns animation code into UI-thread worklets.
- `react-native-safe-area-context` measures notch, home indicator and status bar insets natively for the built-in safe-area padding. React Native's own `SafeAreaView` is not used: it is iOS only, is deprecated in favour of this package, and gives no inset values that the modal can combine with the keyboard offset.

They are peers, not bundled, because they contain native code: native modules must be installed in the app to be linked, and an app must have exactly one copy of each, shared with other libraries such as React Navigation.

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

`bounce` opens with a spring (small overshoot); `easing` applies to its close only, and the close has no bounce.

Exit rule: when `easing` is not set, close uses an ease-in curve and lasts 80% of `duration`; when you set `easing`, it is used for open and close with the full `duration`.

`slide` moves the content without a fade (the backdrop still fades), and `scale` starts from 0.9.

The modal stays mounted until the close animation ends, then calls `onClosed`.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `visible` | `boolean` | `undefined` | Controls the modal. When omitted, use the ref. |
| `onClose` | `() => void` | `undefined` | Called on backdrop press or Android back. |
| `onOpened` | `() => void` | `undefined` | Called when the open animation finishes. |
| `onClosed` | `() => void` | `undefined` | Called when the close animation finishes. |
| `animation` | `'fade' \| 'slide' \| 'scale' \| 'bounce'` | `'fade'` | Content animation. |
| `duration` | `number` | `250` | Animation time in ms. |
| `easing` | `EasingFunction` | `Easing.out(Easing.cubic)` | Easing for open and close (for `bounce`, close only). When not set, close uses ease-in at 80% of `duration`. |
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
