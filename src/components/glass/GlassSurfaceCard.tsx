import React from 'react';
import { GlassCard } from '@/components/liquid-glass/glass-card';
import { FLAT_CARD_OPTICS, TINTED_CARD_CLASS } from './glassOptics';

export interface GlassSurfaceCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
}

export const GlassSurfaceCard: React.FC<GlassSurfaceCardProps> = ({
  children,
  className = '',
  ...rest
}) => {
  return (
    <GlassCard
      material="tinted"
      optics={FLAT_CARD_OPTICS}
      className={`${TINTED_CARD_CLASS} ${className}`}
      {...rest}
    >
      {children}
    </GlassCard>
  );
};

export default GlassSurfaceCard;
