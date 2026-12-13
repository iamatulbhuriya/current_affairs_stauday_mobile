import React, { createContext, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { palette, type ColorScheme, type ThemeColors } from './colors';
import { fonts } from './fonts';
import { fontSize, radius, sizes, spacing, typography } from './typography';

/** 'system' follows the device setting, like the web app's default. */
export type ThemePreference = ColorScheme | 'system';

type Theme = {
  scheme: ColorScheme;
  isDark: boolean;
  colors: ThemeColors;
  fonts: typeof fonts;
  fontSize: typeof fontSize;
  radius: typeof radius;
  spacing: typeof spacing;
  sizes: typeof sizes;
  typography: typeof typography;
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
};

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [preference, setPreference] = useState<ThemePreference>('system');

  const scheme: ColorScheme =
    preference === 'system'
      ? system === 'dark'
        ? 'dark'
        : 'light'
      : preference;

  const value = useMemo<Theme>(
    () => ({
      scheme,
      isDark: scheme === 'dark',
      colors: palette[scheme],
      fonts,
      fontSize,
      radius,
      spacing,
      sizes,
      typography,
      preference,
      setPreference,
    }),
    [scheme, preference],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside <ThemeProvider>');
  }
  return ctx;
}
