module.exports = {
  presets: ['module:@react-native/babel-preset'],
  // Reanimated 4 aliases this to react-native-worklets/plugin — keep a single entry, last in list if you add more plugins.
  plugins: [
    // htmlparser2 (HtmlText) ships `export * as` syntax.
    '@babel/plugin-transform-export-namespace-from',
    'react-native-worklets/plugin',
  ],
};
