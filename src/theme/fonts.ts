/**
 * Same font families as the Stauday web app:
 *   - Nunito  → body text   (web: --font-manrope / font-sans)
 *   - Poppins → headings    (web: --font-sora, used on h1–h6)
 *
 * Static TTFs live in src/assets/fonts and are linked with
 * `npx react-native-asset`. Each value below is the font's PostScript
 * name, which equals its file name, so it works on both iOS and Android.
 *
 * Use a weight-specific family instead of `fontWeight` — on Android,
 * `fontWeight` does not select a different custom font file.
 */
export const fonts = {
  body: {
    regular: 'Nunito-Regular',
    medium: 'Nunito-Medium',
    semibold: 'Nunito-SemiBold',
    bold: 'Nunito-Bold',
  },
  heading: {
    regular: 'Poppins-Regular',
    medium: 'Poppins-Medium',
    semibold: 'Poppins-SemiBold',
    bold: 'Poppins-Bold',
  },
} as const;
