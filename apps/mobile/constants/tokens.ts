/**
 * Mobile mirror of `@digitwin/tokens` (packages/tokens/src/index.ts).
 *
 * The values are duplicated deliberately: Metro does not follow the
 * workspace symlink without extra monorepo plumbing, and Phase 1 must stay
 * dependency-light. Keep the two files in sync — a shared build-time import
 * (e.g. via `watchFolders`) is the recommended Phase 2 improvement.
 * Never hard-code raw values inside components; import from here.
 */

export type ThemeName = 'dark' | 'light';

export const darkColors = {
  bg: '#0B0D12',
  bgSunken: '#07090D',
  surface: '#11141B',
  elevated: '#171B24',
  overlay: '#1E2431',
  glass: 'rgba(23, 27, 36, 0.82)',
  glassBorder: 'rgba(255, 255, 255, 0.08)',
  brand: '#6D5DFB',
  brandHover: '#7D6FFF',
  brandMuted: 'rgba(109, 93, 251, 0.14)',
  accent: '#42D9FF',
  accentMuted: 'rgba(66, 217, 255, 0.12)',
  ink: '#F2F4F8',
  muted: '#9AA3B2',
  faint: '#79839A',
  wash: 'rgba(255, 255, 255, 0.05)',
  washStrong: 'rgba(255, 255, 255, 0.09)',
  borderSubtle: 'rgba(255, 255, 255, 0.06)',
  borderDefault: 'rgba(255, 255, 255, 0.09)',
  borderStrong: 'rgba(255, 255, 255, 0.14)',
  success: '#35D07F',
  successMuted: 'rgba(53, 208, 127, 0.13)',
  warning: '#FFB84D',
  warningMuted: 'rgba(255, 184, 77, 0.13)',
  danger: '#FF5C6C',
  dangerMuted: 'rgba(255, 92, 108, 0.13)',
  /** Text colors that read well on their muted fills. */
  brandText: '#B9B0FF',
  accentText: '#7FE3FF',
  successText: '#5FE3A1',
  warningText: '#FFC878',
  dangerText: '#FF8A96',
  /** Text on saturated brand fills (both themes). */
  onBrand: '#FFFFFF',
  neutralWash: 'rgba(255, 255, 255, 0.05)',
  track: 'rgba(255, 255, 255, 0.07)',
  handle: 'rgba(255, 255, 255, 0.15)',
  scrim: 'rgba(7, 9, 13, 0.7)',
} as const;

/** Coherent light equivalent of the dark identity. Dark stays default. */
export const lightColors = {
  bg: '#F4F5F8',
  bgSunken: '#E8EAF0',
  surface: '#FFFFFF',
  elevated: '#FFFFFF',
  overlay: '#FFFFFF',
  glass: 'rgba(255, 255, 255, 0.9)',
  glassBorder: 'rgba(20, 23, 31, 0.08)',
  brand: '#5B4DE8',
  brandHover: '#6D5DFB',
  brandMuted: 'rgba(91, 77, 232, 0.1)',
  accent: '#0B7EA8',
  accentMuted: 'rgba(11, 126, 168, 0.1)',
  ink: '#14171F',
  muted: '#57606F',
  faint: '#6B7484',
  wash: 'rgba(20, 23, 31, 0.04)',
  washStrong: 'rgba(20, 23, 31, 0.07)',
  borderSubtle: 'rgba(20, 23, 31, 0.07)',
  borderDefault: 'rgba(20, 23, 31, 0.12)',
  borderStrong: 'rgba(20, 23, 31, 0.2)',
  success: '#14854A',
  successMuted: 'rgba(20, 133, 74, 0.1)',
  warning: '#92580A',
  warningMuted: 'rgba(146, 88, 10, 0.1)',
  danger: '#C22744',
  dangerMuted: 'rgba(194, 39, 68, 0.08)',
  /** Text colors that read well on their muted fills. */
  brandText: '#4F46E5',
  accentText: '#0B6E96',
  successText: '#0E7A4C',
  warningText: '#92580A',
  dangerText: '#C22744',
  /** Text on saturated brand fills (both themes). */
  onBrand: '#FFFFFF',
  neutralWash: 'rgba(20, 23, 31, 0.04)',
  track: 'rgba(20, 23, 31, 0.1)',
  handle: 'rgba(20, 23, 31, 0.18)',
  scrim: 'rgba(20, 23, 31, 0.45)',
} as const;

export type ThemeColors = typeof darkColors | typeof lightColors;

/** Dark-first default. Prefer `useColors()` from `@/lib/theme` so the
 *  active theme applies; this export stays for non-component contexts. */
export const colors = darkColors;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { xs: 6, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, full: 999 } as const;

export const type = {
  display: { size: 28, lineHeight: 34, weight: '700' as const },
  h1: { size: 22, lineHeight: 28, weight: '700' as const },
  h2: { size: 18, lineHeight: 24, weight: '600' as const },
  h3: { size: 15, lineHeight: 21, weight: '600' as const },
  body: { size: 14, lineHeight: 21, weight: '400' as const },
  bodyStrong: { size: 14, lineHeight: 21, weight: '600' as const },
  small: { size: 12.5, lineHeight: 18, weight: '400' as const },
  caption: { size: 11.5, lineHeight: 16, weight: '500' as const },
} as const;

export const motion = {
  fast: 150,
  base: 220,
  slow: 340,
} as const;
