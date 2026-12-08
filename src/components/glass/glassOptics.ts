import { setGlassTempo } from '@/components/liquid-glass/engine';
import type { GlassOptics } from '@/components/liquid-glass/glass-layer';

setGlassTempo('quick');

/**
 * Clean hairline input optics for flat white/off-white & dark surfaces
 * so GlassInput renders without murky WebGL drop-shadow blotches.
 */
export const FLAT_INPUT_OPTICS: GlassOptics = {
  shadow: 0,
  shadowSoftness: 0.05,
  shadowOffset: 0,
  rim: 0.2,
  bevel: 0.15,
  inner: 0.04,
  reflection: 0.06,
  caustic: 0,
  outlineColor: '#000000',
  outlineAlpha: 0.08,
  dark: {
    outlineColor: '#ffffff',
    outlineAlpha: 0.16,
  },
};

export const FLAT_CARD_OPTICS: GlassOptics = {
  shadow: 0,
  shadowSoftness: 0.04,
  shadowOffset: 0,
  rim: 0.22,
  bevel: 0.18,
  inner: 0.03,
  reflection: 0.05,
  caustic: 0,
  outlineColor: '#000000',
  outlineAlpha: 0.06,
  dark: {
    outlineColor: '#ffffff',
    outlineAlpha: 0.14,
  },
};

export const TINTED_CARD_CLASS =
  'flat-glass-card surface-card bg-[var(--bg-elevated)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] rounded-[14px] relative';

export const TINTED_PRIMARY_CLASS =
  'bg-[#0066CC] bg-gradient-to-b from-[#0071E3] to-[#0066CC] text-white border border-[#005bb5]/25 shadow-[0_1px_2px_rgba(0,0,0,0.08)] hover:from-[#0077ED] hover:to-[#0066CC] hover:shadow-[0_3px_10px_rgba(0,102,204,0.22)] hover:-translate-y-[0.5px] active:translate-y-0 transition-all duration-150';

export const TINTED_SECONDARY_CLASS =
  'bg-white dark:bg-[#1c1c1e] bg-gradient-to-b from-white to-[#fafaf9] dark:from-[#232326] dark:to-[#1c1c1e] text-[#171717] dark:text-[#f5f5f7] border border-[#e5e5e3] dark:border-[#38383a] shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.25)] hover:border-[#d0d0cc] dark:hover:border-[#48484c] hover:shadow-[0_2px_8px_rgba(0,0,0,0.07)] dark:hover:shadow-[0_2px_8px_rgba(0,0,0,0.35)] hover:-translate-y-[0.5px] active:translate-y-0 transition-all duration-150';
