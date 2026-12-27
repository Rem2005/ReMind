// src/theme/tokens.ts
export type ThemeMode = 'light' | 'dark';

export interface ReMindPaletteTokens {
  canvas: string;
  panel: string;
  ink: string;
  muted: string;
  line: string;
  wash: string;
  accent: string;
  action: string;
  onAction: string;
  brandBlue: string;
  softBlue: string;
  periwinkle: string;
  videoSurface: string;
  videoSurfaceAlt: string;
  videoBorder: string;
  videoDanger: string;
  videoDangerHover: string;
  shadowCard: string;
  shadowElevated: string;
  online: string;
}

export const LIGHT_TOKENS: ReMindPaletteTokens = {
  canvas: '#f4f8fc',
  panel: '#ffffff',
  ink: '#203b59',
  muted: '#4c6279',
  line: '#dbe6f0',
  wash: '#eaf3fb',
  accent: '#315d89',
  action: '#315d89',
  onAction: '#ffffff',
  brandBlue: '#6495c8',
  softBlue: '#d5e6f5',
  periwinkle: '#c9d4f0',
  videoSurface: '#182a3d',
  videoSurfaceAlt: '#20354b',
  videoBorder: 'rgba(168, 203, 237, 0.18)',
  videoDanger: '#b83c4b',
  videoDangerHover: '#9f2f3d',
  shadowCard: '0 2px 8px rgba(32, 59, 89, 0.03)',
  shadowElevated: '0 12px 32px rgba(32, 59, 89, 0.08)',
  online: '#2f8f5b',
};

export const DARK_TOKENS: ReMindPaletteTokens = {
  canvas: '#182a3d',
  panel: '#20354b',
  ink: '#f2f7fc',
  muted: '#b8cce0',
  line: '#3a536d',
  wash: '#263f59',
  accent: '#a8cbed',
  action: '#a8cbed',
  onAction: '#182a3d',
  brandBlue: '#6495c8',
  softBlue: '#d5e6f5',
  periwinkle: '#c9d4f0',
  videoSurface: '#12202f',
  videoSurfaceAlt: '#1b2e43',
  videoBorder: 'rgba(168, 203, 237, 0.22)',
  videoDanger: '#c84b59',
  videoDangerHover: '#b03947',
  shadowCard: '0 2px 10px rgba(8, 16, 26, 0.28)',
  shadowElevated: '0 14px 36px rgba(8, 16, 26, 0.42)',
  online: '#4ade80',
};

export const FONT_DISPLAY = "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";
export const FONT_BODY = "'Inter', system-ui, -apple-system, sans-serif";

export const MOTION = {
  easeOut: 'cubic-bezier(0.23, 1, 0.32, 1)',
  easeInOut: 'cubic-bezier(0.77, 0, 0.175, 1)',
  easeDrawer: 'cubic-bezier(0.32, 0.72, 0, 1)',
  pressDurationMs: 140,
  uiDurationMs: 200,
  modalDurationMs: 240,
} as const;

export const RADII = {
  badge: 11,
  control: 12,
  card: 16,
  pill: 9999,
} as const;

export function getPaletteTokens(mode: ThemeMode): ReMindPaletteTokens {
  return mode === 'dark' ? DARK_TOKENS : LIGHT_TOKENS;
}
