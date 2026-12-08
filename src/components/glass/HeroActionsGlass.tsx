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
          className="btn btn-primary hero-btn hero-btn-primary bg-[#0066CC] text-white hover:bg-[#005bb5] active:bg-[#004c99] no-underline group w-full sm:w-auto font-medium"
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
          className="hero-btn hero-btn-secondary border border-[#e8e8e6] dark:border-[#38383a] bg-white dark:bg-[#1c1c1e] text-[#171717] dark:text-[#f5f5f7] hover:bg-[#f7f7f5] dark:hover:bg-[#2c2c2e] no-underline w-full sm:w-auto font-medium"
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
