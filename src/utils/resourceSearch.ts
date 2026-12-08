/**
 * Shared Resource Number Search & Lookup Helpers
 * Normalizes user queries (with or without leading zeros) and resolves published
 * resources using their real document identifier/route instead of assuming
 * display numbers equal Firestore document IDs.
 */

import { validateAndFormatResourceNumber } from './resourceValidation.ts';

export interface SearchableResourceEntry {
  id?: string;
  resourceNumber?: string | number | null;
  title?: string;
  slug?: string;
  published?: boolean;
  status?: string;
}

export interface NormalizedSearchNumber {
  valid: boolean;
  formatted?: string;
  numericValue?: number;
  error?: string;
}

export function normalizeResourceNumberString(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  const trimmed = String(raw).trim();
  if (!/^\d+$/.test(trimmed)) return trimmed;
  const num = parseInt(trimmed, 10);
  if (!Number.isFinite(num) || num <= 0) return trimmed;
  return String(num).length < 3 ? String(num).padStart(3, '0') : String(num);
}

export function normalizeSearchNumber(rawInput: string): NormalizedSearchNumber {
  const trimmed = String(rawInput ?? '').trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Please enter a resource number (e.g. 001).',
    };
  }

  // Strip excessive leading zeroes cleanly when validating integer bounds (e.g. "0006" -> "6" -> "006")
  if (!/^\d+$/.test(trimmed)) {
    return {
      valid: false,
      error: 'Resource numbers must be positive integers (1 or greater, e.g. 001).',
    };
  }

  const numericValue = parseInt(trimmed, 10);
  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    return {
      valid: false,
      error: 'Resource numbers must be positive integers (1 or greater, e.g. 001).',
    };
  }

  const canonicalRaw = String(numericValue);
  const validation = validateAndFormatResourceNumber(canonicalRaw);
  if (!validation.valid || !validation.resourceNumber) {
    return {
      valid: false,
      error: validation.error || 'Please enter a valid resource number (e.g. 001).',
    };
  }

  return {
    valid: true,
    formatted: validation.resourceNumber,
    numericValue,
  };
}

export function isPublishedResourceEntry(entry: SearchableResourceEntry | null | undefined): boolean {
  if (!entry || typeof entry !== 'object') return false;
  return (
    entry.published === true &&
    entry.status !== 'draft' &&
    entry.status !== 'archived'
  );
}

/**
 * Formats a resource identifier into a clean, canonical 2-digit+ sequence slug.
 * Examples:
 *   1 / '01' / '001'   -> '01'
 *   2 / '02' / '002'   -> '02'
 *   10 / '010'         -> '10'
 *   25 / '025'         -> '25'
 *   100                -> '100'
 */
export function formatResourceRouteSlug(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  const trimmed = String(raw).trim();
  if (!trimmed) return '';
  if (/^\d+$/.test(trimmed)) {
    const num = parseInt(trimmed, 10);
    if (Number.isFinite(num) && num > 0) {
      return String(num).padStart(2, '0');
    }
  }
  return trimmed.toLowerCase();
}

export function getResourcePublicUrl(entry: SearchableResourceEntry): string {
  const numericSlug = formatResourceRouteSlug(entry.resourceNumber);
  if (numericSlug && /^\d+$/.test(numericSlug)) {
    return `/resources/${numericSlug}`;
  }
  const fallbackId = entry.id ? String(entry.id).trim() : '';
  if (/^\d+$/.test(fallbackId)) {
    return `/resources/${formatResourceRouteSlug(fallbackId)}`;
  }
  const routeId = (numericSlug || fallbackId || '01').toLowerCase();
  return `/resources/${encodeURIComponent(routeId)}`;
}

export interface SearchableJournalEntry {
  id?: string;
  legacyId?: string | number | null;
  slug?: string;
  order?: number;
}

export function formatJournalRouteSlug(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  const trimmed = String(raw).trim();
  if (!trimmed) return '';
  if (/^\d+$/.test(trimmed)) {
    const num = parseInt(trimmed, 10);
    if (Number.isFinite(num) && num > 0) {
      return String(num).padStart(2, '0');
    }
  }
  return '';
}

export function getJournalPublicUrl(entry: SearchableJournalEntry): string {
  const numSlug =
    formatJournalRouteSlug(entry.legacyId) ||
    formatJournalRouteSlug(entry.id) ||
    (entry.order && entry.order > 0 ? formatJournalRouteSlug(entry.order) : '');
  if (numSlug) {
    return `/journal/${numSlug}`;
  }
  const slug = String(entry.slug || entry.id || '').trim().toLowerCase();
  return slug ? `/journal/${encodeURIComponent(slug)}` : '/journal';
}

export function findPublishedResourceByNumber<T extends SearchableResourceEntry>(
  resources: T[],
  rawInput: string
): { resource: T; url: string; formattedNumber: string } | null {
  const parsed = normalizeSearchNumber(rawInput);
  if (!parsed.valid || !parsed.formatted || !parsed.numericValue) {
    return null;
  }

  const publishedPool = resources.filter(isPublishedResourceEntry);

  // 1. Prefer exact padded string match
  let match = publishedPool.find(
    (item) => normalizeResourceNumberString(item.resourceNumber) === parsed.formatted
  );

  // 2. Fallback to numeric integer match (handles numeric Firestore fields or unpadded numbers)
  if (!match) {
    match = publishedPool.find((item) => {
      const rawNum = String(item.resourceNumber ?? '').trim();
      return /^\d+$/.test(rawNum) && parseInt(rawNum, 10) === parsed.numericValue;
    });
  }

  if (!match) return null;

  return {
    resource: match,
    url: getResourcePublicUrl(match),
    formattedNumber: normalizeResourceNumberString(match.resourceNumber) || parsed.formatted,
  };
}
