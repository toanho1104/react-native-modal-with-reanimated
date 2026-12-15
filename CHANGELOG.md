# Changelog

All notable changes to this project are documented here. The format is
based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this
project follows [Semantic Versioning](https://semver.org/).

## [0.1.0-beta.3] - 2026-12-15

### Added
- `backdropAccessibilityLabel` prop (default `'Close'`): the backdrop is
  announced as a button by screen readers.
- `${testID}-layout` test id for the inner layout view.

### Changed
- Open/close animations now only animate `opacity` and `transform`; the
  safe-area padding, `contentStyle` and keyboard padding moved to an inner
  layout view, so no layout work runs on each animation frame.
- When `closeOnBackdropPress` is `false`, the backdrop is hidden from
  screen readers.

### Fixed
- `onClose` no longer fires again when the backdrop or the Android back
  button is pressed while the modal is closing.
- Android: the keyboard offset detection follows window size changes
  (rotation).

## [0.1.0-beta.2] - 2026-12-14

### Added
- `bounce` animation preset: opens with a spring (small overshoot).

### Changed
- Default close is faster: ease-in cubic over 80% of `duration` when no
  `easing` is set. A custom `easing` keeps the full duration and curve.
- `slide` no longer fades its content; `scale` starts from 0.9.
- README rewritten as a full guide (install for Expo and React Native
  CLI, usage, animations, callbacks, API, recipes, testing).

### Fixed
- Changing `animation`, `duration` or `easing` while the modal is open
  no longer restarts the open animation.

## [0.1.0-beta.1] - 2026-12-11

### Added
- First beta: `ReanimatedModal` on top of React Native's `Modal`,
  animated with Reanimated (`fade`, `slide`, `scale`), `duration` and
  `easing` props.
- `useReanimatedModal()` hook, ref API (`open`/`close`) and controlled
  `visible` prop.
- Default backdrop with `backdropColor` and `closeOnBackdropPress`, or a
  custom one through `renderBackdrop(progress)`.
- Keyboard avoidance and safe-area padding, on by default.

[0.1.0-beta.3]: https://github.com/toanho1104/react-native-modal-with-reanimated/compare/v0.1.0-beta.2...dev
[0.1.0-beta.2]: https://github.com/toanho1104/react-native-modal-with-reanimated/releases/tag/v0.1.0-beta.2
[0.1.0-beta.1]: https://github.com/toanho1104/react-native-modal-with-reanimated/releases/tag/v0.1.0-beta.1
