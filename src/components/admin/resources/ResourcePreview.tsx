import React, { useState } from 'react';
import {
  Monitor,
  Smartphone,
  Eye,
  Download,
  FileText,
  Share2,
  ArrowRight,
  ExternalLink,
  Layers,
} from 'lucide-react';
import { GlassTabs } from '../../liquid-glass/glass-tabs';
import { getResourcePublicUrl } from '../../../utils/resourceSearch.ts';
import type { ResourceDocument } from '../../../types/cms/resource.ts';

interface ResourcePreviewProps {
  resource: Partial<ResourceDocument>;
}

export const ResourcePreview: React.FC<ResourcePreviewProps> = ({ resource }) => {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [viewMode, setViewMode] = useState<'detail' | 'card'>('detail');

  const num = resource.resourceNumber || '001';
  const title = resource.title || 'Untitled Resource';
  const category = resource.category || 'Personal Finance';
  const desc = resource.description || 'No description provided.';
  const fullDesc = resource.fullDescription || '';
  const coverImage = resource.coverImage && !resource.coverImage.startsWith('blob:') ? resource.coverImage : '';
  const thumbnailAlt = resource.thumbnailAlt || title;
  const author = resource.author || 'Aakash Das';
  const publishedAt = resource.publishedAt || new Date().toISOString().split('T')[0];
  const attachments = (resource.attachments || []).filter((a) => a.visible !== false);
  const externalLinks = resource.externalLinks || [];
  const youtubeEmbed = resource.youtubeEmbed;

  return (
    <div className="space-y-4">
      {/* Viewport & View Mode Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
        <div className="flex items-center gap-3 flex-wrap">
          <GlassTabs
            size="sm"
            aria-label="Resource view mode"
            value={viewMode}
            onValueChange={setViewMode}
            options={[
              { value: 'detail', icon: <FileText />, label: 'Detail Page View' },
              { value: 'card', icon: <Layers />, label: 'Library Card View' },
            ]}
          />

          <GlassTabs
            size="sm"
            aria-label="Preview viewport"
            value={device}
            onValueChange={setDevice}
            options={[
              { value: 'desktop', icon: <Monitor />, label: 'Desktop' },
              { value: 'mobile', icon: <Smartphone />, label: 'Mobile (390px)' },
            ]}
          />
        </div>

        <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
          <span className="w-2 h-2 rounded-full bg-[var(--status-success)]"></span>
          <span>Live Preview · {device === 'desktop' ? 'Fluid Width' : '390px Viewport'}</span>
        </div>
      </div>

      {/* Frame Container */}
      <div className="flex justify-center bg-[var(--bg-surface)] rounded-[14px] p-4 md:p-6 border border-[var(--border-hairline)] overflow-x-auto">
        <div
          className={`transition-all duration-200 bg-[var(--bg-canvas)] text-[var(--ink-primary)] rounded-[12px] shadow-[var(--shadow-elevated)] border border-[var(--border-hairline)] overflow-hidden ${
            device === 'desktop' ? 'w-full max-w-4xl' : 'w-[390px] min-w-[390px]'
          }`}
        >
          {/* Mock Browser URL Bar */}
          <div className="px-4 py-2.5 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--border-strong)]"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--border-strong)]"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--border-strong)]"></span>
            </div>
            <div className="text-[11px] font-mono text-[var(--ink-muted)] bg-[var(--bg-elevated)] px-4 py-0.5 rounded-md border border-[var(--border-hairline)]">
              {viewMode === 'detail'
                ? `aakashdas.live${getResourcePublicUrl({ resourceNumber: num, id: resource.id })}`
                : `aakashdas.live/resources`}
            </div>
            <div className="w-10"></div>
          </div>

          {/* Render Content */}
          <div className="p-6 md:p-10">
            {viewMode === 'card' ? (
              <div className="max-w-md mx-auto">
                <div className="surface-card p-6 flex flex-col space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="badge-pill">
                      NO. {num}
                    </span>
                    <span className="text-xs text-[var(--ink-muted)]">
                      {category}
                    </span>
                  </div>

                  <h3 className="text-lg font-semibold tracking-tight text-[var(--ink-primary)] m-0">
                    {title}
                  </h3>

                  <p className="text-sm text-[var(--ink-muted)] leading-relaxed m-0 flex-1">
                    {desc}
                  </p>

                  <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs font-medium">
                    <span className="inline-flex items-center gap-1 text-[var(--accent-text)]">
                      <span>{resource.cardActionLabel || 'Open'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                    {attachments.length > 0 && (
                      <span className="text-[var(--ink-muted)] tabular-nums text-[11px]">
                        {attachments.length} {attachments.length === 1 ? 'file' : 'files'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <article className="space-y-8">
                <header className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="badge-pill">
                      NO. {num}
                    </span>
                    <span className="text-xs text-[var(--ink-muted)]">
                      {category}
                    </span>
                  </div>

                  <h1 className="type-h1 text-[var(--ink-primary)]">
                    {title}
                  </h1>

                  <div className="text-xs text-[var(--ink-muted)]">
                    Published {publishedAt} by {author}
                  </div>

                  <div className="flex items-center gap-2 pt-2 flex-wrap">
                    <button
                      type="button"
                      className="btn-utility rounded-full inline-flex items-center gap-1.5 h-9 px-3.5 text-[13px]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Save as PDF</span>
                    </button>
                    <button
                      type="button"
                      className="btn-utility rounded-full inline-flex items-center gap-1.5 h-9 px-3.5 text-[13px]"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Save as DOCX</span>
                    </button>
                    <button
                      type="button"
                      className="btn-utility rounded-full inline-flex items-center gap-1.5 h-9 px-3.5 text-[13px]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View as PDF</span>
                    </button>
                    <button
                      type="button"
                      className="btn-utility rounded-full inline-flex items-center gap-1.5 h-9 px-3.5 text-[13px]"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Share</span>
                    </button>
                  </div>
                </header>

                <div className="h-px bg-[var(--border-hairline)] w-full" />

                {coverImage && (
                  <figure className="rounded-[12px] overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                    <img
                      src={coverImage}
                      alt={thumbnailAlt}
                      className="w-full max-h-72 object-cover block"
                    />
                  </figure>
                )}

                {fullDesc && (
                  <p className="text-sm sm:text-base text-[var(--ink-secondary)] leading-relaxed m-0">
                    {fullDesc}
                  </p>
                )}

                {attachments.length > 0 && (
                  <section className="space-y-4">
                    <h2 className="text-xl font-semibold tracking-tight text-[var(--ink-primary)] m-0">
                      {resource.detailActionLabel || 'Download Resources'}
                    </h2>
                    <div className="space-y-3">
                      {attachments.map((att) => (
                        <div
                          key={att.id}
                          className="surface-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <h3 className="text-sm font-semibold tracking-tight text-[var(--ink-primary)] m-0">
                              {att.name}
                            </h3>
                            {att.description && (
                              <p className="text-xs text-[var(--ink-muted)] m-0">
                                {att.description}
                              </p>
                            )}
                            <div className="flex items-center gap-2 pt-0.5">
                              <span className="badge-pill text-[11px]">
                                {att.fileExtension.toUpperCase()}
                              </span>
                              <span className="text-xs tabular-nums text-[var(--ink-muted)]">
                                {att.fileSize}
                              </span>
                            </div>
                          </div>
                          <div className="btn-primary inline-flex items-center justify-center gap-1.5 h-9 px-5 text-[13px] shrink-0 cursor-default">
                            <span>Download</span>
                            <Download className="w-3.5 h-3.5" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {externalLinks.length > 0 && (
                  <section className="space-y-3">
                    <h3 className="text-base font-semibold tracking-tight text-[var(--ink-primary)] m-0">
                      External Links
                    </h3>
                    <div className="space-y-2">
                      {externalLinks.map((lnk) => (
                        <div
                          key={lnk.id}
                          className="surface-card p-4 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-sm font-semibold text-[var(--ink-primary)]">{lnk.label}</div>
                            {lnk.description && (
                              <div className="text-xs text-[var(--ink-muted)] mt-0.5">{lnk.description}</div>
                            )}
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)]">
                            <span>Open Link</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {(resource.blocknoteHtml || resource.contentHtml) && (
                  <section className="space-y-6 pt-2">
                    <div
                      className="resource-document-content editorial-prose max-w-none leading-relaxed space-y-4 my-4"
                      dangerouslySetInnerHTML={{
                        __html: (resource.blocknoteHtml || resource.contentHtml)!,
                      }}
                    />
                  </section>
                )}

                {youtubeEmbed && youtubeEmbed.videoId && (
                  <div className="space-y-2 pt-2">
                    <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                      Video Walkthrough
                    </h3>
                    <div className="aspect-video w-full rounded-[12px] overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-center">
                      <div className="text-center p-4">
                        <img
                          src={`https://img.youtube.com/vi/${youtubeEmbed.videoId}/hqdefault.jpg`}
                          alt={youtubeEmbed.title}
                          className="max-h-48 mx-auto rounded-[8px] mb-2"
                        />
                        <p className="text-xs font-semibold text-[var(--ink-primary)]">{youtubeEmbed.title}</p>
                        {youtubeEmbed.caption && (
                          <p className="text-xs text-[var(--ink-muted)] mt-0.5">{youtubeEmbed.caption}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </article>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
