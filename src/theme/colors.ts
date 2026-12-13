/**
 * Color palette mirrored from the Stauday web app
 * (frontend/app/globals.css + quiz-play / result module tokens).
 * Keep both in sync when the web palette changes.
 */

export type ColorScheme = 'light' | 'dark';

const light = {
  // Base
  background: '#FAFAFA',
  foreground: '#111111',
  card: '#FFFFFF',
  muted: '#8A8A8A',
  border: '#E8E8E8',

  // Primary button (black on light, white on dark)
  primary: '#000000',
  onPrimary: '#FFFFFF',

  // Filled gray button (profile actions)
  buttonMuted: '#F2F2F2',
  buttonMutedPressed: '#E6E6E6',

  // Brand accent (violet — nav line / glow on web)
  accent: '#7C3AED',
  accentSoft: 'rgba(124, 58, 237, 0.15)',
  accentGlow: 'rgba(124, 58, 237, 0.55)',

  // Sidebar / navigation
  sidebarBg: '#F5F5F5',
  sidebarSurface: '#FAFAFA',
  sidebarBorder: '#E8E8E8',
  sidebarActive: '#F0F0F0',
  sidebarHover: '#EFEFEF',
  navLink: '#8A8A8A',
  navLinkActive: '#000000',

  // Modal
  modalBackdrop: 'rgba(0, 0, 0, 0.18)',
  modalSurface: '#F4F5F7',

  // Bottom sheet (options menu)
  sheetBackdrop: 'rgba(0, 0, 0, 0.35)',
  sheetSurface: '#F2F2F2',
  sheetItem: '#FFFFFF',

  // Toast (Threads-style: dark pill in light mode, raised gray in dark)
  toastBg: '#1A1A1A',
  toastText: '#FFFFFF',
  modalBorder: '#E4E9F1',
  modalMuted: '#607086',
  fieldBg: '#FFFFFF',
  fieldBorder: '#E4E9F1',
  overlay: 'rgba(0, 0, 0, 0.3)',

  // Glass
  glassSurface: 'rgba(255, 255, 255, 0.65)',
  glassBorder: 'rgba(0, 0, 0, 0.08)',

  // Quiz / result states
  correct: '#18B978',
  correctPressed: '#14A66B',
  wrong: '#E53E3E',
  skipped: '#9A9A9A',
  attempted: '#555555',
  answered: '#D9EFE5',
  marked: '#FFB13B',
  unanswered: '#9CAAB8',

  // Status
  success: '#16A34A',
  danger: '#DC2626',
  warning: '#F59E0B',
  orange: '#EA580C',
  info: '#2563EB',
};

export type ThemeColors = typeof light;

const dark: ThemeColors = {
  background: '#101010',
  foreground: '#FFFFFF',
  card: '#181818',
  muted: '#8A8A8A',
  border: '#262626',

  primary: '#FFFFFF',
  onPrimary: '#000000',

  buttonMuted: '#222222',
  buttonMutedPressed: '#2E2E2E',

  accent: '#740DF6',
  accentSoft: 'rgba(168, 85, 247, 0.2)',
  accentGlow: 'rgba(168, 85, 247, 0.65)',

  sidebarBg: '#101010',
  sidebarSurface: '#101010',
  sidebarBorder: '#1F1F1F',
  sidebarActive: '#2D2D2D',
  sidebarHover: '#161616',
  navLink: '#8A8A8A',
  navLinkActive: '#FFFFFF',

  modalBackdrop: 'rgba(0, 0, 0, 0.3)',
  modalSurface: '#121212',

  sheetBackdrop: 'rgba(0, 0, 0, 0.55)',
  sheetSurface: '#1C1C1C',
  sheetItem: '#2A2A2A',

  toastBg: '#2C2C2C',
  toastText: '#FFFFFF',
  modalBorder: '#262626',
  modalMuted: '#777777',
  fieldBg: '#101010',
  fieldBorder: '#262626',
  overlay: 'rgba(0, 0, 0, 0.65)',

  glassSurface: 'rgba(16, 16, 16, 0.72)',
  glassBorder: 'rgba(255, 255, 255, 0.12)',

  correct: '#2ACA88',
  correctPressed: '#1EB97A',
  wrong: '#FC8181',
  skipped: '#555555',
  attempted: '#A3A3A3',
  answered: '#1F3A2F',
  marked: '#CF8D2C',
  unanswered: '#555555',

  success: '#16A34A',
  danger: '#EF4444',
  warning: '#F59E0B',
  orange: '#EA580C',
  info: '#2563EB',
};

export const palette: Record<ColorScheme, ThemeColors> = { light, dark };
