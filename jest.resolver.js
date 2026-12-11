// Chains the React Native preset resolver with the Reanimated/Worklets one
// (which skips the `.native` builds that need the native runtime).
const reactNativeResolver = require('@react-native/jest-preset/jest/resolver');
const reanimatedResolver = require('react-native-reanimated/jest/resolver');

module.exports = (request, options) =>
  reanimatedResolver(request, {
    ...options,
    defaultResolver: (path, opts) =>
      reactNativeResolver(path, {
        ...opts,
        defaultResolver: options.defaultResolver,
      }),
  });
