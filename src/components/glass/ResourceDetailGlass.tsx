import React, { useEffect, useRef, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft01Icon, ArrowRight01Icon, ArrowUpRight01Icon } from '@hugeicons/core-free-icons';
import { getResourcePublicUrl } from '@/utils/resourceSearch';
import { GlassSurfaceCard } from './GlassSurfaceCard';
import { GlassLinkButton } from './GlassLinkButton';
import { ResourceActionsGlass } from './ResourceActionsGlass';
import { PdfPreviewActionsGlass } from './PdfPreviewActionsGlass';
import { ResourceChecklistGlass } from './ResourceChecklistGlass';
import { ResourceStudyNotesGlass } from './ResourceStudyNotesGlass';

export interface ResourceAttachmentItem {
  id?: string;
  name: string;
  fileName?: string;
  format?: string;
  fileExtension?: string;
  description?: string;
  url: string;
}

export interface ResourceExternalLinkItem {
  label: string;
  url: string;
  description?: string;
}

export interface ResourceAdjacentItem {
  id?: string;
  resourceNumber: string;
  title: string;
}

export interface ResourceLegacyYoutubeItem {
  videoId: string;
  embedUrl?: string;
  title?: string;
  caption?: string;
}

export interface ResourceDetailData {
  id?: string;
  resourceNumber: string;
  title: string;
  shortDescription?: string;
  fullDescription?: string;
  publishedAt?: string;
  permanentUrl: string;
  coverImage?: string;
  thumbnailAlt?: string;
  detailActionLabel?: string;
  attachments: ResourceAttachmentItem[];
  externalLinks: ResourceExternalLinkItem[];
  effectivePdfUrl?: string;
  effectiveDocxUrl?: string;
  pdfDownloadFilename: string;
  docxDownloadFilename: string;
  generatedPdfSize?: string;
  generatedDocxSize?: string;
  checklistItems?: string[];
  writtenContentHtml?: string;
  legacyBottomYoutube?: ResourceLegacyYoutubeItem | null;
  adjacent?: {
    prev?: ResourceAdjacentItem;
    next?: ResourceAdjacentItem;
  };
  snapshotAt?: string;
}

interface ResourceDetailGlassProps {
  initialData: ResourceDetailData;
}

function getFileExtension(format?: string, url?: string): string {
  const lowerFormat = (format || '').toLowerCase();
  const lowerUrl = (url || '').toLowerCase();
  if (lowerFormat.includes('pdf') || lowerUrl.endsWith('.pdf')) return 'PDF';
  if (lowerFormat.includes('csv') || lowerUrl.endsWith('.csv')) return 'CSV';
  if (
    lowerFormat.includes('xlsx') ||
    lowerFormat.includes('excel') ||
    lowerFormat.includes('spreadsheet') ||
    lowerUrl.endsWith('.xlsx')
  ) {
    return 'XLSX';
  }
  if (
    lowerFormat.includes('docx') ||
    lowerFormat.includes('word') ||
    lowerUrl.endsWith('.docx')
  ) {
    return 'DOCX';
  }
  if (lowerFormat.includes('notion')) return 'NOTION';
  return 'FILE';
}

function createPdfBlobUrl(dataUri: string): string | null {
  try {
    const parts = dataUri.split(',');
    if (parts.length < 2) return null;
    const byteStr = atob(parts[1]);
    const len = byteStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = byteStr.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: 'application/pdf' });
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export const ResourceDetailGlass: React.FC<ResourceDetailGlassProps> = ({
  initialData,
}) => {
  const [data, setData] = useState<ResourceDetailData>(initialData);
  const [hydrated, setHydrated] = useState(false);
  const [viewerPdfUrl, setViewerPdfUrl] = useState<string>(initialData.effectivePdfUrl || '');
  const [legacyVideoLoaded, setLegacyVideoLoaded] = useState(false);
  const writtenContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    setData(initialData);
    setLegacyVideoLoaded(false);
  }, [initialData]);

  // Listen for Firestore live updates without replacing React LiquidGlass DOM
  useEffect(() => {
    const handleLiveUpdate = (event: Event) => {
      const nextData = (event as CustomEvent<Partial<ResourceDetailData>>).detail;
      if (!nextData || typeof nextData !== 'object') return;
      setData((prev) => ({
        ...prev,
        ...nextData,
        adjacent: nextData.adjacent !== undefined ? nextData.adjacent : prev.adjacent,
      }));
      setLegacyVideoLoaded(false);
    };

    window.addEventListener('risepaisa:resource-detail-updated', handleLiveUpdate);
    return () => {
      window.removeEventListener('risepaisa:resource-detail-updated', handleLiveUpdate);
    };
  }, []);

  // Safely render data-URI PDFs via Blob URL in inline <object>/<iframe> viewers
  useEffect(() => {
    const src = data.effectivePdfUrl || '';
    if (!src) {
      setViewerPdfUrl('');
      return;
    }
    if (src.startsWith('data:application/pdf')) {
      const blobUrl = createPdfBlobUrl(src);
      if (blobUrl) {
        setViewerPdfUrl(blobUrl);
        return () => {
          URL.revokeObjectURL(blobUrl);
        };
      }
    }
    setViewerPdfUrl(src);
  }, [data.effectivePdfUrl]);

  // Support click-to-load YouTube facades inside SSR and dynamically rendered HTML content
  useEffect(() => {
    const rootEl = writtenContainerRef.current;
    if (!rootEl) return;

    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const facade = target?.closest<HTMLElement>('[data-youtube-facade]');
      if (!facade || !rootEl.contains(facade)) return;

      const embedUrl = facade.getAttribute('data-embed-url');
      if (!embedUrl) return;
      const title = facade.getAttribute('data-video-title') || 'YouTube Video Player';
      const wrapper = facade.closest<HTMLElement>('.video-player-box') || facade.parentElement;
      if (!wrapper) return;

      const autoplayUrl = embedUrl.includes('?') ? `${embedUrl}&autoplay=1` : `${embedUrl}?autoplay=1`;
      const iframe = document.createElement('iframe');
      iframe.src = autoplayUrl;
      iframe.title = title;
      iframe.allow =
        'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.className = 'w-full h-full border-0 block';
      iframe.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;display:block;';
      wrapper.replaceChildren(iframe);
    };

    rootEl.addEventListener('click', handleClick);
    return () => rootEl.removeEventListener('click', handleClick);
  }, [data.writtenContentHtml]);

  const checklistItems = data.checklistItems || [];
  const attachments = data.attachments || [];
  const externalLinks = data.externalLinks || [];
  const hasWrittenContent = Boolean(data.writtenContentHtml && data.writtenContentHtml.trim().length > 0);
  const legacyYt = data.legacyBottomYoutube;
  const adjacentPrev = data.adjacent?.prev;
  const adjacentNext = data.adjacent?.next;

  return (
    <article
      className="resource-article flex flex-col gap-10"
      data-resource-id={data.resourceNumber}
      data-hydrated={hydrated ? 'true' : undefined}
      data-snapshot-at={data.snapshotAt}
    >
      {/* Breadcrumb Navigation */}
      <nav
        className="resource-nav-crumb flex items-center gap-2 text-[14px] text-[var(--ink-muted)]"
        aria-label="Breadcrumb"
      >
        <a
          href="/resources"
          className="crumb-link inline-flex items-center gap-1.5 text-[14px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors no-underline py-1"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} className="w-3.5 h-3.5" />
          <span>All Resources</span>
        </a>
        <span className="crumb-sep text-[var(--ink-faint)] px-1" aria-hidden="true">
          /
        </span>
        <span className="crumb-current text-[13.5px] text-[var(--ink-muted)] tabular-nums">
          Resource #{data.resourceNumber}
        </span>
      </nav>

      {/* Clean Open-Canvas Header */}
      <header className="resource-detail-header flex flex-col gap-4 overflow-visible">
        <div className="resource-num-row flex items-center justify-between gap-2">
          <span className="resource-num-badge badge-pill">
            NO. {data.resourceNumber}
          </span>
        </div>

        <h1 className="resource-detail-title resource-title type-h1 text-[var(--ink-primary)] m-0 text-balance">
          {data.title}
        </h1>

        {data.shortDescription && (
          <p className="resource-short-description type-body-lg text-[var(--ink-muted)] leading-relaxed m-0 max-w-2xl">
            {data.shortDescription}
          </p>
        )}

        {data.publishedAt && (
          <div className="resource-date-row">
            <time
              dateTime={data.publishedAt}
              className="resource-date type-caption text-[var(--ink-muted)]"
            >
              Published {data.publishedAt}
            </time>
          </div>
        )}

        {/* Utility Action Toolbar (LiquidGlass Group + Share Dropdown & Dialog) */}
        <ResourceActionsGlass
          title={data.title}
          permanentUrl={data.permanentUrl}
          effectivePdfUrl={data.effectivePdfUrl}
          effectiveDocxUrl={data.effectiveDocxUrl}
          pdfDownloadFilename={data.pdfDownloadFilename}
          docxDownloadFilename={data.docxDownloadFilename}
        />
      </header>

      {data.coverImage && (
        <figure className="resource-cover-figure rounded-[14px] overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)] m-0">
          <img
            src={data.coverImage}
            alt={data.thumbnailAlt || data.title}
            className="resource-cover-img w-full max-h-80 object-cover block"
            loading="lazy"
          />
        </figure>
      )}

      {data.fullDescription && (
        <GlassSurfaceCard className="resource-full-description p-5 sm:p-6 type-body-md text-[var(--ink-secondary)] leading-relaxed text-left">
          <p className="m-0">{data.fullDescription}</p>
        </GlassSurfaceCard>
      )}

      {/* Downloadable Resources */}
      {attachments.length > 0 && (
        <section
          id="downloadable-resources"
          className="resource-section attachments-section flex flex-col gap-4"
          aria-labelledby="attachments-section-heading"
        >
          <div className="section-header text-center">
            <h2
              id="attachments-section-heading"
              className="section-heading type-h2 text-[var(--ink-primary)] m-0"
            >
              {data.detailActionLabel || 'Download Resources'}
            </h2>
          </div>

          <div className="attachments-list flex flex-col gap-3">
            {attachments.map((att, idx) => {
              const fileType = getFileExtension(att.fileExtension || att.format, att.url);
              const isExternal =
                att.url.startsWith('http://') || att.url.startsWith('https://');
              return (
                <GlassSurfaceCard
                  key={att.id || `${att.name}-${idx}`}
                  className="attachment-item-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left"
                >
                  <div className="attachment-info flex flex-col gap-1.5">
                    <h3 className="attachment-name type-title text-[16.5px] text-[var(--ink-primary)] m-0">
                      {att.name}
                    </h3>
                    {att.description && (
                      <p className="attachment-desc type-caption text-[var(--ink-muted)] m-0">
                        {att.description}
                      </p>
                    )}
                    <div className="attachment-meta pt-0.5">
                      <span className="file-type-badge badge-pill">{fileType}</span>
                    </div>
                  </div>
                  <GlassLinkButton
                    href={att.url}
                    download={isExternal ? undefined : att.fileName || att.name}
                    external={isExternal}
                    label="Download"
                    size="md"
                    variant="primary"
                    icon="download"
                    iconPosition="start"
                    linkClassName="attachment-download-link"
                    ariaLabel={`Download ${att.name}`}
                    className="shrink-0"
                  />
                </GlassSurfaceCard>
              );
            })}
          </div>
        </section>
      )}

      {/* External Links */}
      {externalLinks.length > 0 && (
        <section
          className="resource-section external-links-section flex flex-col gap-3"
          aria-label="External resource links"
        >
          <h2 className="section-heading type-h3 text-[var(--ink-primary)] m-0 text-center">
            External Links
          </h2>
          <div className="external-links-list flex flex-col gap-2.5">
            {externalLinks.map((lnk, idx) => (
              <GlassSurfaceCard key={`${lnk.url}-${idx}`} className="p-0 overflow-hidden text-left">
                <a
                  href={lnk.url}
                  target={lnk.url.startsWith('http') ? '_blank' : undefined}
                  rel={lnk.url.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="external-link-card p-4 sm:p-5 flex items-center justify-between gap-4 no-underline text-inherit group"
                >
                  <div className="space-y-0.5">
                    <div className="text-[15px] font-medium text-[var(--ink-primary)] group-hover:text-[var(--accent-text)] transition-colors">
                      {lnk.label}
                    </div>
                    {lnk.description && (
                      <div className="text-[13px] text-[var(--ink-muted)]">
                        {lnk.description}
                      </div>
                    )}
                  </div>
                  <HugeiconsIcon
                    icon={ArrowUpRight01Icon}
                    className="w-4 h-4 text-[var(--ink-muted)] group-hover:text-[var(--accent-text)] shrink-0 transition-colors"
                  />
                </a>
              </GlassSurfaceCard>
            ))}
          </div>
        </section>
      )}

      {/* Written Resource Content */}
      {(hasWrittenContent || legacyYt) && (
        <section
          className="resource-section written-content-section flex flex-col gap-6"
          aria-label="Resource written content"
        >
          <div className="main-educational-content flex flex-col gap-6" ref={writtenContainerRef}>
            {data.writtenContentHtml && (
              <div
                className="resource-document-content editorial-prose resource-content editorial-reading-container max-w-none space-y-4"
                dangerouslySetInnerHTML={{ __html: data.writtenContentHtml }}
              />
            )}

            {legacyYt && legacyYt.videoId && (
              <div className="video-section video-embed-container pt-4">
                <figure className="video-responsive-wrapper w-full my-6 m-0">
                  <div
                    className="video-player-box relative w-full aspect-video rounded-xl border border-border bg-black overflow-hidden shadow-xs"
                    style={{ position: 'relative', width: '100%', aspectRatio: '16/9' }}
                  >
                    {legacyVideoLoaded ? (
                      <iframe
                        src={`${legacyYt.embedUrl || `https://www.youtube-nocookie.com/embed/${legacyYt.videoId}?rel=0`}&autoplay=1`}
                        title={legacyYt.title || 'YouTube Video Player'}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        referrerPolicy="strict-origin-when-cross-origin"
                        className="w-full h-full border-0 block"
                        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                      />
                    ) : (
                      <button
                        type="button"
                        data-youtube-facade
                        data-youtube-id={legacyYt.videoId}
                        data-embed-url={
                          legacyYt.embedUrl ||
                          `https://www.youtube-nocookie.com/embed/${legacyYt.videoId}?rel=0`
                        }
                        onClick={() => setLegacyVideoLoaded(true)}
                        aria-label={`Play video: ${legacyYt.title || 'YouTube walkthrough'}`}
                        className="youtube-facade-btn relative w-full h-full border-0 p-0 bg-black cursor-pointer group block"
                      >
                        <img
                          src={`https://i.ytimg.com/vi/${legacyYt.videoId}/hqdefault.jpg`}
                          alt={legacyYt.title || 'YouTube video thumbnail'}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-colors"
                        >
                          <span className="inline-flex items-center justify-center w-16 h-11 rounded-xl bg-black/80 text-white shadow-lg group-hover:scale-105 transition-transform">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                              <polygon points="8 5 19 12 8 19 8 5" />
                            </svg>
                          </span>
                        </span>
                      </button>
                    )}
                  </div>
                  {legacyYt.caption && (
                    <figcaption className="type-caption text-[var(--ink-muted)] text-center mt-2">
                      {legacyYt.caption}
                    </figcaption>
                  )}
                </figure>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Generated Resource Documents */}
      {(data.effectivePdfUrl || data.effectiveDocxUrl) && (
        <section
          className="resource-section generated-documents-section flex flex-col gap-4 pt-2"
          aria-labelledby="generated-documents-heading"
        >
          <div className="section-header text-center">
            <h2
              id="generated-documents-heading"
              className="section-heading type-h2 text-[var(--ink-primary)] m-0"
            >
              Download Resource Document
            </h2>
          </div>

          <div className="generated-documents-list flex flex-col gap-3">
            {data.effectivePdfUrl && (
              <GlassSurfaceCard className="generated-doc-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left">
                <div className="flex flex-col gap-1.5">
                  <h3 className="type-title text-[16px] text-[var(--ink-primary)] m-0">
                    Download as PDF
                  </h3>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="file-type-badge badge-pill">PDF</span>
                    {data.generatedPdfSize && (
                      <span className="text-[13px] text-[var(--ink-muted)] tabular-nums">
                        {data.generatedPdfSize}
                      </span>
                    )}
                  </div>
                </div>
                <GlassLinkButton
                  href={data.effectivePdfUrl}
                  download={data.pdfDownloadFilename}
                  label="Download as PDF"
                  size="sm"
                  variant="secondary"
                  icon="download"
                  iconPosition="start"
                  linkClassName="generated-pdf-download-link"
                  ariaLabel={`Download ${data.title} as PDF`}
                  className="shrink-0"
                />
              </GlassSurfaceCard>
            )}

            {data.effectiveDocxUrl && (
              <GlassSurfaceCard className="generated-doc-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left">
                <div className="flex flex-col gap-1.5">
                  <h3 className="type-title text-[16px] text-[var(--ink-primary)] m-0">
                    Download as DOCX
                  </h3>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="file-type-badge badge-pill">DOCX</span>
                    {data.generatedDocxSize && (
                      <span className="text-[13px] text-[var(--ink-muted)] tabular-nums">
                        {data.generatedDocxSize}
                      </span>
                    )}
                  </div>
                </div>
                <GlassLinkButton
                  href={data.effectiveDocxUrl}
                  download={data.docxDownloadFilename}
                  label="Download as DOCX"
                  size="sm"
                  variant="secondary"
                  icon="file"
                  iconPosition="start"
                  linkClassName="generated-docx-download-link"
                  ariaLabel={`Download ${data.title} as DOCX`}
                  className="shrink-0"
                />
              </GlassSurfaceCard>
            )}
          </div>
        </section>
      )}

      {/* View as PDF Section */}
      {data.effectivePdfUrl && (
        <section
          id="view-as-pdf"
          className="scroll-mt-20"
          aria-labelledby="pdf-preview-heading"
        >
          <GlassSurfaceCard className="resource-section pdf-preview-section p-0 overflow-hidden text-left">
            <div className="preview-header flex items-center justify-between gap-3 p-4 sm:p-5 border-b border-[var(--border-hairline)] flex-wrap">
              <h2
                id="pdf-preview-heading"
                className="section-heading type-title text-[17px] text-[var(--ink-primary)] m-0"
              >
                View as PDF
              </h2>

              <PdfPreviewActionsGlass
                title={data.title}
                effectivePdfUrl={data.effectivePdfUrl}
                effectiveDocxUrl={data.effectiveDocxUrl}
                pdfDownloadFilename={data.pdfDownloadFilename}
                docxDownloadFilename={data.docxDownloadFilename}
              />
            </div>

            <div
              className="preview-viewer-container relative w-full h-[580px] sm:h-[640px] bg-[var(--bg-elevated)]"
              id="pdf-viewer-frame"
            >
              <object
                data={viewerPdfUrl}
                type="application/pdf"
                className="pdf-object w-full h-full border-0 block"
                aria-label={`PDF document preview of ${data.title}`}
              >
                <iframe
                  src={viewerPdfUrl}
                  title={`PDF Preview: ${data.title}`}
                  className="pdf-iframe w-full h-full border-0"
                  loading="lazy"
                />
                <p className="pdf-fallback-msg p-6 text-center text-[14px] text-[var(--ink-muted)] m-0">
                  Your browser does not support inline PDF viewing.{' '}
                  <a
                    href={data.effectivePdfUrl}
                    download={data.pdfDownloadFilename}
                    className="inline-link"
                  >
                    Click here to download the PDF directly
                  </a>
                  .
                </p>
              </object>
            </div>
          </GlassSurfaceCard>
        </section>
      )}

      {/* Interactive Roadmap Progress Checklist (LiquidGlass Checkbox) */}
      {checklistItems.length > 0 && (
        <ResourceChecklistGlass
          resourceKey={data.id || data.resourceNumber}
          items={checklistItems}
        />
      )}

      {/* Collapsible Study & Format Notes (LiquidGlass Accordion) */}
      <ResourceStudyNotesGlass title={data.title} />

      {/* Adjacent Resource Navigation */}
      {(adjacentPrev || adjacentNext) && (
        <nav
          className="resource-adjacent-nav pt-8 mt-4 border-t border-[var(--border-hairline)]"
          aria-label="Adjacent resources"
        >
          <div className="adjacent-links-row flex items-stretch justify-between gap-4 flex-col sm:flex-row">
            {adjacentPrev ? (
              <GlassSurfaceCard className="p-0 overflow-hidden flex-1 max-w-sm">
                <a
                  href={getResourcePublicUrl({
                    id: adjacentPrev.id,
                    resourceNumber: adjacentPrev.resourceNumber,
                  })}
                  className="adjacent-nav-link adjacent-prev group flex items-center gap-3 p-5 sm:p-6 h-full no-underline text-left"
                  aria-label={`Previous Resource: ${adjacentPrev.title}`}
                >
                  <HugeiconsIcon
                    icon={ArrowLeft01Icon}
                    className="nav-dir-arrow w-4 h-4 text-[var(--ink-muted)] group-hover:text-[var(--accent-text)] transition-colors shrink-0"
                  />
                  <div className="nav-text-group flex flex-col gap-1 min-w-0">
                    <span className="nav-label type-caption text-[var(--ink-muted)]">
                      Previous Resource
                    </span>
                    <span className="nav-resource-title type-title text-[16px] text-[var(--ink-primary)] group-hover:text-[var(--accent-text)] transition-colors truncate">
                      {adjacentPrev.title}
                    </span>
                  </div>
                </a>
              </GlassSurfaceCard>
            ) : (
              <div className="adjacent-empty flex-1" />
            )}

            {adjacentNext ? (
              <GlassSurfaceCard className="p-0 overflow-hidden flex-1 max-w-sm sm:ml-auto">
                <a
                  href={getResourcePublicUrl({
                    id: adjacentNext.id,
                    resourceNumber: adjacentNext.resourceNumber,
                  })}
                  className="adjacent-nav-link adjacent-next group flex items-center justify-between gap-3 p-5 sm:p-6 h-full text-right no-underline"
                  aria-label={`Next Resource: ${adjacentNext.title}`}
                >
                  <div className="nav-text-group flex flex-col gap-1 min-w-0 text-left sm:text-right">
                    <span className="nav-label type-caption text-[var(--ink-muted)]">
                      Next Resource
                    </span>
                    <span className="nav-resource-title type-title text-[16px] text-[var(--ink-primary)] group-hover:text-[var(--accent-text)] transition-colors truncate">
                      {adjacentNext.title}
                    </span>
                  </div>
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    className="nav-dir-arrow w-4 h-4 text-[var(--ink-muted)] group-hover:text-[var(--accent-text)] transition-colors shrink-0"
                  />
                </a>
              </GlassSurfaceCard>
            ) : (
              <div className="adjacent-empty flex-1" />
            )}
          </div>
        </nav>
      )}

      {/* Printable Footer Notice */}
      <div
        className="print-footer-notice hidden print:block mt-8 pt-4 border-t border-[var(--border-hairline)] text-xs text-[var(--ink-muted)]"
        aria-hidden="true"
      >
        <p className="m-0">Printed from AakashDas.live • Open Educational Resources Archive</p>
        <p className="m-0">
          Resource #{data.resourceNumber}: {data.title} ({data.permanentUrl})
        </p>
      </div>
    </article>
  );
};

let dynamicRoot: Root | null = null;
let dynamicHost: HTMLElement | null = null;

/**
 * Mounts the exact same LiquidGlass ResourceDetailGlass UI dynamically for resources
 * created in Firestore after the last static build.
 */
export function mountDynamicResourceDetail(
  container: HTMLElement,
  data: ResourceDetailData
): void {
  let mountTarget = container.querySelector<HTMLElement>('[data-dynamic-resource-mount]');
  if (!mountTarget || dynamicHost !== container) {
    if (dynamicRoot) {
      dynamicRoot.unmount();
      dynamicRoot = null;
    }
    container.innerHTML = '';
    const pageShell = document.createElement('div');
    pageShell.className =
      'page-container resource-detail-page max-w-[820px] mx-auto px-5 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-14 sm:pb-24';
    mountTarget = document.createElement('div');
    mountTarget.setAttribute('data-dynamic-resource-mount', 'true');
    pageShell.appendChild(mountTarget);
    container.appendChild(pageShell);
    dynamicHost = container;
    dynamicRoot = createRoot(mountTarget);
  }
  if (!dynamicRoot) {
    dynamicRoot = createRoot(mountTarget);
  }
  dynamicRoot.render(<ResourceDetailGlass initialData={data} />);
}

export default ResourceDetailGlass;
