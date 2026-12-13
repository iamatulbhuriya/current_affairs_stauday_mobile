import React from 'react';
import { Text as RNText, type TextProps } from 'react-native';
import { MAX_FONT_SCALE } from '../../theme';

/**
 * Drop-in replacement for react-native's `Text` that caps the OS font-size
 * multiplier (see MAX_FONT_SCALE). Import this everywhere instead of
 * `Text` from 'react-native' — ESLint enforces it.
 */
export function Text({
  maxFontSizeMultiplier = MAX_FONT_SCALE,
  ...rest
}: TextProps) {
  return <RNText maxFontSizeMultiplier={maxFontSizeMultiplier} {...rest} />;
}
