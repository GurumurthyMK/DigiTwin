/**
 * DigiTwin design tokens — single source of truth.
 *
 * Web consumes these via CSS custom properties (see apps/web/app/globals.css).
 * Mobile consumes them via `tokens` export (see apps/mobile/constants/tokens.ts).
 * Never hard-code raw values inside components; import from here.
 */

export const colors = {
  background: {
    base: '#0B0D12',
    sunken: '#07090D',
    overlay: 'rgba(7, 9, 13, 0.72)',
  },
  surface: {
    base: '#11141B',
    elevated: '#171B24',
    overlay: '#1E2431',
    glass: 'rgba(23, 27, 36, 0.66)',
    glassBorder: 'rgba(255, 255, 255, 0.08)',
  },
  brand: {
    primary: '#6D5DFB',
    primaryHover: '#7D6FFF',
    primaryActive: '#5B4DE8',
    primaryMuted: 'rgba(109, 93, 251, 0.14)',
    secondary: '#42D9FF',
    secondaryMuted: 'rgba(66, 217, 255, 0.12)',
    gradientFrom: '#6D5DFB',
    gradientTo: '#42D9FF',
  },
  text: {
    primary: '#F2F4F8',
    secondary: '#9AA3B2',
    tertiary: '#5F6879',
    inverse: '#0B0D12',
  },
  border: {
    subtle: 'rgba(255, 255, 255, 0.06)',
    default: 'rgba(255, 255, 255, 0.09)',
    strong: 'rgba(255, 255, 255, 0.14)',
    focus: 'rgba(109, 93, 251, 0.65)',
  },
  status: {
    success: '#35D07F',
    successMuted: 'rgba(53, 208, 127, 0.13)',
    warning: '#FFB84D',
    warningMuted: 'rgba(255, 184, 77, 0.13)',
    danger: '#FF5C6C',
    dangerMuted: 'rgba(255, 92, 108, 0.13)',
    info: '#42D9FF',
    infoMuted: 'rgba(66, 217, 255, 0.12)',
  },
  chart: {
    indigo: '#6D5DFB',
    cyan: '#42D9FF',
    green: '#35D07F',
    amber: '#FFB84D',
    rose: '#FF5C6C',
    slate: '#8B93A7',
  },
} as const;

export const typography = {
  fontFamily: {
    sans: "'Inter', 'Geist', ui-sans-serif, system-ui, -apple-system, sans-serif",
    display: "'Geist', 'Inter', ui-sans-serif, system-ui, sans-serif",
    mono: "'Geist Mono', ui-monospace, 'SF Mono', Menlo, monospace",
  },
  scale: {
    display: { size: 32, lineHeight: 38, weight: 650, letterSpacing: '-0.02em' },
    h1: { size: 24, lineHeight: 30, weight: 650, letterSpacing: '-0.015em' },
    h2: { size: 20, lineHeight: 26, weight: 600, letterSpacing: '-0.01em' },
    h3: { size: 16, lineHeight: 22, weight: 600, letterSpacing: '-0.005em' },
    body: { size: 14, lineHeight: 21, weight: 400, letterSpacing: '0em' },
    bodyStrong: { size: 14, lineHeight: 21, weight: 550, letterSpacing: '0em' },
    small: { size: 12.5, lineHeight: 18, weight: 400, letterSpacing: '0em' },
    caption: { size: 11.5, lineHeight: 16, weight: 500, letterSpacing: '0.02em' },
    metric: { size: 28, lineHeight: 32, weight: 700, letterSpacing: '-0.02em' },
  },
} as const;

export const spacing = {
  px: 1,
  '0': 0,
  '1': 4,
  '2': 8,
  '3': 12,
  '4': 16,
  '5': 20,
  '6': 24,
  '8': 32,
  '10': 40,
  '12': 48,
  '16': 64,
} as const;

export const radius = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  full: 999,
} as const;

export const borders = {
  subtle: '1px solid rgba(255, 255, 255, 0.06)',
  default: '1px solid rgba(255, 255, 255, 0.09)',
  strong: '1px solid rgba(255, 255, 255, 0.14)',
} as const;

export const elevation = {
  none: 'none',
  sm: '0 1px 2px rgba(0, 0, 0, 0.45)',
  md: '0 8px 24px rgba(0, 0, 0, 0.42)',
  lg: '0 16px 48px rgba(0, 0, 0, 0.5)',
  glow: '0 0 0 1px rgba(109, 93, 251, 0.22), 0 8px 32px rgba(109, 93, 251, 0.18)',
} as const;

export const motion = {
  duration: {
    instant: 90,
    fast: 150,
    base: 220,
    slow: 340,
    slower: 480,
  },
  easing: {
    standard: 'cubic-bezier(0.22, 1, 0.36, 1)',
    spring: 'cubic-bezier(0.34, 1.4, 0.44, 1)',
    exit: 'cubic-bezier(0.4, 0, 0.2, 1)',
  },
} as const;

export const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

export const tokens = {
  colors,
  typography,
  spacing,
  radius,
  borders,
  elevation,
  motion,
  breakpoints,
} as const;

export type Tokens = typeof tokens;
