const path = require('path');
const { getConfig } = require('react-native-builder-bob/babel-config');
const pkg = require('../package.json');

const root = path.resolve(__dirname, '..');

module.exports = function (api) {
  api.cache(true);

  return getConfig(
    {
      // babel-preset-expo adds the worklets plugin itself; it is added
      // explicitly below (and must stay last), so turn the automatic one off.
      presets: [['babel-preset-expo', { worklets: false }]],
      plugins: ['react-native-worklets/plugin'],
    },
    { root, pkg }
  );
};
