import React, { useState } from 'react';
import {
  Monitor,
  Smartphone,
  Eye,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import { GlassTabs } from '../../liquid-glass/glass-tabs';
import { getJournalPublicUrl } from '../../../utils/resourceSearch.ts';
import type { JournalDocument } from '../../../types/cms/journal.ts';

interface JournalPreviewProps {
  article: Partial<JournalDocument>;
}

export const JournalPreview: React.FC<JournalPreviewProps> = ({ article }) => {
  const [deviceMode, setDeviceMode] = useState<'desktop' | 'mobile'>('desktop');
  const [viewMode, setViewMode] = useState<'detail' | 'card'>('detail');

  const title = article.title || 'Untitled Journal Article';
  const publicPath = getJournalPublicUrl({
    id: article.id,
    legacyId: article.legacyId,
    slug: article.slug || '01',
    order: article.order,
  });
  const slug = publicPath.replace(/^\/journal\//, '');
  const excerpt =
    article.excerpt ||
    'A thoughtful exploration of personal finance, systems, and practical execution...';
  const author = article.author || 'Aakash Das';
  const publishedAt = article.publishedAt || 'November 2024';
  const readTime = article.readTime || '4 min read';
  const wordCount = article.wordCount || 0;
  const status = article.status || (article.published ? 'published' : 'draft');
  const statusLabel = status === 'published' ? 'Published' : status === 'archived' ? 'Archived' : 'Draft';
  const blocks = article.contentBlocks || [];
  const content = article.content;

  return (
    <div className="space-y-4">
      {/* Preview Bar & Switchers */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3.5 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
        <div className="flex items-center gap-2 flex-wrap">
          <Eye className="w-4 h-4 text-[var(--accent-text)]" />
          <span className="text-xs font-semibold text-[var(--ink-primary)]">
            Live Preview
          </span>
          <span
            className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${
              status === 'published'
                ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]'
                : status === 'archived'
                ? 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-muted)]'
                : 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
            }`}
          >
            {statusLabel}
          </span>
          <span className="text-xs text-[var(--ink-muted)] tabular-nums">
            {wordCount} words · {readTime}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <GlassTabs
            size="sm"
            aria-label="Journal view mode"
            value={viewMode}
            onValueChange={setViewMode}
            options={[
              { value: 'detail', label: 'Article Detail View' },
              { value: 'card', label: 'Journal List View' },
            ]}
          />

          <GlassTabs
            size="sm"
            aria-label="Preview viewport"
            value={deviceMode}
            onValueChange={setDeviceMode}
            options={[
              { value: 'desktop', icon: <Monitor />, label: '', 'aria-label': 'Desktop preview' },
              { value: 'mobile', icon: <Smartphone />, label: '', 'aria-label': 'Mobile preview' },
            ]}
          />
        </div>
      </div>

      {/* Main Preview Container */}
      <div
        className={`mx-auto transition-all ${
          deviceMode === 'mobile'
            ? 'w-full max-w-[390px] border-4 border-[var(--border-strong)] rounded-[28px] overflow-hidden shadow-[var(--shadow-elevated)] my-4 bg-[var(--bg-canvas)]'
            : 'w-full rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] shadow-[var(--shadow-subtle)]'
        }`}
      >
        <div className="px-4 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between text-[11px] font-medium text-[var(--ink-muted)]">
          <span className="truncate font-mono">
            https://aakashdas.live/journal/{viewMode === 'detail' ? slug : ''}
          </span>
          <span className="shrink-0">{deviceMode === 'mobile' ? '390px' : 'Desktop'}</span>
        </div>

        {viewMode === 'card' ? (
          <div className="p-6 sm:p-8 max-w-2xl mx-auto">
            <div className="border-t border-b border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
              <article className="py-7">
                <h2 className="type-h2 text-[var(--ink-primary)] m-0 mb-2.5 leading-snug">
                  {title}
                </h2>
                <p className="text-sm sm:text-[15px] font-normal text-[var(--ink-muted)] leading-relaxed m-0 mb-4 max-w-2xl">
                  {excerpt}
                </p>
                <div className="flex items-center text-[13.5px] font-medium text-[var(--accent-text)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span>Read entry</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </article>
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-10 max-w-3xl mx-auto space-y-6">
            <nav className="mb-2">
              <span className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--ink-muted)]">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Journal</span>
              </span>
            </nav>

            <header className="space-y-3">
              <h1 className="type-h1 text-[var(--ink-primary)] m-0 text-balance leading-tight">
                {title}
              </h1>

              {article.subtitle && (
                <p className="text-base sm:text-lg text-[var(--ink-muted)] font-normal leading-relaxed m-0">
                  {article.subtitle}
                </p>
              )}
            </header>

            {article.coverImage && (
              <div className="rounded-[12px] overflow-hidden border border-[var(--border-hairline)] my-6">
                <img
                  src={article.coverImage}
                  alt={article.thumbnailAlt || title}
                  className="w-full h-auto max-h-96 object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLElement).style.display = 'none';
                  }}
                />
                {article.coverImageCaption && (
                  <p className="text-xs text-[var(--ink-muted)] text-center py-2 px-3 bg-[var(--bg-surface)] m-0">
                    {article.coverImageCaption}
                  </p>
                )}
              </div>
            )}

            <div className="h-px bg-[var(--border-hairline)] w-full my-6" role="separator" />

            <div className="space-y-6">
              {article.contentHtml ? (
                <div
                  className="journal-document-content editorial-prose"
                  dangerouslySetInnerHTML={{ __html: article.contentHtml }}
                />
              ) : blocks.length > 0 ? (
                blocks.map((block, bIdx) => {
                  switch (block.type) {
                    case 'heading2':
                      return (
                        <h2
                          key={block.id || bIdx}
                          className="text-lg sm:text-xl font-semibold tracking-tight text-[var(--ink-primary)] m-0 pt-3"
                        >
                          {block.text}
                        </h2>
                      );
                    case 'heading3':
                      return (
                        <h3
                          key={block.id || bIdx}
                          className="text-base sm:text-lg font-semibold tracking-tight text-[var(--ink-primary)] m-0 pt-2"
                        >
                          {block.text}
                        </h3>
                      );
                    case 'heading4':
                      return (
                        <h4
                          key={block.id || bIdx}
                          className="text-sm sm:text-base font-semibold tracking-tight text-[var(--ink-primary)] m-0 pt-1"
                        >
                          {block.text}
                        </h4>
                      );
                    case 'blockquote':
                      return (
                        <blockquote
                          key={block.id || bIdx}
                          className="border-l-2 border-[var(--border-strong)] pl-4 py-1 my-5 text-[var(--ink-secondary)] font-normal text-[15px]"
                        >
                          "{block.text}"
                        </blockquote>
                      );
                    case 'callout':
                      return (
                        <div
                          key={block.id || bIdx}
                          className="p-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1 my-4"
                        >
                          {block.title && (
                            <span className="text-xs font-semibold text-[var(--accent-text)] block">
                              {block.title}
                            </span>
                          )}
                          <p className="text-xs sm:text-sm text-[var(--ink-secondary)] m-0 leading-relaxed">
                            {block.text}
                          </p>
                        </div>
                      );
                    case 'bulletList':
                      return (
                        <ul
                          key={block.id || bIdx}
                          className="list-disc list-inside space-y-1 text-sm sm:text-[15.5px] text-[var(--ink-secondary)] my-3"
                        >
                          {(block.items || []).map((it, itIdx) => (
                            <li key={itIdx}>{it}</li>
                          ))}
                        </ul>
                      );
                    case 'numberedList':
                      return (
                        <ol
                          key={block.id || bIdx}
                          className="list-decimal list-inside space-y-1 text-sm sm:text-[15.5px] text-[var(--ink-secondary)] my-3"
                        >
                          {(block.items || []).map((it, itIdx) => (
                            <li key={itIdx}>{it}</li>
                          ))}
                        </ol>
                      );
                    case 'image':
                      return (
                        <figure key={block.id || bIdx} className="my-6">
                          <img
                            src={block.url}
                            alt={block.alt || 'Illustration'}
                            className="w-full rounded-[12px] border border-[var(--border-hairline)]"
                          />
                          {block.caption && (
                            <figcaption className="text-xs text-[var(--ink-muted)] text-center mt-2">
                              {block.caption}
                            </figcaption>
                          )}
                        </figure>
                      );
                    case 'table':
                      return block.tableData ? (
                        <div
                          key={block.id || bIdx}
                          className="overflow-x-auto rounded-[10px] border border-[var(--border-hairline)] my-4"
                        >
                          <table className="w-full text-xs text-left">
                            <thead className="bg-[var(--bg-surface)] border-b border-[var(--border-hairline)]">
                              <tr>
                                {block.tableData.headers.map((h, hIdx) => (
                                  <th key={hIdx} className="p-2.5 font-semibold text-[var(--ink-secondary)]">
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-hairline)]">
                              {block.tableData.rows.map((row, rIdx) => (
                                <tr key={rIdx} className="hover:bg-[var(--bg-surface)]">
                                  {row.map((cell, cIdx) => (
                                    <td key={cIdx} className="p-2.5 text-[var(--ink-muted)]">
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : null;
                    case 'divider':
                      return <div key={block.id || bIdx} className="h-px bg-[var(--border-hairline)] w-full my-6" />;
                    case 'link':
                      return (
                        <div key={block.id || bIdx} className="my-2">
                          <a
                            href={block.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs sm:text-sm inline-link font-medium"
                          >
                            {block.text || block.url} →
                          </a>
                        </div>
                      );
                    case 'paragraph':
                    default:
                      return (
                        <p
                          key={block.id || bIdx}
                          className="text-sm sm:text-[15.5px] text-[var(--ink-secondary)] leading-relaxed m-0"
                        >
                          {block.text}
                        </p>
                      );
                  }
                })
              ) : content ? (
                <>
                  {content.lead && (
                    <p className="text-base sm:text-lg text-[var(--ink-primary)] leading-relaxed font-normal m-0 mb-6">
                      {content.lead}
                    </p>
                  )}
                  {(content.sections || []).map((sec, sIdx) => (
                    <section key={sIdx} className="space-y-3.5 my-6 sm:my-8">
                      {sec.heading && (
                        <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-[var(--ink-primary)] m-0 pt-2">
                          {sec.heading}
                        </h2>
                      )}
                      {(sec.paragraphs || []).map((para, pIdx) => (
                        <p
                          key={pIdx}
                          className="text-sm sm:text-[15.5px] text-[var(--ink-secondary)] leading-relaxed m-0"
                        >
                          {para}
                        </p>
                      ))}
                      {sec.quote && (
                        <blockquote className="border-l-2 border-[var(--border-strong)] pl-4 py-1 my-5 text-[var(--ink-secondary)] font-normal text-[15px]">
                          "{sec.quote}"
                        </blockquote>
                      )}
                    </section>
                  ))}
                </>
              ) : (
                <p className="text-sm text-[var(--ink-muted)] italic">
                  No content written yet.
                </p>
              )}
            </div>

            <div className="h-px bg-[var(--border-hairline)] w-full my-8" role="separator" />

            <div className="p-4 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between text-xs text-[var(--ink-muted)]">
              <span>Author: {author}</span>
              <span>Published: {publishedAt}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
