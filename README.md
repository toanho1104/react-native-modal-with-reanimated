# react-native-modal-with-reanimated

A smooth React Native modal built on the native `Modal` and Reanimated. It offers four animations (fade, slide, scale, bounce), keyboard avoidance, safe-area padding and a custom backdrop. Animations run on the UI thread, and you can drive the modal with a hook, a ref or a controlled `visible` prop.

> **Beta:** this package is a beta (`0.1.0-beta.3`). The API may change before 1.0.

## Features

- Animations run on the UI thread with Reanimated, and open/close only animate `opacity` and `transform` (no layout work per frame).
- Four presets: `fade`, `slide`, `scale` and `bounce`.
- Three ways to drive it: a hook, a ref, or a controlled `visible` prop.
- Custom backdrop through `renderBackdrop`, driven by the animation progress.
- Keyboard avoidance and safe-area padding are on by default.
- Accessible backdrop: announced as a close button, with a label you can translate.
- No `react-native-gesture-handler` needed.
- Small: one component, one hook and a few types.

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

A complete component: a button opens a card, and a button inside the card closes it.

```tsx
import { Button, StyleSheet, Text, View } from 'react-native';
import {
  ReanimatedModal,
  useReanimatedModal,
} from 'react-native-modal-with-reanimated';

export function Example() {
  const modal = useReanimatedModal();

  return (
    <View style={styles.screen}>
      <Button title="Open" onPress={modal.open} />
      <ReanimatedModal {...modal.props} animation="slide">
        <View style={styles.card}>
          <Text style={styles.title}>Hello</Text>
          <Button title="Close" onPress={modal.close} />
        </View>
      </ReanimatedModal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: 'white',
    padding: 24,
    borderRadius: 16,
    minWidth: 240,
  },
  title: { fontSize: 18, fontWeight: '600', marginBottom: 12 },
});
```

## Usage

There are three ways to open and close the modal. Pick one per modal.

### Hook

`useReanimatedModal()` keeps the open state for you and returns `{ isOpen, open, close, props }`. Spread `props` (`visible` and `onClose`) on the modal, as in the quick start above. This is the simplest option.

### Ref usage

Without a `visible` prop the modal manages its own state. Open and close it through a ref.

```tsx
import { useRef } from 'react';
import { Button, View } from 'react-native';
import {
  ReanimatedModal,
  type ReanimatedModalRef,
} from 'react-native-modal-with-reanimated';

export function RefExample() {
  const ref = useRef<ReanimatedModalRef>(null);

  return (
    <View style={{ flex: 1, justifyContent: 'center' }}>
      <Button title="Open" onPress={() => ref.current?.open()} />
      <ReanimatedModal ref={ref} animation="scale">
        <View style={{ backgroundColor: 'white', padding: 24 }}>
          <Button title="Close" onPress={() => ref.current?.close()} />
        </View>
      </ReanimatedModal>
    </View>
  );
}
```

In this mode a backdrop press or the Android back button also closes the modal, and `onClose` (if set) is still called.

### Controlled `visible` usage

Pass `visible` to control the modal yourself. Update your state in `onClose`, which is called on backdrop press and on the Android back button.

```tsx
import { useState } from 'react';
import { Button, Text, View } from 'react-native';
import { ReanimatedModal } from 'react-native-modal-with-reanimated';

export function ControlledExample() {
  const [visible, setVisible] = useState(false);

  return (
    <View style={{ flex: 1, justifyContent: 'center' }}>
      <Button title="Open" onPress={() => setVisible(true)} />
      <ReanimatedModal visible={visible} onClose={() => setVisible(false)}>
        <View style={{ backgroundColor: 'white', padding: 24 }}>
          <Text>Controlled</Text>
          <Button title="Close" onPress={() => setVisible(false)} />
        </View>
      </ReanimatedModal>
    </View>
  );
}
```

The modal stays mounted until the close animation ends, then calls `onClosed`.

## Animations

Set the preset with `animation` (default `'fade'`). The backdrop always fades with the animation progress.

| Preset (`animation` value) | What moves | Start values |
| --- | --- | --- |
| `fade` | Content opacity | Opacity 0 |
| `slide` | Content moves up from the bottom edge of the screen, without a content fade | Fully below the screen |
| `scale` | Content scales up and fades in | Scale 0.9, opacity 0 |
| `bounce` | Content scales up and fades in with a spring that overshoots | Scale 0.6, opacity 0 |

`slide` moves the content without a fade (the backdrop still fades), and `scale` starts from 0.9.

`bounce` opens with a spring (small overshoot); `easing` applies to its close only, and the close has no bounce.

A spring takes longer to settle: the `bounce` open takes about 1.5x `duration` in practice.

Exit rule: when `easing` is not set, close uses an ease-in curve and lasts 80% of `duration`; when you set `easing`, it is used for open and close with the full `duration`.

```tsx
import { Button, Text, View } from 'react-native';
import { Easing } from 'react-native-reanimated';
import {
  ReanimatedModal,
  useReanimatedModal,
} from 'react-native-modal-with-reanimated';

export function SlowLinear() {
  const modal = useReanimatedModal();

  return (
    <View style={{ flex: 1, justifyContent: 'center' }}>
      <Button title="Open" onPress={modal.open} />
      <ReanimatedModal
        {...modal.props}
        animation="scale"
        duration={500}
        easing={Easing.linear}
      >
        <View style={{ backgroundColor: 'white', padding: 24 }}>
          <Text>Linear, 500 ms</Text>
        </View>
      </ReanimatedModal>
    </View>
  );
}
```

## Callbacks

| Callback | When it runs |
| --- | --- |
| `onClose` | The user asks to close: backdrop press (if `closeOnBackdropPress`) or Android back button. It does not run when you call `close()` yourself. |
| `onOpened` | The open animation has finished. |
| `onClosed` | The close animation has finished and the modal is unmounted. |

Use `onClose` to update your state, `onOpened` for work that needs the finished layout, and `onClosed` for cleanup.

`onClose` runs once per close: extra backdrop presses or back-button presses while the modal is closing are ignored.

```tsx
import { useRef, useState, type ComponentRef } from 'react';
import { Button, TextInput, View } from 'react-native';
import {
  ReanimatedModal,
  useReanimatedModal,
} from 'react-native-modal-with-reanimated';

export function CallbacksExample() {
  const modal = useReanimatedModal();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState('');

  return (
    <View style={{ flex: 1, justifyContent: 'center' }}>
      <Button title="Open" onPress={modal.open} />
      <ReanimatedModal
        {...modal.props}
        onOpened={() => inputRef.current?.focus()}
        onClosed={() => setText('')}
      >
        <View style={{ backgroundColor: 'white', padding: 24, width: 280 }}>
          <TextInput
            ref={inputRef}
            value={text}
            onChangeText={setText}
            placeholder="Type here"
          />
        </View>
      </ReanimatedModal>
    </View>
  );
}
```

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
| `backdropAccessibilityLabel` | `string` | `'Close'` | Screen-reader label of the backdrop button (used when `closeOnBackdropPress` is true). |
| `contentStyle` | `StyleProp<ViewStyle>` | `undefined` | Style of the content container. |
| `avoidKeyboard` | `boolean` | `true` | Lift the content above the keyboard. |
| `safeArea` | `boolean` | `true` | Pad the content by the safe-area insets. |
| `testID` | `string` | `'reanimated-modal'` | Base test id (`-content`, `-layout` and `-backdrop` are appended). |
| `children` | `ReactNode` | `undefined` | Modal content. |

## API

### `useReanimatedModal()`

Returns `UseReanimatedModalResult`:

| Field | Type | Description |
| --- | --- | --- |
| `isOpen` | `boolean` | Whether the modal is open. |
| `open` | `() => void` | Opens the modal. |
| `close` | `() => void` | Closes the modal. |
| `props` | `{ visible: boolean; onClose: () => void }` | Spread on `ReanimatedModal`. |

### `ReanimatedModalRef`

| Method | Description |
| --- | --- |
| `open()` | Opens the modal. |
| `close()` | Closes the modal. |

### Exports

- Component and hook: `ReanimatedModal`, `useReanimatedModal`.
- Types: `ReanimatedModalProps`, `ReanimatedModalRef`, `UseReanimatedModalResult`, `ModalAnimation`.
- `VERSION`: the package version string (`'0.1.0-beta.3'`).

## Custom backdrop

`renderBackdrop` receives the animation `progress` shared value (0 closed, 1 open). Use it to build your own backdrop. It is rendered inside the backdrop press area, so `closeOnBackdropPress` still works.

```tsx
import { Button, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import {
  ReanimatedModal,
  useReanimatedModal,
} from 'react-native-modal-with-reanimated';

function Tint({ progress }: { progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ opacity: progress.value }));
  return (
    <Animated.View
      style={[{ flex: 1, backgroundColor: 'rgba(40,60,120,0.55)' }, style]}
    />
  );
}

export function TintExample() {
  const modal = useReanimatedModal();

  return (
    <View style={{ flex: 1, justifyContent: 'center' }}>
      <Button title="Open" onPress={modal.open} />
      <ReanimatedModal
        {...modal.props}
        renderBackdrop={(progress) => <Tint progress={progress} />}
      >
        <View style={{ backgroundColor: 'white', padding: 24 }}>
          <Button title="Close" onPress={modal.close} />
        </View>
      </ReanimatedModal>
    </View>
  );
}
```

### Blur backdrop

`expo-blur` is an optional package that your app installs itself (`npx expo install expo-blur`); this library does not depend on it. Wrap `BlurView` in an `Animated.View` and animate the wrapper's opacity with `progress`. Do not animate `BlurView` props.

```tsx
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';

function BlurBackdrop({ progress }: { progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ opacity: progress.value }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

// <ReanimatedModal
//   {...modal.props}
//   renderBackdrop={(progress) => <BlurBackdrop progress={progress} />}
// >
```

## Recipes

### Confirm dialog

```tsx
import { Button, StyleSheet, Text, View } from 'react-native';
import {
  ReanimatedModal,
  useReanimatedModal,
} from 'react-native-modal-with-reanimated';

export function ConfirmDialog({ onConfirm }: { onConfirm: () => void }) {
  const modal = useReanimatedModal();

  return (
    <View>
      <Button title="Delete" onPress={modal.open} />
      <ReanimatedModal {...modal.props} animation="scale">
        <View style={styles.card}>
          <Text style={styles.title}>Delete this item?</Text>
          <View style={styles.row}>
            <Button title="Cancel" onPress={modal.close} />
            <Button
              title="Delete"
              color="#d32f2f"
              onPress={() => {
                modal.close();
                onConfirm();
              }}
            />
          </View>
        </View>
      </ReanimatedModal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: 'white', padding: 24, borderRadius: 16, width: 280 },
  title: { fontSize: 16, fontWeight: '600', marginBottom: 16 },
  row: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
});
```

### Form with a keyboard

`avoidKeyboard` is on by default, so the card lifts above the keyboard.

```tsx
import { Button, StyleSheet, TextInput, View } from 'react-native';
import {
  ReanimatedModal,
  useReanimatedModal,
} from 'react-native-modal-with-reanimated';

export function FormExample() {
  const modal = useReanimatedModal();

  return (
    <View>
      <Button title="Sign in" onPress={modal.open} />
      <ReanimatedModal {...modal.props} animation="slide">
        <View style={styles.card}>
          <TextInput style={styles.input} placeholder="Email" />
          <TextInput style={styles.input} placeholder="Password" secureTextEntry />
          <Button title="Submit" onPress={modal.close} />
        </View>
      </ReanimatedModal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: 'white', padding: 24, borderRadius: 16, width: 300 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10, marginBottom: 12 },
});
```

### Bottom-positioned card

The content container centers its children. Use `contentStyle` to push the card to the bottom.

```tsx
import { Button, Text, View } from 'react-native';
import {
  ReanimatedModal,
  useReanimatedModal,
} from 'react-native-modal-with-reanimated';

export function BottomCard() {
  const modal = useReanimatedModal();

  return (
    <View>
      <Button title="Open" onPress={modal.open} />
      <ReanimatedModal
        {...modal.props}
        animation="slide"
        contentStyle={{ justifyContent: 'flex-end' }}
      >
        <View style={{ backgroundColor: 'white', padding: 24, width: '100%' }}>
          <Text>Bottom card</Text>
        </View>
      </ReanimatedModal>
    </View>
  );
}
```

### Full-width content

Children are centered, so give them `width: '100%'` (or `alignSelf: 'stretch'`) to fill the width.

```tsx
import { Button, Text, View } from 'react-native';
import {
  ReanimatedModal,
  useReanimatedModal,
} from 'react-native-modal-with-reanimated';

export function FullWidth() {
  const modal = useReanimatedModal();

  return (
    <View>
      <Button title="Open" onPress={modal.open} />
      <ReanimatedModal {...modal.props}>
        <View style={{ backgroundColor: 'white', padding: 24, width: '100%' }}>
          <Text>Full width</Text>
          <Button title="Close" onPress={modal.close} />
        </View>
      </ReanimatedModal>
    </View>
  );
}
```

## Accessibility

- When `closeOnBackdropPress` is `true` (default), the backdrop is a button for screen readers (VoiceOver, TalkBack) with the label from `backdropAccessibilityLabel` (default `'Close'`). Translate it for your app:

  ```tsx
  <ReanimatedModal {...modal.props} backdropAccessibilityLabel="Đóng">
    {/* content */}
  </ReanimatedModal>
  ```

- When `closeOnBackdropPress` is `false`, the backdrop is hidden from screen readers.
- Reanimated follows the system Reduce Motion setting by default, so users who turn it on see the modal without the motion.
- Give your own buttons inside the modal clear labels; the modal does not add any to its content.

## Keyboard & safe area

- `avoidKeyboard` (default `true`) adds bottom padding equal to the keyboard height, so inputs stay visible.
- `safeArea` (default `true`) pads the content by the device safe-area insets (notch, home indicator). The modal provides its own `SafeAreaProvider`, because a native modal is outside the app tree. It works without your app's `SafeAreaProvider`.
- Set either to `false` to take over the layout yourself.

## Testing

The modal renders these test ids, built from the `testID` prop (default `'reanimated-modal'`):

- `${testID}-content`: the animated container (opacity and transform only).
- `${testID}-layout`: the inner layout view that holds `contentStyle`, the safe-area padding and the keyboard padding.
- `${testID}-backdrop`: the default backdrop (not rendered when you use `renderBackdrop`).

```tsx
import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { ReanimatedModal } from 'react-native-modal-with-reanimated';

test('shows the modal content', async () => {
  await render(
    <ReanimatedModal visible testID="my-modal">
      <Text>Hi</Text>
    </ReanimatedModal>
  );
  expect(screen.getByTestId('my-modal-content')).toBeTruthy();
});
```

Your Jest setup needs Reanimated's test utilities (see the Reanimated testing docs) and the safe-area mock from `react-native-safe-area-context/jest/mock`. The example uses `@testing-library/react-native` 14, where `render` is async; on older versions drop the `await`.

## Troubleshooting

- **Animations do not run or the app crashes on start (React Native CLI):** the worklets Babel plugin is probably missing. Add `'react-native-worklets/plugin'` as the last Babel plugin, then restart Metro with `npx react-native start --reset-cache`. Rebuild the app if you changed native dependencies.
- **Expo Go shows a version mismatch for Reanimated or Worklets:** Expo Go bundles fixed versions. Use a development build instead.
- **Crash or errors on the old architecture:** not supported. Reanimated 4 needs the New Architecture.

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
