/**
 * Real-Time Client-Side Synchronization Engine for RisePaisa
 *
 * Ensures that changes made in the Admin Portal (create, edit, delete, unpublish)
 * across Profile, Homepage, About, Resources, Journal, and Website Settings
 * are immediately reflected across public frontend routes without requiring a rebuild.
 *
 * Designed with short-TTL session caching to respect Firebase Spark plan limits (50,000 daily reads).
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  getDoc,
  collection,
  getDocs,
  query,
  where,
  orderBy,
} from 'firebase/firestore';
import { getFirebaseConfig } from '../lib/firebase/config.ts';
import { restoreBlocksFromFirestore } from '../lib/cms/sanitize.ts';
import {
  extractYouTubeVideosFromBlocks,
  extractYouTubeVideoId,
  replaceYouTubeIframesWithFacade,
} from '../utils/youtube.ts';
import {
  formatJournalRouteSlug,
  formatResourceRouteSlug,
  getJournalPublicUrl,
  getResourcePublicUrl,
  normalizeResourceNumberString,
} from '../utils/resourceSearch.ts';
import { getResponsiveGridClass } from '../utils/gridLayout.ts';

function shouldPreserveHydratedIsland(
  container: Element | null,
  selector: string,
  expectedTitles: string[]
): boolean {
  if (!container || !container.closest('astro-island')) return false;
  const rendered = Array.from(container.querySelectorAll(selector)).map(
    (el) => el.textContent?.trim() || ''
  );
  if (rendered.length !== expectedTitles.length) return false;
  return expectedTitles.every((t, i) => rendered[i] === t.trim());
}

function updateHeadCanonicalMetadata(canonicalPath: string, description?: string) {
  if (typeof window === 'undefined' || !canonicalPath) return;
  const cleanPath = canonicalPath === '/' ? '/' : canonicalPath.replace(/\/+$/, '');
  if (window.location.pathname.replace(/\/+$/, '') !== cleanPath) {
    window.history.replaceState(null, '', cleanPath);
  }
  const canonicalUrl = `https://aakashdas.live${cleanPath}`;
  const canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (canonicalLink) canonicalLink.href = canonicalUrl;
  const ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
  if (ogUrl) ogUrl.content = canonicalUrl;
  const twUrl = document.querySelector<HTMLMetaElement>('meta[property="twitter:url"]');
  if (twUrl) twUrl.content = canonicalUrl;
  if (description && description.trim()) {
    const descMeta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (descMeta) descMeta.content = description.trim();
  }
}

const CACHE_KEY_RESOURCES = 'risepaisa_live_resources';
const CACHE_KEY_JOURNALS = 'risepaisa_live_journals';
const CACHE_KEY_HOME = 'risepaisa_live_home';
const CACHE_KEY_ABOUT = 'risepaisa_live_about';
const CACHE_KEY_SETTINGS = 'risepaisa_live_settings';
const CACHE_KEY_TIME = 'risepaisa_live_timestamp';
const CACHE_TTL_MS = 10 * 1000; // 10-second cache TTL

function initClientFirestore() {
  try {
    const config = getFirebaseConfig();
    const app = getApps().length > 0 ? getApp() : initializeApp(config);
    return getFirestore(app);
  } catch (err) {
    console.warn('[LiveSync] Firebase init skipped:', err);
    return null;
  }
}

function escapeHtml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafePublicUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('blob:') || lower.startsWith('javascript:')) return false;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return true;
  if (
    lower.startsWith('data:image/') ||
    lower.startsWith('data:application/') ||
    lower.startsWith('data:text/csv') ||
    lower.startsWith('data:text/plain')
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function getCached<T>(key: string): T | null {
  try {
    const timeStr = sessionStorage.getItem(CACHE_KEY_TIME);
    if (!timeStr) return null;
    const time = parseInt(timeStr, 10);
    if (Date.now() - time > CACHE_TTL_MS) {
      return null;
    }
    const val = sessionStorage.getItem(key);
    return val ? JSON.parse(val) : null;
  } catch {
    return null;
  }
}

function setCached(key: string, data: any) {
  try {
    sessionStorage.setItem(key, JSON.stringify(data));
    sessionStorage.setItem(CACHE_KEY_TIME, Date.now().toString());
  } catch {
    // Ignore storage quota errors (e.g. large inline Data URIs)
  }
}

function sortPublishedResources(list: any[]): any[] {
  return [...list].sort((a, b) => {
    const orderA = a.order && a.order > 0 ? a.order : 9999;
    const orderB = b.order && b.order > 0 ? b.order : 9999;
    if (orderA !== orderB) return orderA - orderB;
    return String(a.resourceNumber).localeCompare(String(b.resourceNumber), undefined, {
      numeric: true,
    });
  });
}

async function fetchPublishedResourcesLive(db: any): Promise<any[] | null> {
  const cached = getCached<any[]>(CACHE_KEY_RESOURCES);
  if (cached) return cached;

  try {
    const q = query(collection(db, 'resources'), where('published', '==', true));
    const snap = await getDocs(q);
    const list = sortPublishedResources(
      snap.docs
        .map((d) => ({ ...d.data(), id: d.id }))
        .filter((r: any) => r.published === true && r.status !== 'draft' && r.status !== 'archived')
    );
    setCached(CACHE_KEY_RESOURCES, list);
    return list;
  } catch (err) {
    console.warn('[LiveSync] Failed to query published resources:', err);
    return null;
  }
}

async function fetchPublishedJournalsLive(db: any): Promise<any[] | null> {
  const cached = getCached<any[]>(CACHE_KEY_JOURNALS);
  if (cached) return cached;

  try {
    const q = query(
      collection(db, 'journals'),
      where('published', '==', true),
      orderBy('publishedAt', 'desc')
    );
    const snap = await getDocs(q);
    const list = snap.docs
      .map((d) => ({ ...d.data(), id: d.id }))
      .filter((j: any) => j.published === true && j.status !== 'draft' && j.status !== 'archived')
      .sort((a: any, b: any) => (a.order ?? 999) - (b.order ?? 999));
    setCached(CACHE_KEY_JOURNALS, list);
    return list;
  } catch (err) {
    console.warn('[LiveSync] Failed to query published journals:', err);
    return null;
  }
}

function getDisplayShortDescription(res: any): string {
  const customShort = typeof res?.shortDescription === 'string' ? res.shortDescription.trim() : '';
  if (customShort) return customShort;
  const desc = typeof res?.description === 'string' ? res.description.trim() : '';
  const title = typeof res?.title === 'string' ? res.title.trim() : '';
  if (!desc) return '';
  if (title && desc.toLowerCase() === title.toLowerCase()) return '';
  if (/^(educational\s+)?resource\s*#?\d+$/i.test(desc)) return '';
  return desc;
}

/**
 * 1. Synchronize the /resources Catalog Page (updates React ResourcesLibraryGlass island cleanly)
 */
async function syncResourcesCatalog(db: any) {
  const grid = document.querySelector<HTMLElement>('.resources-library-grid');
  if (!grid) return;

  const liveResources = await fetchPublishedResourcesLive(db);
  if (!liveResources) return;

  const catalogItems = liveResources.map((res) => ({
    id: String(res.id || res.resourceNumber),
    resourceNumber: String(res.resourceNumber || normalizeResourceNumberString(res.id)),
    title: String(res.title || 'Untitled Resource'),
    category: typeof res.category === 'string' ? res.category : undefined,
    descriptionText: getDisplayShortDescription(res),
  }));

  window.dispatchEvent(new CustomEvent('risepaisa:resources-updated', { detail: catalogItems }));
}

function isPdfAssetUrl(url: unknown): url is string {
  if (!isSafePublicUrl(url)) return false;
  const trimmed = String(url).trim();
  if (trimmed.startsWith('data:application/pdf')) return true;
  return trimmed.split(/[?#]/)[0].toLowerCase().endsWith('.pdf');
}

function isDocxAssetUrl(url: unknown): url is string {
  if (!isSafePublicUrl(url)) return false;
  const trimmed = String(url).trim();
  if (
    trimmed.startsWith(
      'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    )
  ) {
    return true;
  }
  return trimmed.split(/[?#]/)[0].toLowerCase().endsWith('.docx');
}

function hasInlineYouTubeVideos(data: any): boolean {
  const restored = restoreBlocksFromFirestore(data?.blocknoteJson);
  const blocks =
    Array.isArray(restored) && restored.length > 0
      ? restored
      : Array.isArray(data?.contentBlocks)
        ? data.contentBlocks
        : [];
  return extractYouTubeVideosFromBlocks(blocks).length > 0;
}

function resolveGeneratedPdfUrl(data: any, ssrFallback = '', snapshotBuiltAtMs = 0): string {
  const docGenAt = Date.parse(data?.generatedPdf?.generatedAt || '') || 0;
  const preferSsr =
    Boolean(ssrFallback && isPdfAssetUrl(ssrFallback) && ssrFallback.startsWith('/downloads/')) &&
    hasInlineYouTubeVideos(data) &&
    snapshotBuiltAtMs > 0 &&
    docGenAt > 0 &&
    docGenAt <= snapshotBuiltAtMs;
  const candidates = preferSsr
    ? [ssrFallback, data?.generatedPdf?.url, data?.pdfPreviewUrl, data?.downloadUrl]
    : [data?.generatedPdf?.url, data?.pdfPreviewUrl, data?.downloadUrl, ssrFallback];
  return candidates.find((u) => isPdfAssetUrl(u)) || '';
}

function resolveGeneratedDocxUrl(data: any, ssrFallback = '', snapshotBuiltAtMs = 0): string {
  const docGenAt = Date.parse(data?.generatedDocx?.generatedAt || '') || 0;
  const preferSsr =
    Boolean(ssrFallback && isDocxAssetUrl(ssrFallback) && ssrFallback.startsWith('/downloads/')) &&
    hasInlineYouTubeVideos(data) &&
    snapshotBuiltAtMs > 0 &&
    docGenAt > 0 &&
    docGenAt <= snapshotBuiltAtMs;
  const candidates = preferSsr
    ? [ssrFallback, data?.generatedDocx?.url, data?.docxUrl]
    : [data?.generatedDocx?.url, data?.docxUrl, ssrFallback];
  return candidates.find((u) => isDocxAssetUrl(u)) || '';
}

async function resolveResourceBodyHtml(data: any): Promise<string> {
  let rawHtml = '';
  const restoredBlocks = restoreBlocksFromFirestore(data?.blocknoteJson);
  if (Array.isArray(restoredBlocks) && restoredBlocks.length > 0) {
    const { blockNoteToHtml } = await import('../utils/blockNoteMigration.ts');
    rawHtml = blockNoteToHtml(restoredBlocks);
  } else if (typeof data?.blocknoteHtml === 'string' && data.blocknoteHtml.trim()) {
    rawHtml = data.blocknoteHtml;
  } else if (typeof data?.contentHtml === 'string' && data.contentHtml.trim()) {
    rawHtml = data.contentHtml;
  }
  return rawHtml ? replaceYouTubeIframesWithFacade(rawHtml) : '';
}

function resolveLegacyBottomYoutubeData(data: any) {
  const rawVid = data?.youtubeEmbed?.videoId;
  const videoId = extractYouTubeVideoId(
    rawVid ? `https://www.youtube.com/watch?v=${rawVid}` : ''
  );
  if (!videoId) return null;

  const restoredBlocks = restoreBlocksFromFirestore(data?.blocknoteJson);
  const inlineIds = new Set(
    extractYouTubeVideosFromBlocks(
      Array.isArray(restoredBlocks) && restoredBlocks.length > 0
        ? restoredBlocks
        : Array.isArray(data?.contentBlocks)
          ? data.contentBlocks
          : []
    ).map((v) => v.videoId)
  );
  if (inlineIds.has(videoId)) return null;

  return {
    videoId,
    title: data.youtubeEmbed?.title || 'Educational Video Resource',
    caption: data.youtubeEmbed?.caption,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
  };
}

function extractChecklistItemsFromHtml(rawHtml: string): string[] {
  if (!rawHtml) return [];
  const matches = Array.from(
    rawHtml.matchAll(
      /editorial-checklist-item[^>]*>[\s\S]*?<span[^>]*>.*?<\/span>\s*<span[^>]*>([\s\S]*?)<\/span>/gi
    )
  );
  const extracted = matches
    .map((m) =>
      String(m[1] || '')
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, ' ')
        .trim()
    )
    .filter((t) => t.length > 0 && t.length <= 120);
  return Array.from(new Set(extracted)).slice(0, 10);
}

/**
 * 2. Synchronize the /resources/[id] Detail Page (or mount unified LiquidGlass view on 404/dynamic)
 */
async function syncResourceDetail(db: any, resourceId: string) {
  const articleEl = document.querySelector<HTMLElement>('.resource-article');
  const notFoundCard = document.querySelector<HTMLElement>('.resource-not-found-card');
  const errorCard = document.querySelector<HTMLElement>('.error-card');
  const mainContent = document.getElementById('main-content');

  try {
    const cleanId = decodeURIComponent(resourceId).trim();
    const normalizedTarget = normalizeResourceNumberString(cleanId);
    const targetInt = /^\d+$/.test(cleanId) ? parseInt(cleanId, 10) : NaN;
    let resolvedDocId: string | null = null;
    let data: any = null;

    if (!/^\d+$/.test(cleanId)) {
      try {
        const directSnap = await getDoc(doc(db, 'resources', cleanId));
        if (directSnap.exists()) {
          resolvedDocId = directSnap.id;
          data = { ...directSnap.data(), id: directSnap.id };
        }
      } catch {
        // Fallback to published query below
      }
    }

    if (!data && normalizedTarget) {
      try {
        const q = query(
          collection(db, 'resources'),
          where('published', '==', true),
          where('resourceNumber', '==', normalizedTarget)
        );
        const qSnap = await getDocs(q);
        if (!qSnap.empty) {
          const first = qSnap.docs[0];
          resolvedDocId = first.id;
          data = { ...first.data(), id: first.id };
        }
      } catch {
        // Fall through to all published pool lookup
      }
    }

    if (!data) {
      const livePool = await fetchPublishedResourcesLive(db);
      if (livePool && livePool.length > 0) {
        const found = livePool.find((r) => {
          if (String(r.id || '') === cleanId) return true;
          if (String(r.slug || '').toLowerCase() === cleanId.toLowerCase()) return true;
          if (normalizedTarget && normalizeResourceNumberString(r.resourceNumber) === normalizedTarget) {
            return true;
          }
          if (!Number.isNaN(targetInt)) {
            const rawNum = String(r.resourceNumber ?? '').trim();
            return /^\d+$/.test(rawNum) && parseInt(rawNum, 10) === targetInt;
          }
          return false;
        });
        if (found) {
          resolvedDocId = String(found.id || found.resourceNumber || cleanId);
          data = found;
        }
      }
    }

    const existsAndPublished =
      Boolean(data) &&
      data?.published === true &&
      data?.status !== 'draft' &&
      data?.status !== 'archived';

    if (!existsAndPublished) {
      if (articleEl) {
        articleEl.style.display = 'none';
        let fallbackBox = document.getElementById('live-not-available-box');
        if (!fallbackBox) {
          fallbackBox = document.createElement('div');
          fallbackBox.id = 'live-not-available-box';
          fallbackBox.className = 'py-12 sm:py-16 max-w-lg mx-auto text-center flex flex-col items-center gap-5';
          fallbackBox.innerHTML = `
            <div class="not-found-badge badge-pill">
              <span>Resource #${escapeHtml(resourceId)}</span>
              <span class="text-[var(--ink-faint)]">•</span>
              <span>Unavailable</span>
            </div>
            <h1 class="type-h1 text-[var(--ink-primary)] m-0">
              Resource Not Available
            </h1>
            <p class="type-body-md text-[var(--ink-muted)] max-w-md mx-auto leading-relaxed m-0">
              This educational resource is currently not available in the public archive.
            </p>
            <div class="pt-2">
              <a href="/resources" class="btn-primary inline-flex items-center gap-2 no-underline">
                <span>View Available Resources</span>
              </a>
            </div>
          `;
          articleEl.parentNode?.appendChild(fallbackBox);
        }
      }
      return;
    }

    const canonicalRelativePath = getResourcePublicUrl({
      id: data.id || resolvedDocId || undefined,
      resourceNumber: data.resourceNumber || normalizedTarget || cleanId,
    });
    updateHeadCanonicalMetadata(canonicalRelativePath, data.description);

    const ssrPdfUrl =
      articleEl
        ? [
            articleEl.querySelector<HTMLAnchorElement>('a.generated-pdf-download-link')?.getAttribute('href'),
            articleEl.querySelector<HTMLAnchorElement>('a.btn-download-pdf')?.getAttribute('href'),
            articleEl.querySelector<HTMLAnchorElement>('a.btn-save-pdf')?.getAttribute('href'),
          ].find((u) => isPdfAssetUrl(u)) || ''
        : '';
    const ssrDocxUrl =
      articleEl
        ? [
            articleEl.querySelector<HTMLAnchorElement>('a.generated-docx-download-link')?.getAttribute('href'),
            articleEl.querySelector<HTMLAnchorElement>('a.btn-save-docx')?.getAttribute('href'),
          ].find((u) => isDocxAssetUrl(u)) || ''
        : '';
    const snapshotBuiltAtMs = articleEl
      ? Date.parse(articleEl.getAttribute('data-snapshot-at') || '') || 0
      : 0;

    const effectivePdfUrl = resolveGeneratedPdfUrl(data, ssrPdfUrl, snapshotBuiltAtMs);
    const effectiveDocxUrl = resolveGeneratedDocxUrl(data, ssrDocxUrl, snapshotBuiltAtMs);
    const numStr = String(data.resourceNumber || normalizedTarget || '001');
    const dynamicSlug = String(data.title || 'resource')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const pdfDownloadFilename = data.generatedPdf?.fileName || `resource-${numStr}-${dynamicSlug || 'guide'}.pdf`;
    const docxDownloadFilename = data.generatedDocx?.fileName || `resource-${numStr}-${dynamicSlug || 'guide'}.docx`;
    const bodyHtml = await resolveResourceBodyHtml(data);

    let adjacentPrev: any = undefined;
    let adjacentNext: any = undefined;
    const liveList = await fetchPublishedResourcesLive(db);
    if (liveList && liveList.length > 0) {
      const currentDocId = resolvedDocId || data.id || resourceId;
      const idx = liveList.findIndex(
        (r) =>
          String(r.id) === String(currentDocId) ||
          formatResourceRouteSlug(r.resourceNumber) === formatResourceRouteSlug(data.resourceNumber)
      );
      if (idx !== -1) {
        adjacentPrev =
          idx > 0
            ? {
                id: liveList[idx - 1].id,
                resourceNumber: liveList[idx - 1].resourceNumber,
                title: liveList[idx - 1].title,
              }
            : undefined;
        adjacentNext =
          idx < liveList.length - 1
            ? {
                id: liveList[idx + 1].id,
                resourceNumber: liveList[idx + 1].resourceNumber,
                title: liveList[idx + 1].title,
              }
            : undefined;
      }
    }

    const detailData = {
      id: resolvedDocId || data.id || numStr,
      resourceNumber: numStr,
      title: String(data.title || `Resource #${numStr}`),
      shortDescription: getDisplayShortDescription(data) || undefined,
      fullDescription: data.fullDescription || undefined,
      publishedAt: data.publishedAt || undefined,
      permanentUrl: `https://aakashdas.live${canonicalRelativePath}`,
      coverImage: isSafePublicUrl(data.coverImage) ? data.coverImage : undefined,
      thumbnailAlt: data.thumbnailAlt || undefined,
      detailActionLabel: data.detailActionLabel || 'Download Resources',
      attachments: Array.isArray(data.attachments)
        ? data.attachments.filter((a: any) => a.visible !== false && isSafePublicUrl(a.url))
        : [],
      externalLinks: Array.isArray(data.externalLinks)
        ? data.externalLinks.filter((l: any) => isSafePublicUrl(l.url))
        : [],
      effectivePdfUrl: effectivePdfUrl || undefined,
      effectiveDocxUrl: effectiveDocxUrl || undefined,
      pdfDownloadFilename,
      docxDownloadFilename,
      generatedPdfSize: data.generatedPdf?.fileSize || undefined,
      generatedDocxSize: data.generatedDocx?.fileSize || undefined,
      checklistItems: extractChecklistItemsFromHtml(bodyHtml),
      writtenContentHtml: bodyHtml || undefined,
      legacyBottomYoutube: resolveLegacyBottomYoutubeData(data),
      adjacent: { prev: adjacentPrev, next: adjacentNext },
    };

    if ((!articleEl || notFoundCard || errorCard) && mainContent) {
      const { mountDynamicResourceDetail } = await import('../components/glass/ResourceDetailGlass.tsx');
      mountDynamicResourceDetail(mainContent, detailData);
      return;
    }

    if (articleEl) {
      window.dispatchEvent(
        new CustomEvent('risepaisa:resource-detail-updated', { detail: detailData })
      );
    }
  } catch (err) {
    console.warn('[LiveSync] Error syncing resource detail:', err);
  }
}

/**
 * 3. Synchronize the /journal Catalog Page (updates React JournalListGlass island cleanly)
 */
async function syncJournalCatalog(db: any) {
  const list = document.querySelector<HTMLElement>('.journal-list');
  if (!list) return;

  const liveJournals = await fetchPublishedJournalsLive(db);
  if (!liveJournals) return;

  const journalItems = liveJournals.map((article, idx) => ({
    id: formatJournalRouteSlug(article.legacyId) || formatJournalRouteSlug(article.order) || formatJournalRouteSlug(idx + 1),
    legacyId: formatJournalRouteSlug(article.legacyId) || formatJournalRouteSlug(article.order) || formatJournalRouteSlug(idx + 1),
    order: article.order ?? idx + 1,
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt || '',
  }));

  window.dispatchEvent(new CustomEvent('risepaisa:journals-updated', { detail: journalItems }));
}

/**
 * 4. Synchronize the /journal/[slug] Detail Page (handles clean numbered URLs & mounts LiquidGlass UI for new articles)
 */
async function syncJournalDetail(db: any, slugOrNumber: string) {
  const articleEl = document.querySelector<HTMLElement>('.journal-article-page');
  const errorCard = document.querySelector<HTMLElement>('.error-card');
  const mainContent = document.getElementById('main-content');

  try {
    const cleanTarget = decodeURIComponent(slugOrNumber).trim();
    const targetNumSlug = formatJournalRouteSlug(cleanTarget);
    let data: any = null;
    let resolvedDocId: string | null = null;

    if (!/^\d+$/.test(cleanTarget)) {
      try {
        const directSnap = await getDoc(doc(db, 'journals', cleanTarget));
        if (directSnap.exists()) {
          resolvedDocId = directSnap.id;
          data = { ...directSnap.data(), id: directSnap.id };
        }
      } catch {
        // Security rules deny getDoc on missing doc; fall back to published pool
      }
    }

    const liveJournals = await fetchPublishedJournalsLive(db);
    if (!data && liveJournals && liveJournals.length > 0) {
      const idx = liveJournals.findIndex((j, i) => {
        const itemNum =
          formatJournalRouteSlug(j.legacyId) ||
          formatJournalRouteSlug(j.order) ||
          formatJournalRouteSlug(i + 1);
        return (
          (targetNumSlug && itemNum === targetNumSlug) ||
          String(j.slug || '').toLowerCase() === cleanTarget.toLowerCase() ||
          String(j.id || '') === cleanTarget
        );
      });
      if (idx !== -1) {
        data = liveJournals[idx];
        resolvedDocId = data.id || data.slug;
      }
    }

    const existsAndPublished =
      Boolean(data) &&
      data?.published === true &&
      data?.status !== 'draft' &&
      data?.status !== 'archived';

    if (!existsAndPublished) {
      if (articleEl) {
        articleEl.innerHTML = `
          <div class="max-w-lg mx-auto text-center flex flex-col items-center gap-5 py-12 sm:py-16">
            <div class="not-found-badge badge-pill">
              <span>Journal</span>
              <span class="text-[var(--ink-faint)]">•</span>
              <span>Unavailable</span>
            </div>
            <h1 class="type-h1 text-[var(--ink-primary)] m-0">
              Article Not Available
            </h1>
            <p class="type-body-md text-[var(--ink-muted)] max-w-md mx-auto leading-relaxed m-0">
              This journal article is currently not published or has been moved.
            </p>
            <div class="pt-2">
              <a href="/journal" class="btn-primary inline-flex items-center gap-2 no-underline">
                <span>Return to Journal</span>
              </a>
            </div>
          </div>
        `;
      }
      return;
    }

    const resolvedIdx = liveJournals
      ? liveJournals.findIndex((j) => String(j.slug) === String(data.slug) || String(j.id) === String(resolvedDocId || data.id))
      : -1;
    const assignedNumber =
      formatJournalRouteSlug(data.legacyId) ||
      (data.order && data.order > 0 ? formatJournalRouteSlug(data.order) : '') ||
      (resolvedIdx >= 0 ? formatJournalRouteSlug(resolvedIdx + 1) : '') ||
      targetNumSlug ||
      '';
    const canonicalRelativePath = getJournalPublicUrl({
      id: assignedNumber || data.id,
      legacyId: assignedNumber,
      order: data.order,
      slug: data.slug,
    });
    updateHeadCanonicalMetadata(canonicalRelativePath, data.excerpt);

    const bodyHtml = data.blocknoteHtml || data.contentHtml || '';

    if (!articleEl && errorCard && mainContent) {
      const prevArticle =
        liveJournals && resolvedIdx > 0 ? liveJournals[resolvedIdx - 1] : undefined;
      const nextArticle =
        liveJournals && resolvedIdx >= 0 && resolvedIdx < liveJournals.length - 1
          ? liveJournals[resolvedIdx + 1]
          : undefined;
      const { mountDynamicJournalDetail } = await import('../components/glass/JournalDetailGlass.tsx');
      mountDynamicJournalDetail(mainContent, {
        id: resolvedDocId || data.id,
        legacyId: assignedNumber,
        slug: data.slug,
        title: data.title,
        bodyHtml,
        prev: prevArticle
          ? {
              id: formatJournalRouteSlug(prevArticle.legacyId) || formatJournalRouteSlug(prevArticle.order) || formatJournalRouteSlug(resolvedIdx),
              legacyId: formatJournalRouteSlug(prevArticle.legacyId) || formatJournalRouteSlug(prevArticle.order) || formatJournalRouteSlug(resolvedIdx),
              slug: prevArticle.slug,
              title: prevArticle.title,
            }
          : undefined,
        next: nextArticle
          ? {
              id: formatJournalRouteSlug(nextArticle.legacyId) || formatJournalRouteSlug(nextArticle.order) || formatJournalRouteSlug(resolvedIdx + 2),
              legacyId: formatJournalRouteSlug(nextArticle.legacyId) || formatJournalRouteSlug(nextArticle.order) || formatJournalRouteSlug(resolvedIdx + 2),
              slug: nextArticle.slug,
              title: nextArticle.title,
            }
          : undefined,
      });
      return;
    }

    if (!articleEl) return;

    const titleEl = articleEl.querySelector('.article-title');
    if (titleEl && data.title) {
      titleEl.textContent = data.title;
    }

    if (bodyHtml) {
      const richContainer = articleEl.querySelector('.journal-document-content');
      const contentWrapper = articleEl.querySelector('.article-content');
      const isAdminEdited = data.updatedBy === 'aakashdas.photo@gmail.com';
      if (richContainer && richContainer.innerHTML !== bodyHtml) {
        richContainer.innerHTML = bodyHtml;
      } else if (!richContainer && contentWrapper && isAdminEdited) {
        contentWrapper.innerHTML = `<div class="journal-document-content editorial-prose">${bodyHtml}</div>`;
      }
    }
  } catch (err) {
    console.warn('[LiveSync] Error syncing journal detail:', err);
  }
}

/**
 * 5. Synchronize Homepage (Hero, Featured Resources, Journal Card, Finder)
 */
async function syncHomepage(db: any) {
  try {
    let homeData = getCached<any>(CACHE_KEY_HOME);
    if (!homeData) {
      const homeSnap = await getDoc(doc(db, 'pages', 'home'));
      if (homeSnap.exists()) {
        homeData = homeSnap.data();
        setCached(CACHE_KEY_HOME, homeData);
      }
    }

    if (homeData) {
      const heroTitle = document.querySelector<HTMLElement>('#hero-title');
      if (heroTitle && homeData.heroHeadline) {
        heroTitle.textContent = homeData.heroHeadline;
      }

      const heroTagline = document.querySelector<HTMLElement>('.hero-tagline');
      if (heroTagline && homeData.heroTagline) {
        heroTagline.textContent = homeData.heroTagline;
      }

      const heroRolePrefix = document.querySelector<HTMLElement>('.hero-role span');
      if (heroRolePrefix && homeData.heroRolePrefix) {
        heroRolePrefix.textContent = homeData.heroRolePrefix;
      }
      const heroBrandLink = document.querySelector<HTMLAnchorElement>('.hero-brand-link');
      if (heroBrandLink) {
        if (homeData.heroRoleBrand) heroBrandLink.textContent = homeData.heroRoleBrand;
        if (isSafePublicUrl(homeData.heroRoleUrl)) heroBrandLink.href = homeData.heroRoleUrl;
      }

      const heroImg = document.querySelector<HTMLImageElement>('.hero-portrait-img');
      if (heroImg && isSafePublicUrl(homeData.heroPhotoUrl) && heroImg.getAttribute('src') !== homeData.heroPhotoUrl) {
        heroImg.src = homeData.heroPhotoUrl;
        if (homeData.heroPhotoAlt) heroImg.alt = homeData.heroPhotoAlt;
      }

      const primaryBtn = document.querySelector<HTMLAnchorElement>('.hero-btn-primary');
      if (primaryBtn && homeData.primaryCta) {
        const span = primaryBtn.querySelector('span');
        if (span && homeData.primaryCta.text) span.textContent = homeData.primaryCta.text;
        if (isSafePublicUrl(homeData.primaryCta.url)) primaryBtn.href = homeData.primaryCta.url;
        primaryBtn.style.display = homeData.primaryCta.visible === false ? 'none' : '';
      }

      const secondaryBtn = document.querySelector<HTMLAnchorElement>('.hero-btn-secondary');
      if (secondaryBtn && homeData.secondaryCta) {
        const span = secondaryBtn.querySelector('span');
        if (span && homeData.secondaryCta.text) span.textContent = homeData.secondaryCta.text;
        if (isSafePublicUrl(homeData.secondaryCta.url)) secondaryBtn.href = homeData.secondaryCta.url;
        secondaryBtn.style.display = homeData.secondaryCta.visible === false ? 'none' : '';
      }

      const featuredHeading = document.querySelector<HTMLElement>('#featured-resources-heading');
      if (featuredHeading && homeData.sections?.featuredResources?.heading) {
        featuredHeading.textContent = homeData.sections.featuredResources.heading;
      }

      const journalHeading = document.querySelector<HTMLElement>('.journal-title-link');
      if (journalHeading && homeData.sections?.journal?.heading) {
        journalHeading.textContent = homeData.sections.journal.heading;
      }
    }

    // Sync Featured Resources grid
    const section = document.querySelector<HTMLElement>('.featured-resources-section');
    const featuredList = section?.querySelector<HTMLElement>('.featured-list');
    if (section && featuredList) {
      const liveResources = await fetchPublishedResourcesLive(db);
      if (!liveResources) return;

      const customIds: string[] | undefined = homeData?.sections?.featuredResources?.customResourceIds;
      const count: number = homeData?.sections?.featuredResources?.count || 3;

      let displayed = liveResources;
      if (Array.isArray(customIds) && customIds.length > 0) {
        const matched = customIds
          .map((id) => liveResources.find((r) => String(r.id) === String(id) || String(r.resourceNumber) === String(id)))
          .filter(Boolean);
        if (matched.length > 0) displayed = matched;
      }
      displayed = displayed.slice(0, count);

      const featuredItems = displayed.map((res) => ({
        id: String(res.id || res.resourceNumber),
        resourceNumber: String(res.resourceNumber || normalizeResourceNumberString(res.id)),
        title: String(res.title || 'Untitled Resource'),
        description: getDisplayShortDescription(res) || String(res.description || ''),
      }));
      window.dispatchEvent(
        new CustomEvent('risepaisa:featured-resources-updated', { detail: featuredItems })
      );
    }
  } catch (err) {
    console.warn('[LiveSync] Error syncing homepage:', err);
  }
}

/**
 * 6. Synchronize the /about Page
 */
async function syncAboutPage(db: any) {
  const aboutPageEl = document.querySelector<HTMLElement>('.about-page');
  if (!aboutPageEl) return;

  try {
    let aboutData = getCached<any>(CACHE_KEY_ABOUT);
    if (!aboutData) {
      const snap = await getDoc(doc(db, 'pages', 'about'));
      if (snap.exists()) {
        aboutData = snap.data();
        setCached(CACHE_KEY_ABOUT, aboutData);
      }
    }
    if (!aboutData) return;

    const titleEl = aboutPageEl.querySelector<HTMLElement>('#about-intro-title');
    if (titleEl && aboutData.title) {
      titleEl.textContent = aboutData.title;
    }

    if (Array.isArray(aboutData.introParagraphs) && aboutData.introParagraphs.length > 0) {
      const leadCopy = aboutPageEl.querySelector<HTMLElement>('.about-lead-copy');
      if (leadCopy) {
        leadCopy.innerHTML = aboutData.introParagraphs
          .map((para: string, idx: number) => {
            const cls =
              idx === 0
                ? 'about-lead type-body-lg text-[var(--ink-primary)] leading-relaxed font-normal m-0'
                : idx === 1
                ? 'about-body-text type-body-md text-[var(--ink-secondary)] leading-relaxed font-normal m-0'
                : 'about-sublead type-body-md text-[var(--ink-muted)] leading-relaxed font-normal m-0';
            if (idx === 0 && para.includes('RisePaisa')) {
              const parts = para.split('RisePaisa');
              const linked =
                escapeHtml(parts[0]) +
                '<a href="https://risepaisa.com" target="_blank" rel="noopener noreferrer" class="brand-link inline-link font-medium" aria-label="RisePaisa (opens in a new tab)">RisePaisa</a>' +
                escapeHtml(parts.slice(1).join('RisePaisa'));
              return `<p class="${cls}">${linked}</p>`;
            }
            return `<p class="${cls}">${escapeHtml(para)}</p>`;
          })
          .join('');
      }
    }

    if (Array.isArray(aboutData.workEntries) && aboutData.workEntries.length > 0) {
      const workGrid = aboutPageEl.querySelector<HTMLElement>('.work-grid');
      if (workGrid) {
        const visibleWork = aboutData.workEntries.filter((w: any) => w.visible !== false);
        if (
          !shouldPreserveHydratedIsland(
            workGrid,
            '.card-title',
            visibleWork.map((w: any) => String(w.name || ''))
          )
        ) {
          workGrid.className = `cards-grid work-grid ${getResponsiveGridClass(visibleWork.length, 3)}`;
          workGrid.innerHTML = visibleWork
            .map((item: any) => `
            <article class="entry-card work-card surface-card flex flex-col h-full p-6">
              <div class="card-top-bar flex items-center justify-between gap-2 mb-3.5">
                <span class="entry-index badge-pill">${escapeHtml(item.index)}</span>
              </div>
              <h3 class="card-title type-title text-[var(--ink-primary)] m-0 mb-2">${escapeHtml(item.name)}</h3>
              <p class="card-detail type-body-sm text-[var(--ink-muted)] leading-relaxed flex-1 m-0">${escapeHtml(item.desc)}</p>
              ${item.link && isSafePublicUrl(item.link.url) ? `
                <div class="card-action-wrap mt-auto pt-4">
                  <a href="${escapeHtml(item.link.url)}" ${item.link.isExternal ? 'target="_blank" rel="noopener noreferrer"' : ''} class="entry-link inline-flex items-center gap-1.5 text-[14px] font-medium text-[var(--accent-text)] hover:underline underline-offset-4 transition-opacity no-underline group py-1">
                    <span>${escapeHtml(item.link.text)}</span>
                  </a>
                </div>
              ` : ''}
            </article>
          `)
            .join('');
        }
      }
    }

    if (Array.isArray(aboutData.mediaEntries) && aboutData.mediaEntries.length > 0) {
      const mediaList = aboutPageEl.querySelector<HTMLElement>('.media-cards-list');
      if (mediaList) {
        const visibleMedia = aboutData.mediaEntries.filter((m: any) => m.visible !== false);
        if (
          !shouldPreserveHydratedIsland(
            mediaList,
            '.media-show-title',
            visibleMedia.map((m: any) => String(m.show || ''))
          )
        ) {
          mediaList.className = `media-cards-list ${getResponsiveGridClass(visibleMedia.length, 2)}`;
          mediaList.innerHTML = visibleMedia
            .map((m: any) => `
            <article class="media-feature-card surface-card p-6 flex flex-col gap-3">
              <div class="media-card-header flex items-center justify-between gap-2">
                <div class="media-badge-group flex items-center gap-2.5 flex-wrap">
                  <span class="card-role-badge media-role-badge badge-pill">${escapeHtml(m.role)}</span>
                  <span class="media-format-tag type-caption text-[var(--ink-muted)]">${escapeHtml(m.format || 'Featured Interview')}</span>
                </div>
              </div>
              <div class="media-card-body flex flex-col gap-1.5">
                <h3 class="media-show-title type-title text-[var(--ink-primary)] m-0">${escapeHtml(m.show)}</h3>
                <p class="media-show-desc type-body-sm text-[var(--ink-muted)] leading-relaxed m-0 max-w-2xl">${escapeHtml(m.desc)}</p>
              </div>
            </article>
          `)
            .join('');
        }
      }
    }

    if (Array.isArray(aboutData.educationEntries) && aboutData.educationEntries.length > 0) {
      const eduGrid = aboutPageEl.querySelector<HTMLElement>('.education-grid');
      if (eduGrid) {
        const visibleEdu = aboutData.educationEntries.filter((e: any) => e.visible !== false);
        if (
          !shouldPreserveHydratedIsland(
            eduGrid,
            '.card-title',
            visibleEdu.map((e: any) => String(e.title || ''))
          )
        ) {
          eduGrid.className = `cards-grid education-grid ${getResponsiveGridClass(visibleEdu.length, 2)}`;
          eduGrid.innerHTML = visibleEdu
            .map((edu: any) => `
            <article class="entry-card education-card surface-card p-6 flex flex-col gap-2.5 h-full">
              <div class="card-top-bar flex items-center justify-between gap-2 mb-1">
                <span class="entry-index badge-pill">${escapeHtml(edu.index)}</span>
                ${edu.period ? `<span class="edu-period-tag type-caption tabular-nums text-[var(--ink-muted)]">${escapeHtml(edu.period)}</span>` : ''}
              </div>
              <h3 class="card-title type-title text-[var(--ink-primary)] m-0">${escapeHtml(edu.title)}</h3>
              ${edu.degree ? `<p class="edu-degree-line type-body-sm font-medium text-[var(--ink-secondary)] m-0">${escapeHtml(edu.degree)}</p>` : ''}
              ${edu.institution ? `<p class="edu-institution-line type-caption text-[var(--ink-muted)] m-0">${escapeHtml(edu.institution)}</p>` : ''}
              ${edu.desc ? `<p class="card-detail type-body-sm text-[var(--ink-muted)] leading-relaxed m-0 flex-1">${escapeHtml(edu.desc)}</p>` : ''}
              ${edu.status ? `<div class="edu-status-wrap inline-flex items-center gap-2 pt-3 mt-auto text-[13px] font-medium text-[var(--status-success)]"><span class="w-1.5 h-1.5 rounded-full bg-[var(--status-success)] shrink-0" aria-hidden="true"></span><span class="status-text">${escapeHtml(String(edu.status).replace(/\.+$/, ''))}</span></div>` : ''}
            </article>
          `)
            .join('');
        }
      }
    }

    if (Array.isArray(aboutData.experienceEntries)) {
      const visibleExp = aboutData.experienceEntries.filter((e: any) => e && e.visible !== false);
      const isExpSectionVisible = aboutData.sectionVisibility?.experience !== false;
      let expSection = aboutPageEl.querySelector<HTMLElement>('.about-experience-section');

      if (!isExpSectionVisible || visibleExp.length === 0) {
        if (expSection) {
          expSection.style.display = 'none';
        }
      } else {
        const expGridClass = `cards-grid experience-grid ${getResponsiveGridClass(visibleExp.length, 2)}`;
        const cardsHtml = visibleExp
          .map((exp: any, eIdx: number) => `
            <article class="entry-card experience-card surface-card p-6 flex flex-col gap-2.5 h-full">
              <div class="card-top-bar flex items-center justify-between gap-2 mb-1">
                <span class="entry-index badge-pill">${escapeHtml(String(eIdx + 1).padStart(2, '0'))}</span>
                ${exp.period ? `<span class="exp-period-tag type-caption tabular-nums text-[var(--ink-muted)]">${escapeHtml(exp.period)}</span>` : ''}
              </div>
              <h3 class="card-title type-title text-[var(--ink-primary)] m-0">${escapeHtml(exp.position)}</h3>
              <p class="exp-org-line type-body-sm font-medium text-[var(--ink-secondary)] m-0">${escapeHtml(exp.organization)}</p>
              ${exp.desc ? `<p class="card-detail type-body-sm text-[var(--ink-muted)] leading-relaxed m-0 flex-1">${escapeHtml(exp.desc)}</p>` : ''}
              ${exp.status ? `<div class="exp-status-wrap inline-flex items-center gap-2 pt-3 mt-auto text-[13px] font-medium text-[var(--status-success)]"><span class="w-1.5 h-1.5 rounded-full bg-[var(--status-success)] shrink-0" aria-hidden="true"></span><span class="status-text">${escapeHtml(String(exp.status).replace(/\.+$/, ''))}</span></div>` : ''}
            </article>
          `)
          .join('');

        if (expSection) {
          expSection.style.display = '';
          const expGrid = expSection.querySelector<HTMLElement>('.experience-grid');
          if (
            expGrid &&
            !shouldPreserveHydratedIsland(
              expGrid,
              '.card-title',
              visibleExp.map((e: any) => String(e.position || ''))
            )
          ) {
            expGrid.className = expGridClass;
            expGrid.innerHTML = cardsHtml;
          }
        } else {
          expSection = document.createElement('section');
          expSection.className = 'about-section about-experience-section flex flex-col gap-5 sm:gap-6';
          expSection.setAttribute('aria-labelledby', 'experience-heading');
          expSection.innerHTML = `
            <div class="section-header text-center">
              <h2 id="experience-heading" class="section-title type-h1 text-[var(--ink-primary)] m-0">Experience</h2>
            </div>
            <div class="${expGridClass}">${cardsHtml}</div>
          `;
          aboutPageEl.append(expSection);
        }
      }
    }
  } catch (err) {
    console.warn('[LiveSync] Error syncing About page:', err);
  }
}

/**
 * 7. Synchronize Global Site Settings (Header, Footer, Contact Email, Social Links)
 */
async function syncGlobalSiteSettings(db: any) {
  try {
    let settings = getCached<any>(CACHE_KEY_SETTINGS);
    if (!settings) {
      const snap = await getDoc(doc(db, 'siteSettings', 'general'));
      if (snap.exists()) {
        settings = snap.data();
        setCached(CACHE_KEY_SETTINGS, settings);
      }
    }
    if (!settings) return;

    if (settings.email) {
      document.querySelectorAll<HTMLAnchorElement>('.footer-email, .email-cta-btn, .header-contact-link, .mobile-nav-contact').forEach((el) => {
        el.href = `mailto:${settings.email}`;
        if (el.classList.contains('footer-email') || el.classList.contains('email-cta-btn')) {
          const span = el.querySelector('span');
          if (span) span.textContent = settings.email;
        }
      });
    }

    if (settings.websiteTitle && settings.websiteTitle !== 'Aakash Das') {
      document.title = settings.websiteTitle;
    }

    if (settings.websiteTitle) {
      document.querySelectorAll<HTMLMetaElement>('meta[name="title"], meta[property="og:title"], meta[property="twitter:title"]').forEach((el) => {
        el.content = settings.websiteTitle;
      });
    }

    if (settings.shortDescription) {
      document.querySelectorAll<HTMLMetaElement>('meta[name="description"], meta[property="og:description"], meta[property="twitter:description"]').forEach((el) => {
        el.content = settings.shortDescription;
      });
    }

    if (settings.fullName) {
      document.querySelectorAll<HTMLElement>('.brand-name').forEach((el) => {
        el.textContent = settings.fullName;
      });
      const authorMeta = document.querySelector<HTMLMetaElement>('meta[name="author"]');
      if (authorMeta) authorMeta.content = settings.fullName;
      const siteNameMeta = document.querySelector<HTMLMetaElement>('meta[property="og:site_name"]');
      if (siteNameMeta) siteNameMeta.content = settings.fullName;
    }

    const canonicalOrigin = (() => {
      try {
        return new URL(settings.seo?.canonicalUrl || 'https://aakashdas.live').origin;
      } catch {
        return 'https://aakashdas.live';
      }
    })();

    const toPublicSocialImageUrl = (raw?: string): string | null => {
      if (typeof raw !== 'string') return null;
      const trimmed = raw.trim();
      if (!trimmed || /^(data|blob|javascript|vbscript):/i.test(trimmed)) return null;
      if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
        return `${canonicalOrigin}${trimmed}`;
      }
      if (/^https?:\/\//i.test(trimmed)) {
        return trimmed;
      }
      return null;
    };

    const nextSocialImage =
      toPublicSocialImageUrl(settings.seo?.ogImage) ||
      toPublicSocialImageUrl(settings.profileImage);

    if (nextSocialImage) {
      document
        .querySelectorAll<HTMLMetaElement>(
          'meta[property="og:image"], meta[property="twitter:image"], meta[name="twitter:image"]'
        )
        .forEach((el) => {
          el.content = nextSocialImage;
        });
    }

    if (isSafePublicUrl(settings.profileImage)) {
      const heroImg = document.querySelector<HTMLImageElement>('.hero-portrait-img');
      if (heroImg && (!heroImg.getAttribute('src') || heroImg.getAttribute('src') === '/images/aakash-das.webp')) {
        heroImg.src = settings.profileImage;
      }
    }

    if (isSafePublicUrl(settings.favicon) && settings.favicon !== '/favicon.svg') {
      document.querySelectorAll<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"], link[rel="shortcut icon"]').forEach((el) => {
        el.href = settings.favicon;
      });
    }

    if (Array.isArray(settings.socialLinks) && settings.socialLinks.length > 0) {
      const visibleLinks = settings.socialLinks.filter(
        (s: any) => s && s.visible !== false && isSafePublicUrl(s.url)
      );
      const footerSocial = document.querySelector<HTMLElement>('.footer-social-links');
      if (footerSocial && visibleLinks.length > 0) {
        footerSocial.innerHTML = visibleLinks
          .map((social: any) => {
            const label =
              String(social.platform || '').includes('X') || String(social.platform || '').includes('Twitter')
                ? 'X'
                : social.platform || social.label || 'Link';
            return `
              <a
                href="${escapeHtml(social.url)}"
                target="_blank"
                rel="noopener noreferrer"
                class="footer-social-link inline-flex items-center gap-1 min-h-[36px] text-[13px] font-normal text-[var(--ink-muted)] hover:text-[var(--ink-primary)] px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--bg-elevated)] transition-colors no-underline whitespace-nowrap"
                aria-label="${escapeHtml(social.platform)} (@${escapeHtml(social.handle || '')})"
              >
                <span>${escapeHtml(label)}</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-[var(--ink-muted)]"><path d="M7 7h10v10"></path><path d="M7 17 17 7"></path></svg>
              </a>
            `;
          })
          .join('');
      }
    }

    if (settings.phone) {
      const callBtn = document.querySelector<HTMLAnchorElement>('a[aria-label="Call me"]');
      if (callBtn) {
        callBtn.href = `tel:${String(settings.phone).replace(/\s+/g, '')}`;
      }
    }

    if (settings.whatsappNumber) {
      const waBtn = document.querySelector<HTMLAnchorElement>('a[aria-label="WhatsApp"]');
      if (waBtn) {
        const cleanWa = String(settings.whatsappNumber).includes('X')
          ? settings.whatsappNumber
          : String(settings.whatsappNumber).replace(/\D/g, '');
        waBtn.href = `https://wa.me/${cleanWa}`;
      }
    }
  } catch (err) {
    console.warn('[LiveSync] Error syncing global site settings:', err);
  }
}

export async function runLiveSync() {
  if (typeof window === 'undefined') return;

  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  if (pathname.startsWith('/admin')) {
    return;
  }

  const db = initClientFirestore();
  if (!db) return;

  const tasks: Promise<unknown>[] = [syncGlobalSiteSettings(db)];

  if (pathname === '/resources') {
    tasks.push(syncResourcesCatalog(db));
  } else if (pathname.startsWith('/resources/')) {
    const parts = pathname.split('/').filter(Boolean);
    const id = parts[1];
    if (id) tasks.push(syncResourceDetail(db, id));
  } else if (pathname === '/journal') {
    tasks.push(syncJournalCatalog(db));
  } else if (pathname.startsWith('/journal/')) {
    const parts = pathname.split('/').filter(Boolean);
    const slug = parts[1];
    if (slug) tasks.push(syncJournalDetail(db, slug));
  } else if (pathname === '/about') {
    tasks.push(syncAboutPage(db));
  } else if (pathname === '/') {
    tasks.push(syncHomepage(db));
  }

  await Promise.allSettled(tasks);
}
