/**
 * Unified Build-Time Content Loader for Astro SSG
 *
 * Consumes the validated build snapshot from `src/data/cms-snapshot.json`
 * with resilient fallback to local source files.
 * Provides typed, clean getters for all public Astro pages.
 */

import snapshotData from '../../data/cms-snapshot.json' with { type: 'json' };
import { siteConfig as defaultSiteConfig } from '../../data/siteConfig.ts';
import {
  resourcesData as defaultResourcesData,
  getAllPublishedResources as defaultGetAllPublishedResources,
  getPublishedResourceByNumber as defaultGetPublishedResourceByNumber,
} from '../../data/resources.ts';
import {
  sampleJournalEntries as defaultSampleJournalEntries,
  getAllJournalArticles as defaultGetAllJournalArticles,
  getJournalArticleBySlug as defaultGetJournalArticleBySlug,
  type JournalEntry,
} from '../../data/journal.ts';
import {
  formatResourceRouteSlug,
  formatJournalRouteSlug,
} from '../../utils/resourceSearch.ts';
import type { Resource } from '../../types/index.ts';
import type {
  HomePageDocument,
  AboutPageDocument,
  SiteSettingsDocument,
  ResourceDocument,
  JournalDocument,
} from '../../types/cms/index.ts';

interface SnapshotMeta {
  version: string;
  generatedAt: string;
  source: string;
  buildEnvironment: string;
  resourceCount: number;
  publishedResourceCount: number;
  journalCount: number;
  publishedJournalCount: number;
}

interface CmsSnapshot {
  _meta?: SnapshotMeta;
  siteSettings?: SiteSettingsDocument;
  homePage?: HomePageDocument;
  aboutPage?: AboutPageDocument;
  resources?: ResourceDocument[];
  journals?: JournalDocument[];
}

const snapshot = (snapshotData || {}) as CmsSnapshot;

/**
 * Returns snapshot build metadata.
 */
export function getPublishingMeta(): SnapshotMeta {
  return (
    snapshot._meta || {
      version: '1.0.0',
      generatedAt: new Date().toISOString(),
      source: 'fallback',
      buildEnvironment: 'production',
      resourceCount: defaultResourcesData.length,
      publishedResourceCount: defaultGetAllPublishedResources().length,
      journalCount: defaultSampleJournalEntries.length,
      publishedJournalCount: defaultGetAllJournalArticles().length,
    }
  );
}

/**
 * Resolves a publicly shareable absolute HTTPS image URL for Open Graph / Twitter
 * social cards, strictly rejecting Base64 `data:` URIs, `blob:` URLs, and unsafe schemes.
 */
export function resolvePublicOgImageUrl(
  candidates: Array<string | undefined | null>,
  siteUrl?: string
): string {
  let baseUrl: URL;
  try {
    baseUrl = new URL(siteUrl || defaultSiteConfig.url);
  } catch {
    baseUrl = new URL('https://aakashdas.live');
  }

  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const trimmed = candidate.trim();
    if (!trimmed) continue;
    if (/^(data|blob|javascript|vbscript):/i.test(trimmed)) continue;

    if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
      return new URL(trimmed, baseUrl).toString();
    }

    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
    } catch {
      // Ignore malformed candidate and try next fallback
    }
  }

  return new URL('/images/aakash-das.webp', baseUrl).toString();
}

/**
 * Returns merged site settings and identity configuration.
 */
export function getPublicSiteConfig() {
  const settings = snapshot.siteSettings;
  if (!settings) {
    return {
      ...defaultSiteConfig,
      ogImage: '/images/aakash-das.webp',
    };
  }

  const canonicalBaseUrl = settings.seo?.canonicalUrl || defaultSiteConfig.url;

  return {
    name: settings.fullName || defaultSiteConfig.name,
    title: settings.websiteTitle || defaultSiteConfig.title,
    description: settings.shortDescription || defaultSiteConfig.description,
    tagline: settings.tagline || defaultSiteConfig.tagline,
    positioning: settings.positioning || defaultSiteConfig.positioning,
    identity: settings.identity || defaultSiteConfig.identity,
    location: settings.location || defaultSiteConfig.location,
    email: settings.email || defaultSiteConfig.email,
    phone: settings.phone || defaultSiteConfig.phone,
    whatsappNumber: settings.whatsappNumber || defaultSiteConfig.whatsappNumber,
    url: canonicalBaseUrl,
    profileImage: (!settings.profileImage || settings.profileImage.startsWith('blob:'))
      ? '/images/aakash-das.webp'
      : settings.profileImage,
    ogImage: resolvePublicOgImageUrl(
      [settings.seo?.ogImage, settings.profileImage, '/images/aakash-das.webp'],
      canonicalBaseUrl
    ),
    favicon: settings.favicon || '/favicon.svg',
    socialLinks: (settings.socialLinks && settings.socialLinks.length > 0)
      ? settings.socialLinks.filter((s) => s.visible !== false)
      : defaultSiteConfig.socialLinks,
    navItems: (settings.navItems && settings.navItems.length > 0)
      ? settings.navItems.filter((n) => n.visible !== false)
      : defaultSiteConfig.navItems,
  };
}

/**
 * Returns homepage content and section layout.
 */
export function getPublicHomePage(): HomePageDocument {
  if (snapshot.homePage && snapshot.homePage.heroHeadline) {
    const hp = { ...snapshot.homePage };
    if (!hp.heroPhotoUrl || hp.heroPhotoUrl.startsWith('blob:')) {
      hp.heroPhotoUrl = (snapshot.siteSettings?.profileImage && !snapshot.siteSettings.profileImage.startsWith('blob:'))
        ? snapshot.siteSettings.profileImage
        : '/images/aakash-das.webp';
    }
    return hp;
  }

  return {
    id: 'home',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: new Date().toISOString(),
    heroHeadline: "I'm Aakash Das.",
    heroRolePrefix: 'Founder of',
    heroRoleBrand: 'RisePaisa',
    heroRoleUrl: 'https://risepaisa.com',
    heroTagline: 'I love learning, building, and sharing.',
    heroPhotoUrl: '/images/aakash-das.webp',
    heroPhotoAlt: 'Aakash Das',
    primaryCta: {
      text: 'Explore free resources',
      url: '/resources',
      visible: true,
    },
    secondaryCta: {
      text: 'About me',
      url: '/about',
      visible: true,
    },
    sections: {
      hero: { visible: true, order: 0 },
      finder: {
        visible: true,
        heading: 'Find Resources',
        placeholder: 'Enter resource number',
        buttonLabel: 'Find',
        order: 1,
      },
      featuredResources: {
        visible: true,
        heading: 'Free Resources',
        count: 3,
        customResourceIds: ['001', '002', '003'],
        order: 2,
      },
      journal: {
        visible: true,
        heading: 'Journal',
        description:
          'Essays, research notes, and reflections on finance, technology, and building in Nepal.',
        ctaText: 'Read articles',
        ctaUrl: '/journal',
        order: 3,
      },
      contact: {
        visible: true,
        heading: 'Get in Touch',
        description:
          'Feel free to reach out directly via email or connect on social platforms.',
        showEmail: true,
        showSocial: true,
        order: 4,
      },
    },
    sectionOrder: ['finder', 'featuredResources', 'journal', 'contact'],
    seo: {},
  };
}

/**
 * Returns About page content and section layout.
 */
export function getPublicAboutPage(): AboutPageDocument {
  if (snapshot.aboutPage && snapshot.aboutPage.title) {
    return snapshot.aboutPage;
  }

  return {
    id: 'about',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: new Date().toISOString(),
    title: 'About Aakash Das',
    introParagraphs: [
      "I'm Aakash Das, a Nepal-based finance educator, content creator, and founder of RisePaisa. I work at the intersection of finance, technology, and education, making complex financial topics easier to understand through practical content and digital learning resources.",
      "My work focuses on Nepal's financial system, including personal finance, banking, taxation, fintech, financial literacy, and the stock market. Through RisePaisa, I aim to make reliable financial knowledge more accessible and help students, young professionals, and everyday learners make better-informed financial decisions.",
      "Alongside my work in finance education, I'm studying Information Technology and exploring how technology can improve the way people learn, access information, and manage their finances.",
    ],
    workEntries: [
      {
        id: 'work-1',
        order: 1,
        index: '01',
        name: 'RisePaisa',
        desc: 'Building a Nepal-focused financial education platform that makes personal finance, banking, taxation, fintech, and investment concepts easier to understand through educational content, practical resources, and digital learning tools.',
        link: {
          text: 'Visit RisePaisa',
          url: 'https://risepaisa.com',
          isExternal: true,
        },
      },
      {
        id: 'work-2',
        order: 2,
        index: '02',
        name: 'riseNEPSE',
        desc: "Creating educational content focused on Nepal's stock market, NEPSE, fundamental and technical analysis, and investment knowledge to make stock market education more accessible.",
      },
      {
        id: 'work-3',
        order: 3,
        index: '03',
        name: 'Finance Education & Content',
        desc: "Creating educational videos, research-based explanations, and practical digital resources covering Nepal's financial system, personal finance, and technology.",
        link: {
          text: 'Explore Resources',
          url: '/resources',
          isExternal: false,
        },
      },
    ],
    mediaEntries: [
      {
        id: 'media-1',
        order: 1,
        show: 'The Amit Show',
        role: 'Podcast Guest',
        format: 'Featured Interview',
        desc: 'A conversation about building RisePaisa, content creation, audience growth, and my journey as a young entrepreneur and finance educator.',
        url: 'https://youtube.com',
      },
    ],
    educationEntries: [
      {
        id: 'edu-1',
        order: 1,
        index: '01',
        title: 'Information Technology',
        degree: 'BSc (Hons) Information Technology',
        institution: 'Coventry University | Via Softwarica College of IT & E-Commerce',
        period: '2025–2028',
        status: 'Currently pursuing',
      },
      {
        id: 'edu-2',
        order: 2,
        index: '02',
        title: 'Chartered Accountancy',
        desc: 'Previously pursued Chartered Accountancy studies through ICAI, 2024–2025. Later transitioned towards Information Technology.',
      },
    ],
    experienceEntries: [],
    contact: {
      visible: true,
      showEmail: true,
      showSocial: true,
    },
    sectionOrder: ['about-intro', 'work', 'media', 'education', 'contact'],
    sectionVisibility: {
      'about-intro': true,
      work: true,
      media: true,
      education: true,
      contact: true,
    },
    seo: {},
  };
}

/**
 * Maps CMS ResourceDocument to public Resource format.
 */
function mapDocToResource(doc: ResourceDocument): Resource {
  return {
    id: doc.id || doc.resourceNumber,
    resourceNumber: doc.resourceNumber,
    slug: doc.slug,
    title: doc.title,
    category: doc.category,
    subcategory: doc.subcategory,
    coverImage: doc.coverImage && !doc.coverImage.startsWith('blob:') ? doc.coverImage : undefined,
    thumbnailAlt: doc.thumbnailAlt,
    publishedAt: doc.publishedAt,
    updatedAt: doc.updatedAtDate,
    published: doc.published,
    featured: doc.featured,
    order: doc.order,
    downloadFormat: doc.downloadFormat,
    fileSize: doc.fileSize,
    downloadUrl: doc.downloadUrl && !doc.downloadUrl.startsWith('blob:') ? doc.downloadUrl : undefined,
    pdfPreviewUrl: doc.pdfPreviewUrl && !doc.pdfPreviewUrl.startsWith('blob:') ? doc.pdfPreviewUrl : undefined,
    docxUrl: doc.docxUrl && !doc.docxUrl.startsWith('blob:') ? doc.docxUrl : undefined,
    contentVersion: doc.contentVersion,
    generatedPdf: doc.generatedPdf && !doc.generatedPdf.url?.startsWith('blob:') ? doc.generatedPdf : undefined,
    generatedDocx: doc.generatedDocx && !doc.generatedDocx.url?.startsWith('blob:') ? doc.generatedDocx : undefined,
    lastGeneratedAt: doc.lastGeneratedAt,
    attachments: (doc.attachments || [])
      .filter((att) => att.visible !== false && att.url && !att.url.startsWith('blob:'))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((att) => ({
        id: att.id,
        name: att.name,
        fileName: att.fileName,
        format: att.format,
        fileSize: att.fileSize,
        fileExtension: att.fileExtension,
        description: att.description,
        url: att.url,
        isPreviewable: att.isPreviewable,
        visible: att.visible,
      })),
    externalLinks: (doc.externalLinks || []).filter(
      (link) => link.url && !link.url.startsWith('blob:')
    ),
    youtubeEmbed: doc.youtubeEmbed,
    description: doc.description,
    shortDescription: doc.shortDescription,
    fullDescription: doc.fullDescription,
    tags: doc.tags || [],
    summaryPoints: doc.summaryPoints || [],
    targetAudience: doc.targetAudience,
    contentHtml: doc.contentHtml,
    contentJson: doc.contentJson,
    blocknoteJson: doc.blocknoteJson,
    blocknoteHtml: doc.blocknoteHtml,
    contentBlocks: doc.contentBlocks as any,
  };
}

/**
 * Returns all published resources, sorted by custom order (when > 0) then resource number.
 */
export function getPublicResources(): Resource[] {
  if (snapshot.resources && snapshot.resources.length > 0) {
    return snapshot.resources
      .filter((r) => r.published && r.status !== 'draft' && r.status !== 'archived')
      .map(mapDocToResource)
      .sort((a, b) => {
        const orderA = a.order && a.order > 0 ? a.order : 9999;
        const orderB = b.order && b.order > 0 ? b.order : 9999;
        if (orderA !== orderB) return orderA - orderB;
        return a.resourceNumber.localeCompare(b.resourceNumber, undefined, {
          numeric: true,
        });
      });
  }
  return defaultGetAllPublishedResources();
}

export function getPublicResourceCanonicalSlug(res: Pick<Resource, 'resourceNumber' | 'id'>): string {
  return (
    formatResourceRouteSlug(res.resourceNumber) ||
    formatResourceRouteSlug(res.id) ||
    '01'
  );
}

/**
 * Resolves a published resource by canonical slug, display number, legacy doc ID, or title slug
 * (e.g. "01", "1", "001", "res-...").
 */
export function getPublicResourceByNumber(numberOrId: string): Resource | undefined {
  if (snapshot.resources && snapshot.resources.length > 0) {
    const raw = String(numberOrId || '').trim();
    const padded3 = /^\d+$/.test(raw) && raw.length < 3 ? raw.padStart(3, '0') : raw;
    const slug2 = formatResourceRouteSlug(raw);
    const numericTarget = /^\d+$/.test(raw) ? parseInt(raw, 10) : NaN;

    const found = snapshot.resources.find((r) => {
      if (!r.published || r.status === 'draft' || r.status === 'archived') return false;
      if (r.id === raw || r.resourceNumber === raw || r.resourceNumber === padded3) return true;
      if (slug2 && formatResourceRouteSlug(r.resourceNumber) === slug2) return true;
      if (r.slug && r.slug.toLowerCase() === raw.toLowerCase()) return true;
      if (!Number.isNaN(numericTarget)) {
        const parsed = parseInt(String(r.resourceNumber || ''), 10);
        if (!Number.isNaN(parsed) && parsed === numericTarget) return true;
      }
      return false;
    });
    return found ? mapDocToResource(found) : undefined;
  }
  return defaultGetPublishedResourceByNumber(numberOrId);
}

/**
 * Returns canonical resource routes + legacy alias slugs (e.g. "001", "res-...") for static generation.
 */
export function getAllPublicResourceRouteEntries(): Array<{
  routeId: string;
  canonicalSlug: string;
  isCanonical: boolean;
}> {
  const entries = new Map<string, { routeId: string; canonicalSlug: string; isCanonical: boolean }>();

  for (const r of getPublicResources()) {
    const canonicalSlug = getPublicResourceCanonicalSlug(r);
    entries.set(canonicalSlug, {
      routeId: canonicalSlug,
      canonicalSlug,
      isCanonical: true,
    });

    if (r.resourceNumber && r.resourceNumber !== canonicalSlug && !entries.has(r.resourceNumber)) {
      entries.set(r.resourceNumber, {
        routeId: r.resourceNumber,
        canonicalSlug,
        isCanonical: false,
      });
    }
    if (r.id && r.id !== canonicalSlug && !entries.has(r.id)) {
      entries.set(r.id, {
        routeId: r.id,
        canonicalSlug,
        isCanonical: false,
      });
    }
  }

  return Array.from(entries.values());
}

/**
 * Returns list of published canonical route slugs for sitemap & static path generation.
 */
export function getAllPublicResourceNumbers(): string[] {
  return getPublicResources().map((r) => getPublicResourceCanonicalSlug(r));
}

/**
 * Returns adjacent published resources (previous and next) in catalog order.
 */
export function getAdjacentPublicResources(currentNumberOrId: string): {
  prev?: Resource;
  next?: Resource;
} {
  const published = getPublicResources();
  const raw = String(currentNumberOrId || '').trim();
  const padded = /^\d+$/.test(raw) && raw.length < 3 ? raw.padStart(3, '0') : raw;
  const slug2 = formatResourceRouteSlug(raw);
  const numericTarget = /^\d+$/.test(raw) ? parseInt(raw, 10) : NaN;

  const currentIndex = published.findIndex((r) => {
    if (r.id === raw || r.resourceNumber === raw || r.resourceNumber === padded) return true;
    if (slug2 && formatResourceRouteSlug(r.resourceNumber) === slug2) return true;
    if (!Number.isNaN(numericTarget)) {
      const parsed = parseInt(String(r.resourceNumber || ''), 10);
      if (!Number.isNaN(parsed) && parsed === numericTarget) return true;
    }
    return false;
  });

  if (currentIndex === -1) {
    return { prev: undefined, next: undefined };
  }

  return {
    prev: currentIndex > 0 ? published[currentIndex - 1] : undefined,
    next:
      currentIndex < published.length - 1
        ? published[currentIndex + 1]
        : undefined,
  };
}

/**
 * Maps CMS JournalDocument to public JournalEntry format with permanent sequential ID ("01", "02", ...).
 */
function mapDocToJournalEntry(doc: JournalDocument, fallbackIndex?: number): JournalEntry {
  const hasRichEditorHtml =
    !(doc.content?.sections?.length) ||
    (doc.updatedBy === 'aakashdas.photo@gmail.com' &&
      Boolean(doc.blocknoteHtml || doc.contentHtml));

  const resolvedNumber =
    formatJournalRouteSlug(doc.legacyId) ||
    (doc.order && doc.order > 0 ? formatJournalRouteSlug(doc.order) : '') ||
    (fallbackIndex !== undefined ? formatJournalRouteSlug(fallbackIndex + 1) : '') ||
    '01';

  return {
    id: resolvedNumber,
    slug: doc.slug,
    title: doc.title,
    category: doc.category,
    excerpt: doc.excerpt,
    publishedAt: doc.publishedAt,
    readTime: doc.readTime,
    isSample: doc.isSample ?? false,
    ...(hasRichEditorHtml ? { contentHtml: doc.blocknoteHtml || doc.contentHtml } : {}),
    content: {
      lead: doc.content?.lead || doc.excerpt,
      sections: (doc.content?.sections || []).map((sec) => ({
        heading: sec.heading,
        paragraphs: sec.paragraphs,
        quote: sec.quote,
      })),
    },
  };
}

export function getPublicJournalCanonicalSlug(article: Pick<JournalEntry, 'id' | 'slug'>): string {
  return formatJournalRouteSlug(article.id) || article.slug;
}

/**
 * Returns all published journal articles, sorted by order or publishedAt.
 */
export function getPublicJournalArticles(): JournalEntry[] {
  if (snapshot.journals && snapshot.journals.length > 0) {
    return snapshot.journals
      .filter((j) => j.published && j.status !== 'draft')
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
      .map((doc, idx) => mapDocToJournalEntry(doc, idx));
  }
  return defaultGetAllJournalArticles();
}

/**
 * Resolves a published journal article by canonical number ("01", "1"), legacyId, or slug.
 */
export function getPublicJournalArticleBySlug(slugOrNumber: string): JournalEntry | undefined {
  const raw = String(slugOrNumber || '').trim();
  if (!raw) return undefined;
  const numSlug = formatJournalRouteSlug(raw);
  const articles = getPublicJournalArticles();
  return (
    articles.find(
      (a) =>
        (numSlug && a.id === numSlug) ||
        a.id === raw ||
        a.slug.toLowerCase() === raw.toLowerCase()
    ) || defaultGetJournalArticleBySlug(raw)
  );
}

/**
 * Returns canonical journal routes ("01", "02", ...) + legacy slug redirects.
 */
export function getAllPublicJournalRouteEntries(): Array<{
  routeId: string;
  canonicalSlug: string;
  isCanonical: boolean;
}> {
  const entries = new Map<string, { routeId: string; canonicalSlug: string; isCanonical: boolean }>();
  for (const a of getPublicJournalArticles()) {
    const canonicalSlug = getPublicJournalCanonicalSlug(a);
    entries.set(canonicalSlug, {
      routeId: canonicalSlug,
      canonicalSlug,
      isCanonical: true,
    });
    if (a.slug && a.slug !== canonicalSlug && !entries.has(a.slug)) {
      entries.set(a.slug, {
        routeId: a.slug,
        canonicalSlug,
        isCanonical: false,
      });
    }
  }
  return Array.from(entries.values());
}

/**
 * Returns list of canonical journal route numbers ("01", "02", ...) for static path generation.
 */
export function getAllPublicJournalSlugs(): string[] {
  return getPublicJournalArticles().map((a) => getPublicJournalCanonicalSlug(a));
}

/**
 * Returns adjacent published journal articles.
 */
export function getAdjacentPublicJournalArticles(slugOrNumber: string): {
  prev?: JournalEntry;
  next?: JournalEntry;
} {
  const articles = getPublicJournalArticles();
  const raw = String(slugOrNumber || '').trim();
  const numSlug = formatJournalRouteSlug(raw);
  const index = articles.findIndex(
    (a) =>
      (numSlug && a.id === numSlug) ||
      a.id === raw ||
      a.slug.toLowerCase() === raw.toLowerCase()
  );
  if (index === -1) return { prev: undefined, next: undefined };

  return {
    prev: index > 0 ? articles[index - 1] : undefined,
    next: index < articles.length - 1 ? articles[index + 1] : undefined,
  };
}
