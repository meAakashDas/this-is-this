import React from 'react';
import { GlassBadge } from '@/components/liquid-glass/glass-badge';
import './glassOptics';

interface HeroBadgeGlassProps {
  label?: string;
  href?: string;
}

export const HeroBadgeGlass: React.FC<HeroBadgeGlassProps> = ({
  label = 'New',
  href = '/resources/001',
}) => {
  const safeWord = label.trim().split(/\s+/)[0].slice(0, 6) || 'New';

  return (
    <a
      href={href}
      className="hero-update-pill inline-flex items-center no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3291FF] rounded-full"
      aria-label={`${safeWord}: view latest resource`}
    >
      <GlassBadge
        speed={0.35}
        tint={0.88}
        className="bg-[var(--bg-surface)] text-[var(--ink-primary)] border border-[var(--border-hairline)]"
      >
        {safeWord}
      </GlassBadge>
    </a>
  );
};

export default HeroBadgeGlass;
