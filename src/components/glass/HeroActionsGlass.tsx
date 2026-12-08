import React from 'react';
import { ArrowRight } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';

interface HeroActionsGlassProps {
  primaryCtaText: string;
  primaryCtaUrl: string;
  primaryCtaVisible: boolean;
  secondaryCtaText: string;
  secondaryCtaUrl: string;
  secondaryCtaVisible: boolean;
}

export const HeroActionsGlass: React.FC<HeroActionsGlassProps> = ({
  primaryCtaText,
  primaryCtaUrl,
  primaryCtaVisible,
  secondaryCtaText,
  secondaryCtaUrl,
  secondaryCtaVisible,
}) => {
  if (!primaryCtaVisible && !secondaryCtaVisible) return null;

  return (
    <div className="hero-actions pt-4 sm:pt-5 flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
      {primaryCtaVisible && (
        <GlassButton
          asChild
          material="tinted"
          size="lg"
          className="btn btn-primary hero-btn hero-btn-primary bg-[#0071e3] text-white hover:bg-[#0077ed] active:bg-[#005bb5] no-underline group w-full sm:w-auto font-medium"
          icon={<ArrowRight aria-hidden="true" className="hero-btn-arrow transition-transform group-hover:translate-x-0.5" />}
          iconPosition="end"
        >
          <a href={primaryCtaUrl}>
            <span>{primaryCtaText}</span>
          </a>
        </GlassButton>
      )}
      {secondaryCtaVisible && (
        <GlassButton
          asChild
          material="tinted"
          size="lg"
          className="btn btn-secondary hero-btn hero-btn-secondary border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-muted)] no-underline w-full sm:w-auto font-medium"
        >
          <a href={secondaryCtaUrl}>
            <span>{secondaryCtaText}</span>
          </a>
        </GlassButton>
      )}
    </div>
  );
};

export default HeroActionsGlass;
