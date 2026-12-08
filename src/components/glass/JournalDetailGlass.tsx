import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { GlassLinkButton } from './GlassLinkButton';
import { JournalShareGlass } from './JournalShareGlass';
import { JournalPaginationGlass } from './JournalPaginationGlass';

export interface DynamicJournalDetailData {
  id?: string;
  legacyId?: string;
  slug: string;
  title: string;
  bodyHtml: string;
  prev?: { id?: string; legacyId?: string; order?: number; slug: string; title: string };
  next?: { id?: string; legacyId?: string; order?: number; slug: string; title: string };
}

export const JournalDetailGlass: React.FC<{ data: DynamicJournalDetailData }> = ({ data }) => {
  return (
    <article
      className="page-container journal-article-page max-w-[780px] mx-auto px-5 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-14 sm:pb-24 flex flex-col gap-10"
      data-journal-slug={data.slug}
      data-journal-id={data.legacyId || data.id}
    >
      <nav
        className="article-nav-crumb flex items-center justify-between gap-3 flex-wrap"
        aria-label="Journal Navigation"
      >
        <GlassLinkButton
          href="/journal"
          label="Back to Journal"
          size="md"
          variant="secondary"
          icon="arrow-left"
          iconPosition="start"
          linkClassName="journal-back-link"
        />
        <JournalShareGlass title={data.title} />
      </nav>

      <div className="flex flex-col">
        <header className="article-header mb-8 sm:mb-10">
          <h1 className="article-title type-h1 text-[var(--ink-primary)] m-0 text-balance leading-tight">
            {data.title}
          </h1>
        </header>

        <div className="article-content space-y-6">
          <div
            className="journal-document-content editorial-prose"
            dangerouslySetInnerHTML={{ __html: data.bodyHtml }}
          />
        </div>
      </div>

      {(data.prev || data.next) && (
        <JournalPaginationGlass prev={data.prev} next={data.next} />
      )}
    </article>
  );
};

let journalRoot: Root | null = null;
let journalHost: HTMLElement | null = null;

export function mountDynamicJournalDetail(
  container: HTMLElement,
  data: DynamicJournalDetailData
): void {
  if (journalRoot && journalHost !== container) {
    journalRoot.unmount();
    journalRoot = null;
  }
  if (!journalRoot) {
    container.innerHTML = '';
    const mountTarget = document.createElement('div');
    container.appendChild(mountTarget);
    journalHost = container;
    journalRoot = createRoot(mountTarget);
  }
  journalRoot.render(<JournalDetailGlass data={data} />);
}

export default JournalDetailGlass;
