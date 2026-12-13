import type { TextStyle } from 'react-native';
import { fonts } from './fonts';

/**
 * Mobile type scale, in points (pt).
 *
 * Points are already density-independent, so the same value looks the same
 * physical size on every phone — do NOT scale these by screen width.
 *
 * This is deliberately smaller than the web scale (16px body): native apps
 * like Instagram/Threads use ~15 body, ~13 secondary, ~11 captions.
 */
export const fontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  '2xl': 22,
  '3xl': 26,
  '4xl': 30,
} as const;

/**
 * Cap for the OS "Larger Text" accessibility setting. Text still grows for
 * users who need it, but not enough to break layouts. Applied by the shared
 * `Text` and `Input` components — always use those, not react-native's.
 */
export const MAX_FONT_SCALE = 1.2;

/** Border radii. */
export const radius = {
  sm: 8,
  md: 10,
  lg: 14,
  modal: 24,
  full: 999,
} as const;

/** Spacing scale (4pt grid). Use these for padding, margin and gap. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/** Standard control heights. 44 is Apple's minimum comfortable tap target. */
export const sizes = {
  /** Compact buttons/chips (profile actions, filters). */
  controlSm: 34,
  /** Primary buttons and text inputs. */
  controlMd: 48,
  /** Default horizontal screen padding. */
  screenPadding: 16,
  avatarSm: 32,
  avatarMd: 56,
  avatarLg: 80,
  icon: 22,
} as const;

const lh = (size: number, ratio = 1.4) => Math.round(size * ratio);

const heading = (
  size: number,
  family: string = fonts.heading.semibold,
): TextStyle => ({
  fontFamily: family,
  fontSize: size,
  lineHeight: lh(size, 1.25),
});

const body = (size: number, family: string): TextStyle => ({
  fontFamily: family,
  fontSize: size,
  lineHeight: lh(size),
});

/**
 * Text styles. Poppins (headings) runs large for its point size, so keep it
 * for screen titles; use Nunito `title`/`label`/`*Semibold` for names,
 * numbers and UI labels.
 */
export const typography = {
  // Screen titles (Poppins)
  h1: heading(fontSize['4xl'], fonts.heading.bold), // 30 — splash / hero only
  h2: heading(fontSize['3xl'], fonts.heading.bold), // 26 — auth screen titles
  h3: heading(fontSize['2xl']), // 22 — screen titles
  h4: heading(fontSize.xl), // 20
  h5: heading(fontSize.lg), // 17 — section titles, empty states
  h6: heading(fontSize.md), // 15

  // UI text (Nunito)
  /** 16 bold — names, stat numbers, list item titles. */
  title: body(16, fonts.body.bold),
  body: body(fontSize.md, fonts.body.regular),
  bodyMedium: body(fontSize.md, fonts.body.medium),
  bodySemibold: body(fontSize.md, fonts.body.semibold),
  bodyBold: body(fontSize.md, fonts.body.bold),
  small: body(fontSize.sm, fonts.body.regular),
  /** 13 semibold — compact buttons, chips, tab labels. */
  label: body(fontSize.sm, fonts.body.semibold),
  caption: body(fontSize.xs, fonts.body.regular),
  button: {
    fontFamily: fonts.body.semibold,
    fontSize: fontSize.md,
    lineHeight: lh(fontSize.md, 1.25),
  },
} satisfies Record<string, TextStyle>;
