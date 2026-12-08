import React from 'react';
import { GlassSurfaceCard } from './GlassSurfaceCard';
import { GlassLinkButton } from './GlassLinkButton';

interface JournalCardGlassProps {
  heading: string;
  description: string;
  ctaText: string;
  ctaUrl: string;
}

export const JournalCardGlass: React.FC<JournalCardGlassProps> = ({
  heading,
  description,
  ctaText,
  ctaUrl,
}) => {
  return (
    <GlassSurfaceCard className="max-w-xl mx-auto p-6 sm:p-8 flex flex-col items-center text-center gap-5">
      <div className="flex flex-col items-center gap-2">
        <h2 id="journal-heading" className="journal-heading m-0">
          <a
            href={ctaUrl}
            className="journal-title-link inline-flex items-center justify-center type-h1 text-[var(--ink-primary)] hover:text-[var(--accent-text)] transition-colors no-underline"
          >
            {heading}
          </a>
        </h2>
        <p className="type-body-sm text-[var(--ink-muted)] m-0 leading-[1.58]">
          {description}
        </p>
      </div>
      <GlassLinkButton
        href={ctaUrl}
        label={ctaText}
        size="md"
        variant="secondary"
        icon="arrow-right"
        iconPosition="end"
        className="shrink-0"
      />
    </GlassSurfaceCard>
  );
};

export default JournalCardGlass;
