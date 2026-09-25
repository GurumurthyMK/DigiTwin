/**
 * Mobile mirror of `@digitwin/tokens` (packages/tokens/src/index.ts).
 *
 * The values are duplicated deliberately: Metro does not follow the
 * workspace symlink without extra monorepo plumbing, and Phase 1 must stay
 * dependency-light. Keep the two files in sync — a shared build-time import
 * (e.g. via `watchFolders`) is the recommended Phase 2 improvement.
 * Never hard-code raw values inside components; import from here.
 */

export const colors = {
  bg: '#0B0D12',
  bgSunken: '#07090D',
  surface: '#11141B',
  elevated: '#171B24',
  overlay: '#1E2431',
  brand: '#6D5DFB',
  brandHover: '#7D6FFF',
  brandMuted: 'rgba(109, 93, 251, 0.14)',
  accent: '#42D9FF',
  accentMuted: 'rgba(66, 217, 255, 0.12)',
  ink: '#F2F4F8',
  muted: '#9AA3B2',
  faint: '#79839A',
  borderSubtle: 'rgba(255, 255, 255, 0.06)',
  borderDefault: 'rgba(255, 255, 255, 0.09)',
  borderStrong: 'rgba(255, 255, 255, 0.14)',
  success: '#35D07F',
  successMuted: 'rgba(53, 208, 127, 0.13)',
  warning: '#FFB84D',
  warningMuted: 'rgba(255, 184, 77, 0.13)',
  danger: '#FF5C6C',
  dangerMuted: 'rgba(255, 92, 108, 0.13)',
} as const;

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
