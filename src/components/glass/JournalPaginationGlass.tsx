import React from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons';
import { GlassSurfaceCard } from './GlassSurfaceCard';
import { getJournalPublicUrl } from '@/utils/resourceSearch';

interface ArticleRef {
  id?: string;
  legacyId?: string;
  order?: number;
  slug: string;
  title: string;
}

interface JournalPaginationGlassProps {
  prev?: ArticleRef;
  next?: ArticleRef;
}

export const JournalPaginationGlass: React.FC<JournalPaginationGlassProps> = ({
  prev,
  next,
}) => {
  return (
    <nav
      className="article-pagination grid grid-cols-1 sm:grid-cols-2 gap-4 pt-8 border-t border-[var(--border-hairline)]"
      aria-label="Adjacent Articles"
    >
      {prev ? (
        <GlassSurfaceCard className="p-0 overflow-hidden">
          <a
            href={getJournalPublicUrl(prev)}
            className="pagination-link group flex flex-col p-5 sm:p-6 no-underline text-inherit h-full text-left"
          >
            <span className="pagination-direction type-caption text-[var(--ink-muted)] inline-flex items-center gap-1.5 mb-2">
              <HugeiconsIcon
                icon={ArrowLeft01Icon}
                className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5"
              />
              <span>Previous Entry</span>
            </span>
            <span className="pagination-title type-title text-[var(--ink-primary)] group-hover:text-[var(--accent-text)] transition-colors line-clamp-2">
              {prev.title}
            </span>
          </a>
        </GlassSurfaceCard>
      ) : (
        <div />
      )}

      {next ? (
        <GlassSurfaceCard className="p-0 overflow-hidden">
          <a
            href={getJournalPublicUrl(next)}
            className="pagination-link group flex flex-col p-5 sm:p-6 no-underline text-inherit h-full text-left sm:text-right"
          >
            <span className="pagination-direction type-caption text-[var(--ink-muted)] inline-flex items-center sm:justify-end gap-1.5 mb-2">
              <span>Next Entry</span>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
              />
            </span>
            <span className="pagination-title type-title text-[var(--ink-primary)] group-hover:text-[var(--accent-text)] transition-colors line-clamp-2">
              {next.title}
            </span>
          </a>
        </GlassSurfaceCard>
      ) : (
        <div />
      )}
    </nav>
  );
};

export default JournalPaginationGlass;
