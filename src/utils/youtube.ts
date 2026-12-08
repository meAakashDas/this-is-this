/**
 * Shared YouTube URL Parsing, Validation & Rendering Utilities
 *
 * Pure, dependency-free module usable across Browser, Astro SSR,
 * Playwright PDF HTML templates, jsPDF vector generator, and DOCX generator.
 */

export const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'youtu.be',
  'www.youtu.be',
]);

export type ParsedVideoBlock =
  | {
      kind: 'youtube';
      videoId: string;
      title?: string;
      caption?: string;
      originalUrl: string;
      watchUrl: string;
      embedUrl: string;
      thumbnailUrl: string;
    }
  | {
      kind: 'external';
      title?: string;
      caption?: string;
      originalUrl: string;
    };

export function escapeHtml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Normalizes a raw URL string, stripping stray trailing whitespace / `#`
 * and blocking non-HTTP(S) schemes such as javascript:, data:, or blob:.
 */
export function sanitizeHttpVideoUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string') return null;
  let trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Strip stray empty fragment suffixes observed in pasted URLs (e.g. "...?v=abc  #")
  trimmed = trimmed.replace(/\s+#*$/, '').replace(/#$/, '').trim();
  if (!trimmed) return null;

  if (/^(javascript|vbscript|data|blob):/i.test(trimmed)) {
    return null;
  }

  const withScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)
    ? trimmed
    : trimmed.startsWith('//')
      ? `https:${trimmed}`
      : `https://${trimmed}`;

  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (!host || (!host.includes('.') && host !== 'localhost')) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Extracts a validated 11-character YouTube video ID from any supported URL format:
 * - youtube.com/watch?v=VIDEO_ID
 * - youtu.be/VIDEO_ID
 * - youtube.com/embed/VIDEO_ID
 * - youtube-nocookie.com/embed/VIDEO_ID
 * - youtube.com/shorts/VIDEO_ID
 * - youtube.com/live/VIDEO_ID
 * - youtube.com/v/VIDEO_ID
 */
export function extractYouTubeVideoId(rawUrl: unknown): string | null {
  const safeUrl = sanitizeHttpVideoUrl(rawUrl);
  if (!safeUrl) return null;

  try {
    const parsed = new URL(safeUrl);
    const host = parsed.hostname.toLowerCase();
    if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
      return null;
    }

    const segments = parsed.pathname.split('/').filter(Boolean);
    let candidate = '';

    if (host === 'youtu.be' || host === 'www.youtu.be') {
      candidate = segments[0] || '';
    } else if (
      segments[0] &&
      ['embed', 'shorts', 'live', 'v'].includes(segments[0].toLowerCase())
    ) {
      candidate = segments[1] || '';
    } else if (parsed.searchParams.get('v')) {
      candidate = parsed.searchParams.get('v') || '';
    }

    candidate = candidate.trim();
    return YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

function resolveMeaningfulVideoTitle(
  rawTitle: unknown,
  rawName: unknown,
  rawUrl: string,
  videoId: string | null
): string | undefined {
  const candidates = [rawTitle, rawName];
  for (const cand of candidates) {
    if (typeof cand !== 'string') continue;
    const clean = cand.trim();
    if (!clean) continue;

    // Skip BlockNote auto-generated URL stubs such as "watch?v=VIDEO_ID" or raw URLs
    const lower = clean.toLowerCase();
    if (
      lower.startsWith('http://') ||
      lower.startsWith('https://') ||
      lower.startsWith('watch?v=') ||
      clean === rawUrl.trim() ||
      (videoId && (clean === videoId || lower === `watch?v=${videoId.toLowerCase()}`))
    ) {
      continue;
    }

    return clean;
  }
  return undefined;
}

/**
 * Extracts normalized metadata from a BlockNote `video` (or custom `youtube`/`embed`) block,
 * or from a legacy ContentBlock `{ type: 'video', url, ... }`.
 * Returns `null` when URL is missing or invalid so callers never render empty black containers.
 */
export function extractVideoBlockInfo(block: any): ParsedVideoBlock | null {
  if (!block || typeof block !== 'object') return null;

  const blockType = String(block.type || '').toLowerCase();
  if (!['video', 'youtube', 'youtubeembed', 'embed'].includes(blockType)) {
    return null;
  }

  const rawUrlCandidate =
    block.props?.url ??
    block.props?.src ??
    block.props?.href ??
    block.url ??
    block.src ??
    (block.props?.videoId ? `https://www.youtube.com/watch?v=${block.props.videoId}` : undefined) ??
    (block.videoId ? `https://www.youtube.com/watch?v=${block.videoId}` : undefined);

  const originalUrl = sanitizeHttpVideoUrl(rawUrlCandidate);
  if (!originalUrl) return null;

  const videoId = extractYouTubeVideoId(originalUrl);
  const title = resolveMeaningfulVideoTitle(
    block.props?.title ?? block.title,
    block.props?.name ?? block.name,
    String(rawUrlCandidate || ''),
    videoId
  );
  const rawCaption = block.props?.caption ?? block.caption;
  const caption = typeof rawCaption === 'string' && rawCaption.trim() ? rawCaption.trim() : undefined;

  if (videoId) {
    const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
    return {
      kind: 'youtube',
      videoId,
      title,
      caption,
      originalUrl,
      watchUrl,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
      thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
    };
  }

  return {
    kind: 'external',
    title,
    caption,
    originalUrl,
  };
}

/**
 * Collects all valid YouTube videos embedded inline across BlockNote blocks (recursing children)
 * or ContentBlock arrays in document order.
 */
export function extractYouTubeVideosFromBlocks(
  blocks: any[] = []
): Array<Extract<ParsedVideoBlock, { kind: 'youtube' }>> {
  const results: Array<Extract<ParsedVideoBlock, { kind: 'youtube' }>> = [];

  const visit = (items: any[]) => {
    if (!Array.isArray(items)) return;
    for (const block of items) {
      if (!block || typeof block !== 'object') continue;
      const parsed = extractVideoBlockInfo(block);
      if (parsed && parsed.kind === 'youtube') {
        results.push(parsed);
      }
      if (Array.isArray(block.children) && block.children.length > 0) {
        visit(block.children);
      }
    }
  };

  visit(blocks);
  return results;
}

export function buildYouTubeFacadeInnerHtml(videoId: string, title = 'Embedded YouTube Video'): string {
  const thumbUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  const embedUrl = `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&autoplay=1`;
  const playLabel = `Play video: ${title}`;
  return `<button type="button" data-youtube-facade data-embed-url="${escapeHtml(embedUrl)}" data-video-title="${escapeHtml(title)}" aria-label="${escapeHtml(playLabel)}" class="youtube-facade-btn group/yt relative w-full h-full block p-0 border-0 bg-neutral-950 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3291FF]" style="position:relative;width:100%;height:100%;display:block;padding:0;border:0;cursor:pointer;">
    <img src="${escapeHtml(thumbUrl)}" alt="${escapeHtml(title)}" width="720" height="405" loading="lazy" decoding="async" class="w-full h-full object-cover opacity-90 group-hover/yt:opacity-100 transition-opacity duration-200 block" style="width:100%;height:100%;object-fit:cover;display:block;" />
    <span aria-hidden="true" class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent flex items-center justify-center">
      <span class="inline-flex items-center justify-center w-14 h-14 rounded-full bg-white/90 dark:bg-neutral-900/90 text-neutral-900 dark:text-white shadow-lg group-hover/yt:scale-105 transition-transform duration-150">
        <svg viewBox="0 0 24 24" fill="currentColor" class="w-6 h-6 ml-0.5"><path d="M8 5.14v14l11-7-11-7z"/></svg>
      </span>
    </span>
  </button>`;
}

export function replaceYouTubeIframesWithFacade(html: string): string {
  if (!html || !html.includes('youtube-nocookie.com/embed/')) return html;
  return html.replace(
    /<iframe[^>]*src=["']https:\/\/(?:www\.)?youtube-nocookie\.com\/embed\/([a-zA-Z0-9_-]{11})[^"']*["'][^>]*>(?:<\/iframe>)?/gi,
    (match, videoId) => {
      const titleMatch = match.match(/title=["']([^"']*)["']/i);
      const title = titleMatch?.[1] || 'Embedded YouTube Video';
      return buildYouTubeFacadeInnerHtml(videoId, title);
    }
  );
}

/**
 * Renders a validated video block into safe, semantic HTML for either:
 * - Public web pages (lightweight click-to-play `youtube-nocookie.com` poster facade)
 * - Static A4 Playwright PDF templates (`pdfMode: true` -> thumbnail + Watch link)
 */
export function renderVideoBlockToHtml(
  video: ParsedVideoBlock,
  options?: { pdfMode?: boolean; videoThumbnails?: Record<string, string> }
): string {
  const pdfMode = Boolean(options?.pdfMode);

  if (video.kind === 'youtube') {
    if (pdfMode) {
      const thumbSrc = options?.videoThumbnails?.[video.videoId] || video.thumbnailUrl;
      return `<div class="inline-video-card video-card my-5">
  ${video.title ? `<div class="video-info"><h4 class="video-title">${escapeHtml(video.title)}</h4>${video.caption ? `<p class="video-caption">${escapeHtml(video.caption)}</p>` : ''}</div>` : video.caption ? `<div class="video-info"><p class="video-caption">${escapeHtml(video.caption)}</p></div>` : ''}
  ${thumbSrc ? `<div class="video-thumbnail-wrap"><a href="${escapeHtml(video.originalUrl)}" target="_blank" rel="noopener" class="video-link" aria-label="Watch video on YouTube"><img src="${escapeHtml(thumbSrc)}" alt="${escapeHtml(video.title || 'YouTube video thumbnail')}" class="video-thumbnail" onerror="this.style.display='none'" /><div class="video-play-overlay"><span class="play-badge">&#9658; Watch on YouTube</span></div></a></div>` : ''}
  <div class="video-link-bar"><a href="${escapeHtml(video.originalUrl)}" target="_blank" rel="noopener" class="direct-youtube-link"><strong>Watch on YouTube &rarr;</strong></a><div class="inline-video-url"><a href="${escapeHtml(video.originalUrl)}" target="_blank" rel="noopener" class="direct-youtube-url">${escapeHtml(video.originalUrl)}</a></div></div>
</div>`;
    }

    const titleAttr = video.title || 'Embedded YouTube Video';
    return `<figure class="video-responsive-wrapper inline-video-embed w-full my-6 m-0" style="content-visibility: auto; contain-intrinsic-size: 720px 405px;">
  ${video.title ? `<div class="video-block-title text-[15px] font-semibold tracking-tight text-[var(--ink-primary)] mb-2">${escapeHtml(video.title)}</div>` : ''}
  <div class="video-player-box relative w-full aspect-video rounded-[12px] border border-[var(--border-hairline)] bg-black overflow-hidden" style="position:relative;width:100%;aspect-ratio:16/9;">
    ${buildYouTubeFacadeInnerHtml(video.videoId, titleAttr)}
  </div>
  ${video.caption ? `<figcaption class="video-caption type-caption text-[var(--ink-muted)] text-center mt-2">${escapeHtml(video.caption)}</figcaption>` : ''}
</figure>`;
  }

  // Graceful fallback for supported external HTTP(S) video links without empty black iframe containers
  return `<div class="inline-video-card video-external-fallback my-5 p-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex flex-col gap-1.5">
  ${video.title ? `<div class="text-[15px] font-semibold text-[var(--ink-primary)]">${escapeHtml(video.title)}</div>` : ''}
  ${video.caption ? `<div class="text-[13px] text-[var(--ink-muted)]">${escapeHtml(video.caption)}</div>` : ''}
  <a href="${escapeHtml(video.originalUrl)}" target="_blank" rel="noopener noreferrer" class="text-[13px] font-medium text-[var(--accent-text)] hover:underline break-all">Watch Video &rarr; (${escapeHtml(video.originalUrl)})</a>
</div>`;
}
