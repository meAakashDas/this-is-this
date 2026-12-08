import React, { useEffect, useMemo, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Search01Icon } from '@hugeicons/core-free-icons';
import { GlassInput } from '@/components/liquid-glass/glass-input';
import { getJournalPublicUrl } from '@/utils/resourceSearch';
import { FLAT_INPUT_OPTICS } from './glassOptics';
import { GlassSurfaceCard } from './GlassSurfaceCard';
import { GlassLinkButton } from './GlassLinkButton';

export interface JournalArticleItem {
  id?: string;
  legacyId?: string;
  order?: number;
  slug: string;
  title: string;
  excerpt: string;
}

interface JournalListGlassProps {
  articles: JournalArticleItem[];
}

export const JournalListGlass: React.FC<JournalListGlassProps> = ({ articles }) => {
  const [items, setItems] = useState<JournalArticleItem[]>(articles);
  const [query, setQuery] = useState('');

  useEffect(() => {
    setItems(articles);
  }, [articles]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<JournalArticleItem[]>).detail;
      if (Array.isArray(detail)) {
        setItems(detail);
      }
    };
    window.addEventListener('risepaisa:journals-updated', handler);
    return () => window.removeEventListener('risepaisa:journals-updated', handler);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q)
    );
  }, [items, query]);

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <div className="max-w-md w-full mx-auto">
        <GlassInput
          id="journal-filter-input"
          type="text"
          size="lg"
          material="tinted"
          optics={FLAT_INPUT_OPTICS}
          start={<HugeiconsIcon icon={Search01Icon} />}
          clearable
          clearLabel="Clear article filter"
          value={query}
          onValueChange={setQuery}
          placeholder="Filter articles..."
          aria-label="Filter journal articles"
          className="w-full rounded-full border border-[#e5e5e3] dark:border-[#38383a] bg-white dark:bg-[#1c1c1e] text-[#171717] dark:text-[#f5f5f7] shadow-[0_1px_2px_rgba(0,0,0,0.03)] focus-within:border-[#0066CC] focus-within:outline-2 focus-within:outline-[#0066CC]/25"
        />
      </div>

      {filtered.length > 0 ? (
        <div className="journal-list flex flex-col gap-5" role="feed">
          {filtered.map((article, idx) => {
            const href = getJournalPublicUrl({
              id: article.id,
              legacyId: article.legacyId,
              slug: article.slug,
              order: article.order ?? idx + 1,
            });
            return (
            <article
              key={article.slug || article.id || idx}
              data-journal-slug={article.slug}
              data-journal-id={article.id || article.legacyId}
              className="journal-entry-item"
            >
              <GlassSurfaceCard className="p-6 sm:p-7 group flex flex-col gap-4 text-left">
                <a
                  href={href}
                  className="entry-link block no-underline text-[var(--ink-primary)] visited:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] rounded-[8px]"
                  aria-label={`Read entry: ${article.title}`}
                >
                  <h2 className="entry-title type-h2 text-[var(--ink-primary)] group-hover:text-[var(--accent-text)] transition-colors m-0 mb-2.5 leading-snug">
                    {article.title}
                  </h2>

                  <p className="entry-excerpt type-body-md font-normal text-[var(--ink-muted)] leading-relaxed m-0 max-w-2xl">
                    {article.excerpt}
                  </p>
                </a>

                <div className="entry-action flex items-center">
                  <GlassLinkButton
                    href={href}
                    label="Read entry"
                    size="sm"
                    variant="secondary"
                    icon="arrow-right"
                    iconPosition="end"
                  />
                </div>
              </GlassSurfaceCard>
            </article>
            );
          })}
        </div>
      ) : (
        <GlassSurfaceCard className="p-10 text-center text-[var(--ink-muted)] type-body-md">
          <p className="m-0">No matching journal articles found.</p>
        </GlassSurfaceCard>
      )}
    </div>
  );
};

export default JournalListGlass;
