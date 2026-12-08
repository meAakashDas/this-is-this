import React from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon } from '@hugeicons/core-free-icons';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { TINTED_PRIMARY_CLASS, TINTED_SECONDARY_CLASS } from './glassOptics';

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
          tempo="quick"
          size="lg"
          className={`btn btn-primary hero-btn hero-btn-primary ${TINTED_PRIMARY_CLASS} no-underline group w-full sm:w-auto font-medium`}
          icon={<HugeiconsIcon icon={ArrowRight01Icon} />}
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
          tempo="quick"
          size="lg"
          className={`hero-btn hero-btn-secondary ${TINTED_SECONDARY_CLASS} no-underline w-full sm:w-auto font-medium`}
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
