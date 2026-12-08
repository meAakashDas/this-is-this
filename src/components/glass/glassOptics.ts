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
  rim: 0.25,
  bevel: 0.2,
  inner: 0.05,
  reflection: 0.08,
  caustic: 0,
  outlineColor: '#000000',
  outlineAlpha: 0.08,
  dark: {
    outlineColor: '#ffffff',
    outlineAlpha: 0.16,
  },
};

export const TINTED_PRIMARY_CLASS =
  'bg-[#0066CC] text-white hover:bg-[#005bb5] active:bg-[#004c99]';

export const TINTED_SECONDARY_CLASS =
  'bg-white dark:bg-[#1c1c1e] text-[#171717] dark:text-[#f5f5f7] hover:bg-[#f7f7f5] dark:hover:bg-[#2c2c2e] ring-1 ring-[#e8e8e6] dark:ring-[#38383a]';
