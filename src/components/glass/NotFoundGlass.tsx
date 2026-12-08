import React from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { GlassCard } from '@/components/liquid-glass/glass-card';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassBadge } from '@/components/liquid-glass/glass-badge';

const COLS = 13;
const ROWS = 7;

const fade = (col: number, row: number) => {
  const distance = Math.hypot((col - (COLS - 1) / 2) / (COLS / 2), (row - (ROWS - 1) / 2) / (ROWS / 2));
  return Math.min(1, Math.max(0, (1 - distance) / 0.45));
};

export const NotFoundGlass: React.FC = () => {
  return (
    <div className="relative isolate overflow-hidden flex items-center justify-center py-8 sm:py-12 w-full">
      {/* Minimalist subtle monochrome hairline grid backdrop so clear GlassCard optics refract naturally */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute top-1/2 left-1/2 -z-10 grid -translate-x-1/2 -translate-y-1/2 grid-cols-[repeat(13,40px)]"
      >
        {Array.from({ length: COLS * ROWS }, (_, i) => (
          <span
            key={i}
            className="relative size-10"
            style={{ opacity: fade(i % COLS, Math.floor(i / COLS)) }}
          >
            <span className="absolute inset-x-0 top-0 h-px bg-[var(--border-hairline)]" />
            <span className="absolute inset-y-0 left-0 w-px bg-[var(--border-hairline)]" />
          </span>
        ))}
      </div>

      <GlassCard
        className="error-card rounded-[24px] p-8 sm:p-12 max-w-lg w-full text-center flex flex-col items-center gap-5 border border-[var(--border-hairline)]"
        tint={0.82}
      >
        <GlassBadge className="bg-[var(--bg-surface)] text-[var(--ink-secondary)]">
          404
        </GlassBadge>

        <h1 className="error-title type-h1 text-[var(--ink-primary)] m-0 text-balance">
          Page or Resource Not Found
        </h1>

        <p className="error-desc type-body-md text-[var(--ink-muted)] m-0 max-w-md mx-auto leading-relaxed">
          The link you followed may be outdated, or the specific resource number
          is currently being authored for the archive.
        </p>

        <div className="error-actions flex flex-col sm:flex-row items-center justify-center gap-3 pt-3 w-full sm:w-auto">
          <GlassButton
            asChild
            material="tinted"
            size="lg"
            className="bg-[#0066CC] text-white hover:bg-[#005bb5] w-full sm:w-auto no-underline font-medium"
            icon={<ArrowLeft aria-hidden="true" />}
            iconPosition="start"
          >
            <a href="/">
              <span>Return to Homepage</span>
            </a>
          </GlassButton>

          <GlassButton
            asChild
            material="tinted"
            size="lg"
            className="border border-[#e8e8e6] dark:border-[#38383a] bg-white dark:bg-[#1c1c1e] text-[#171717] dark:text-[#f5f5f7] hover:bg-[#f7f7f5] dark:hover:bg-[#2c2c2e] w-full sm:w-auto no-underline font-medium"
            icon={<Search aria-hidden="true" className="text-[var(--ink-muted)]" />}
            iconPosition="start"
          >
            <a href="/resources">
              <span>Look Up a Resource</span>
            </a>
          </GlassButton>
        </div>
      </GlassCard>
    </div>
  );
};

export default NotFoundGlass;
