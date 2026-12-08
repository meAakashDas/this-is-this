import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  runTransaction,
} from 'firebase/firestore';
import { getFirebaseFirestore, tryGetFirebaseFirestore } from '../firebase/index.ts';
import { validateResource, validateResourceNumber } from './validation.ts';
import {
  removeUndefinedFields,
  sanitizeAssetUrl,
  clearLiveSyncCache,
  serializeBlocksForFirestore,
  restoreBlocksFromFirestore,
  serializeContentBlocksForFirestore,
  restoreContentBlocksFromFirestore,
  wrapNestedArraysForFirestore,
  unwrapNestedArraysFromFirestore,
  validateFirestoreDocumentPayload,
} from './sanitize.ts';
import { CmsError, CmsNotFoundError, CmsConflictError } from './errors.ts';
import type { ResourceDocument } from '../../types/cms/index.ts';
import snapshotData from '../../data/cms-snapshot.json' with { type: 'json' };
import { resourcesData } from '../../data/resources.ts';
import {
  legacyBlocksToBlockNote,
  blockNoteToHtml,
} from '../../utils/blockNoteMigration.ts';

const COLLECTION = 'resources';
const COUNTERS_COLLECTION = 'siteSettings';
const COUNTERS_DOC_ID = 'counters';

/**
 * Schema-aware sanitizer for Firestore Resource documents.
 * Preserves rich BlockNote structures (`blocknoteJson` & `contentJson`) and `contentBlocks`
 * tables as Firestore objects/arrays with zero nested arrays and zero `undefined` values,
 * then validates the final payload before writing to Firestore.
 */
function sanitizeForFirestore(obj: any, docId?: string): any {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj !== 'object') return obj;

  const cleaned = removeUndefinedFields(obj);
  const copy = Array.isArray(cleaned) ? [...cleaned] : { ...cleaned };

  if ('blocknoteJson' in copy && copy.blocknoteJson !== undefined) {
    copy.blocknoteJson = serializeBlocksForFirestore(copy.blocknoteJson);
  }

  if ('contentJson' in copy && copy.contentJson !== undefined) {
    copy.contentJson = serializeBlocksForFirestore(copy.contentJson);
  }

  if ('contentBlocks' in copy && Array.isArray(copy.contentBlocks)) {
    copy.contentBlocks = serializeContentBlocksForFirestore(copy.contentBlocks);
  }

  const finalPayload = removeUndefinedFields(wrapNestedArraysForFirestore(copy));
  validateFirestoreDocumentPayload(finalPayload, `resources/${docId || copy.id || copy.resourceNumber || 'unknown'}`);
  return finalPayload;
}

/**
 * Restores sanitized resource data from Firestore back into rich JavaScript structures.
 */
function restoreFromFirestore(docData: any): ResourceDocument {
  if (!docData) return docData;
  const copy = unwrapNestedArraysFromFirestore({ ...docData });

  if (copy.blocknoteJson !== undefined) {
    copy.blocknoteJson = restoreBlocksFromFirestore(copy.blocknoteJson);
  }

  if (copy.contentJson !== undefined) {
    copy.contentJson = restoreBlocksFromFirestore(copy.contentJson);
  }

  if (Array.isArray(copy.contentBlocks)) {
    copy.contentBlocks = restoreContentBlocksFromFirestore(copy.contentBlocks);
  }

  return copy as ResourceDocument;
}

/**
 * Returns baseline fallback resources from snapshot or static data.
 */
export function getBaselineFallbackResources(): ResourceDocument[] {
  if (
    snapshotData &&
    Array.isArray((snapshotData as any).resources) &&
    (snapshotData as any).resources.length > 0
  ) {
    return (snapshotData as any).resources.map((r: any) => restoreFromFirestore(r));
  }

  return resourcesData.map((res, index) => {
    const slug = res.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const cmsAttachments = (res.attachments || []).map((att, aIdx) => ({
      id: att.id,
      name: att.name,
      fileName: att.url.split('/').pop() || `${slug}-${att.id}`,
      format: att.format,
      fileSize: att.fileSize,
      url: att.url,
      fileExtension: att.url.split('.').pop() || 'pdf',
      isPreviewable: Boolean(att.isPreviewable),
      order: aIdx + 1,
      visible: true,
      uploadedAt: res.publishedAt,
    }));

    const bnBlocks = legacyBlocksToBlockNote(
      res.contentBlocks || [],
      res.summaryPoints || [],
      res.targetAudience || ''
    );
    const bnHtml = blockNoteToHtml(bnBlocks);

    return {
      id: res.resourceNumber,
      resourceNumber: res.resourceNumber,
      createdAt: res.publishedAt,
      updatedAt: res.updatedAt || res.publishedAt,
      updatedBy: 'seed-migration',
      title: res.title,
      slug,
      category: res.category,
      description: res.description,
      tags: res.tags,
      author: 'Aakash Das',
      language: 'English',
      published: res.published,
      status: res.published ? 'published' : 'draft',
      featured: index < 3,
      order: index + 1,
      publishedAt: res.publishedAt,
      downloadFormat: res.downloadFormat,
      fileSize: res.fileSize,
      downloadUrl: res.downloadUrl,
      pdfPreviewUrl: res.pdfPreviewUrl,
      docxUrl: res.docxUrl,
      cardActionLabel: 'Open',
      detailActionLabel: 'Download Resources',
      attachments: cmsAttachments,
      youtubeEmbed: res.youtubeEmbed,
      summaryPoints: res.summaryPoints || [],
      targetAudience: res.targetAudience || '',
      contentBlocks: res.contentBlocks || [],
      contentHtml: bnHtml,
      blocknoteJson: bnBlocks,
      blocknoteHtml: bnHtml,
      seo: {
        title: `Resource #${res.resourceNumber}: ${res.title} — Aakash Das`,
        description: res.description,
      },
    };
  });
}

function findFallbackResource(identifier: string): ResourceDocument | null {
  const all = getBaselineFallbackResources();
  const trimmed = identifier ? String(identifier).trim() : '';
  if (!trimmed) return null;
  const padded = trimmed.padStart(3, '0');
  return (
    all.find(
      (r) =>
        r.id === trimmed ||
        r.id === padded ||
        r.resourceNumber === trimmed ||
        r.resourceNumber === padded ||
        (r.slug && r.slug.toLowerCase() === trimmed.toLowerCase())
    ) || null
  );
}

/**
 * Retrieves all published resources for public viewing.
 * Ordered by permanent resourceNumber ascending.
 */
export async function getPublishedResources(): Promise<ResourceDocument[]> {
  const db = tryGetFirebaseFirestore();
  if (!db) {
    return getBaselineFallbackResources().filter((r) => r.published);
  }

  try {
    const colRef = collection(db, COLLECTION);
    const q = query(colRef, where('published', '==', true), orderBy('resourceNumber', 'asc'));
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((docSnap) => ({
        ...restoreFromFirestore(docSnap.data()),
        id: docSnap.id,
      }))
      .sort((a, b) => {
        const orderA = a.order && a.order > 0 ? a.order : 9999;
        const orderB = b.order && b.order > 0 ? b.order : 9999;
        if (orderA !== orderB) return orderA - orderB;
        return a.resourceNumber.localeCompare(b.resourceNumber, undefined, { numeric: true });
      });
  } catch (error) {
    console.warn('[CMS] Failed to fetch published resources from Firestore, using fallback:', error);
    return getBaselineFallbackResources().filter((r) => r.published);
  }
}

/**
 * Retrieves all resources (including drafts) for the administrator dashboard.
 */
export async function getAllResourcesForAdmin(): Promise<ResourceDocument[]> {
  const db = tryGetFirebaseFirestore();
  if (db) {
    try {
      const colRef = collection(db, COLLECTION);
      const q = query(colRef, orderBy('resourceNumber', 'asc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map((docSnap) => ({
        ...restoreFromFirestore(docSnap.data()),
        id: docSnap.id,
      }));
    } catch (error) {
      console.warn('[CMS] Failed to fetch resources from Firestore, falling back to baseline:', error);
      return getBaselineFallbackResources();
    }
  }

  return getBaselineFallbackResources();
}

/**
 * Retrieves a single resource by its permanent 3-digit number or canonical identifier.
 */
export async function getResourceByNumber(rawNumber: string): Promise<ResourceDocument | null> {
  const db = tryGetFirebaseFirestore();
  const trimmed = rawNumber ? String(rawNumber).trim() : '';
  if (!trimmed) return null;

  const valid = validateResourceNumber(trimmed);
  const num = valid.valid && valid.value ? valid.value : trimmed.padStart(3, '0');

  if (db) {
    try {
      // 1. Direct document lookup by number ID
      const docRef = doc(db, COLLECTION, num);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return { ...restoreFromFirestore(snap.data()), id: snap.id };
      }

      // 2. Direct document lookup by raw identifier (if different from padded)
      if (trimmed !== num) {
        const rawDocRef = doc(db, COLLECTION, trimmed);
        const rawSnap = await getDoc(rawDocRef);
        if (rawSnap.exists()) {
          return { ...restoreFromFirestore(rawSnap.data()), id: rawSnap.id };
        }
      }

      // 3. Query by resourceNumber field
      const colRef = collection(db, COLLECTION);
      const qNum = query(colRef, where('resourceNumber', '==', num));
      const qNumSnap = await getDocs(qNum);
      if (!qNumSnap.empty && qNumSnap.docs[0]) {
        const d = qNumSnap.docs[0];
        return { ...restoreFromFirestore(d.data()), id: d.id };
      }

      // 4. Query by id field
      const qId = query(colRef, where('id', '==', trimmed));
      const qIdSnap = await getDocs(qId);
      if (!qIdSnap.empty && qIdSnap.docs[0]) {
        const d = qIdSnap.docs[0];
        return { ...restoreFromFirestore(d.data()), id: d.id };
      }

      // 5. Query by slug
      const qSlug = query(colRef, where('slug', '==', trimmed.toLowerCase()));
      const qSlugSnap = await getDocs(qSlug);
      if (!qSlugSnap.empty && qSlugSnap.docs[0]) {
        const d = qSlugSnap.docs[0];
        return { ...restoreFromFirestore(d.data()), id: d.id };
      }

      // Record does not exist in Firestore
      return null;
    } catch (error: any) {
      if (error?.code !== 'permission-denied') {
        console.warn(`[CMS] Error fetching resource #${num} from Firestore:`, error);
      }
      return null;
    }
  }

  // Resilient fallback to local baseline/snapshot data only when Firestore is offline
  return findFallbackResource(num) || findFallbackResource(trimmed);
}

/**
 * Helper to get resource by ID (checks document ID directly, then delegates to getResourceByNumber).
 */
export async function getResourceById(id: string): Promise<ResourceDocument | null> {
  const db = tryGetFirebaseFirestore();
  const trimmed = id ? String(id).trim() : '';
  if (!trimmed) return null;

  if (db) {
    try {
      const docRef = doc(db, COLLECTION, trimmed);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return { ...restoreFromFirestore(snap.data()), id: snap.id };
      }
    } catch (error) {
      console.warn(`[CMS] Error fetching resource by ID "${trimmed}":`, error);
    }
  }

  return getResourceByNumber(trimmed);
}

/**
 * Generates an immutable internal Firestore document ID distinct from the editable display number.
 */
function generateImmutableResourceDocId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 7);
  return `res-${ts}-${rand}`;
}

/**
 * Reads the persisted monotonic resource sequence high-water mark from Firestore.
 */
export async function getResourceSequenceHighWaterMark(): Promise<number> {
  const db = tryGetFirebaseFirestore();
  if (!db) return 0;
  try {
    const snap = await getDoc(doc(db, COUNTERS_COLLECTION, COUNTERS_DOC_ID));
    if (snap.exists()) {
      const val = Number(snap.data()?.lastResourceNumber || 0);
      return Number.isFinite(val) && val > 0 ? val : 0;
    }
  } catch {
    // Non-fatal fallback to scanning existing records
  }
  return 0;
}

/**
 * Computes the next sequential positive integer resource number padded to at least 3 digits.
 * Never reuses numbers below the monotonic high-water mark even after deletion.
 */
export function getNextAvailableResourceNumber(
  resources: ResourceDocument[],
  minHighWaterMark: number = 0
): string {
  const used = new Set<number>();
  let maxNum = Number.isFinite(minHighWaterMark) && minHighWaterMark > 0 ? minHighWaterMark : 0;
  for (const r of resources) {
    const parsed = parseInt(String(r.resourceNumber || ''), 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      used.add(parsed);
      if (parsed > maxNum) maxNum = parsed;
    }
  }
  let candidate = maxNum + 1;
  while (used.has(candidate)) {
    candidate += 1;
  }
  return String(candidate).padStart(3, '0');
}

/**
 * Checks whether a display resourceNumber conflicts with any other resource in Firestore.
 */
async function assertUniqueResourceNumber(
  targetNumber: string,
  excludeDocId?: string,
  preloadedPool?: ResourceDocument[]
): Promise<void> {
  const targetInt = parseInt(targetNumber, 10);
  const all = preloadedPool || (await getAllResourcesForAdmin());
  const conflict = all.find((r) => {
    const rDocId = r.id || r.resourceNumber;
    if (excludeDocId && rDocId === excludeDocId) return false;
    return parseInt(String(r.resourceNumber || ''), 10) === targetInt || r.resourceNumber === targetNumber;
  });
  if (conflict) {
    throw new CmsConflictError(
      `Resource number NO. ${targetNumber} is already assigned to "${conflict.title}".`
    );
  }
}

/**
 * Creates a brand new resource document atomically using a Firestore transaction.
 * Uses a monotonic sequence counter (`siteSettings/counters.lastResourceNumber`) so
 * deleted resource numbers are never reused and concurrent creations serialize cleanly.
 */
export async function createResource(
  data: Omit<ResourceDocument, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  adminEmail: string = 'aakashdas.photo@gmail.com'
): Promise<ResourceDocument> {
  const db = getFirebaseFirestore();

  const existingAll = await getAllResourcesForAdmin();
  const rawInput = data.resourceNumber ? String(data.resourceNumber).trim() : '';
  let explicitNumber: string | null = null;

  if (rawInput) {
    const numValidation = validateResourceNumber(rawInput);
    if (!numValidation.valid || !numValidation.value) {
      throw new CmsError(
        numValidation.error || 'Resource number must be a positive integer.',
        'VALIDATION_ERROR'
      );
    }
    explicitNumber = numValidation.value;
    await assertUniqueResourceNumber(explicitNumber, undefined, existingAll);
  }

  let maxExistingInt = 0;
  const usedNumbers = new Set<number>();
  for (const r of existingAll) {
    const parsed = parseInt(String(r.resourceNumber || ''), 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      usedNumbers.add(parsed);
      if (parsed > maxExistingInt) maxExistingInt = parsed;
    }
  }

  // Never use the numeric display number as the immutable Firestore doc ID
  const explicitId = data.id && String(data.id).trim();
  const immutableDocId =
    explicitId && !/^\d+$/.test(explicitId) ? explicitId : generateImmutableResourceDocId();

  const countersRef = doc(db, COUNTERS_COLLECTION, COUNTERS_DOC_ID);
  const docRef = doc(db, COLLECTION, immutableDocId);

  try {
    const createdDoc = await runTransaction(db, async (tx) => {
      const counterSnap = await tx.get(countersRef);
      const currentHwm = counterSnap.exists()
        ? Math.max(0, Number(counterSnap.data()?.lastResourceNumber || 0))
        : 0;
      const baseHwm = Math.max(currentHwm, maxExistingInt);

      let assignedInt: number;
      if (explicitNumber) {
        assignedInt = parseInt(explicitNumber, 10);
      } else {
        assignedInt = baseHwm + 1;
        while (usedNumbers.has(assignedInt)) {
          assignedInt += 1;
        }
      }

      const assignedNumber =
        String(assignedInt).length < 3 ? String(assignedInt).padStart(3, '0') : String(assignedInt);
      const nextHwm = Math.max(baseHwm, assignedInt);

      const baseSlug = (data.slug || `resource-${assignedNumber}`).trim().toLowerCase();
      const slugConflict = existingAll.some(
        (r) => (r.slug || '').toLowerCase() === baseSlug && (r.id || r.resourceNumber) !== immutableDocId
      );
      const resolvedSlug = slugConflict ? `${baseSlug}-${assignedNumber}` : baseSlug;

      const now = new Date().toISOString();
      const fullDoc: ResourceDocument = {
        ...data,
        id: immutableDocId,
        resourceNumber: assignedNumber,
        slug: resolvedSlug,
        coverImage: sanitizeAssetUrl(data.coverImage, '') || undefined,
        downloadUrl: sanitizeAssetUrl(data.downloadUrl, '') || undefined,
        pdfPreviewUrl: sanitizeAssetUrl(data.pdfPreviewUrl, '') || undefined,
        docxUrl: sanitizeAssetUrl(data.docxUrl, '') || undefined,
        attachments: (data.attachments || []).filter((a) => !a.url?.trim().toLowerCase().startsWith('blob:')),
        createdAt: now,
        updatedAt: now,
        updatedBy: adminEmail,
      };

      const validated = validateResource(fullDoc);
      tx.set(docRef, sanitizeForFirestore(validated, immutableDocId));
      tx.set(
        countersRef,
        {
          lastResourceNumber: nextHwm,
          updatedAt: now,
        },
        { merge: true }
      );
      return validated;
    });

    // Post-write concurrent duplicate guard for explicit manual numbers across clients
    const dupQuery = query(
      collection(db, COLLECTION),
      where('resourceNumber', '==', createdDoc.resourceNumber)
    );
    const dupSnap = await getDocs(dupQuery);
    if (dupSnap.size > 1) {
      const sorted = [...dupSnap.docs].sort((a, b) => {
        const ca = String(a.data()?.createdAt || '');
        const cb = String(b.data()?.createdAt || '');
        if (ca !== cb) return ca.localeCompare(cb);
        return a.id.localeCompare(b.id);
      });
      if (sorted[0]?.id !== immutableDocId) {
        await deleteDoc(docRef).catch(() => {});
        throw new CmsConflictError(
          `Resource number NO. ${createdDoc.resourceNumber} was claimed concurrently by another session. Please try again.`
        );
      }
    }

    clearLiveSyncCache('resources');
    return createdDoc;
  } catch (error) {
    if (error instanceof CmsConflictError || error instanceof CmsError) throw error;
    const msg = error instanceof Error ? error.message : String(error);
    throw new CmsError(`Failed to create resource: ${msg}`, 'WRITE_FAILED');
  }
}

/**
 * Updates an existing resource document.
 * Preserves the canonical Firestore document ID & public URL even when display resourceNumber changes.
 * Supports optional optimistic concurrency guard via `options.expectedUpdatedAt`.
 */
export async function updateResource(
  rawIdentifier: string,
  data: Partial<ResourceDocument>,
  adminEmail: string = 'aakashdas.photo@gmail.com',
  options?: { expectedUpdatedAt?: string }
): Promise<ResourceDocument> {
  const db = getFirebaseFirestore();

  const trimmedId = rawIdentifier ? String(rawIdentifier).trim() : '';
  if (!trimmedId) {
    throw new CmsError('Resource identifier is required for update.', 'VALIDATION_ERROR');
  }

  // Resilient lookup by canonical doc ID first, then by display resourceNumber
  const existing = (await getResourceById(trimmedId)) || (await getResourceByNumber(trimmedId));
  if (!existing) {
    throw new CmsNotFoundError('Resource', trimmedId);
  }

  // Optimistic concurrency guard: prevent stale tab overwrites
  if (
    options?.expectedUpdatedAt &&
    existing.updatedAt &&
    existing.updatedAt !== options.expectedUpdatedAt
  ) {
    throw new CmsConflictError(
      `Resource #${existing.resourceNumber} was updated in another session (${existing.updatedAt}). Reload before saving to avoid overwriting newer edits.`
    );
  }

  // Canonical document ID stays immutable forever (preserves URLs & bookmarks)
  const canonicalDocId = existing.id || existing.resourceNumber || trimmedId;

  // Permanent sequence number remains immutable once created so public URLs never break on edit
  const targetResourceNumber = existing.resourceNumber;

  const now = new Date().toISOString();
  const rawAttachments = data.attachments !== undefined ? data.attachments : (existing.attachments || []);
  const merged: ResourceDocument = {
    ...existing,
    ...data,
    id: canonicalDocId,
    resourceNumber: targetResourceNumber,
    coverImage: sanitizeAssetUrl(
      'coverImage' in data ? data.coverImage : existing.coverImage,
      ''
    ) || undefined,
    downloadUrl: sanitizeAssetUrl(
      'downloadUrl' in data ? data.downloadUrl : existing.downloadUrl,
      ''
    ) || undefined,
    pdfPreviewUrl: sanitizeAssetUrl(
      'pdfPreviewUrl' in data ? data.pdfPreviewUrl : existing.pdfPreviewUrl,
      ''
    ) || undefined,
    docxUrl: sanitizeAssetUrl(
      'docxUrl' in data ? data.docxUrl : existing.docxUrl,
      ''
    ) || undefined,
    attachments: rawAttachments.filter((a) => !a.url?.trim().toLowerCase().startsWith('blob:')),
    blocknoteJson: data.blocknoteJson !== undefined ? data.blocknoteJson : existing.blocknoteJson,
    blocknoteHtml: data.blocknoteHtml !== undefined ? data.blocknoteHtml : existing.blocknoteHtml,
    contentHtml: data.contentHtml !== undefined ? data.contentHtml : existing.contentHtml,
    contentBlocks: data.contentBlocks !== undefined ? data.contentBlocks : (existing.contentBlocks || []),
    seo: data.seo !== undefined ? { ...(existing.seo || {}), ...data.seo } : existing.seo,
    updatedAt: now,
    updatedBy: adminEmail,
  };

  const validated = validateResource(merged);

  try {
    const docRef = doc(db, COLLECTION, canonicalDocId);
    // Write full sanitized document (since `merged` already preserves `existing` fields)
    // so removed fields like cleared pdfPreviewUrl/docxUrl are actually deleted in Firestore.
    await setDoc(docRef, sanitizeForFirestore(validated, canonicalDocId));

    clearLiveSyncCache('resources');
    return validated;
  } catch (error) {
    if (error instanceof CmsConflictError) throw error;
    const msg = error instanceof Error ? error.message : String(error);
    throw new CmsError(`Failed to update resource #${canonicalDocId}: ${msg}`, 'WRITE_FAILED');
  }
}

/**
 * Sets the publication status of a resource (draft vs published vs archived).
 */
export async function setResourcePublishStatus(
  rawIdentifier: string,
  published: boolean,
  adminEmail: string = 'aakashdas.photo@gmail.com'
): Promise<ResourceDocument> {
  return updateResource(
    rawIdentifier,
    {
      published,
      status: published ? 'published' : 'draft',
    },
    adminEmail
  );
}

/**
 * Publishes a resource publicly.
 */
export async function publishResource(
  rawIdentifier: string,
  adminEmail: string = 'aakashdas.photo@gmail.com'
): Promise<ResourceDocument> {
  return updateResource(
    rawIdentifier,
    {
      published: true,
      status: 'published',
      publishedAt: new Date().toISOString().split('T')[0],
    },
    adminEmail
  );
}

/**
 * Unpublishes a resource back to draft status without deleting data.
 */
export async function unpublishResource(
  rawIdentifier: string,
  adminEmail: string = 'aakashdas.photo@gmail.com'
): Promise<ResourceDocument> {
  return updateResource(
    rawIdentifier,
    {
      published: false,
      status: 'draft',
    },
    adminEmail
  );
}

/**
 * Archives a resource.
 */
export async function archiveResource(
  rawIdentifier: string,
  adminEmail: string = 'aakashdas.photo@gmail.com'
): Promise<ResourceDocument> {
  return updateResource(
    rawIdentifier,
    {
      published: false,
      status: 'archived',
    },
    adminEmail
  );
}

/**
 * Duplicates an existing resource into a new draft with a distinct resource number.
 */
export async function duplicateResource(
  sourceNumber: string,
  newNumber: string,
  newTitle?: string,
  adminEmail: string = 'aakashdas.photo@gmail.com'
): Promise<ResourceDocument> {
  const source = await getResourceByNumber(sourceNumber);
  if (!source) {
    throw new CmsNotFoundError('Resource', sourceNumber);
  }

  const existingTarget = await getResourceByNumber(newNumber);
  if (existingTarget) {
    throw new CmsConflictError(`Target resource number #${newNumber} already exists.`);
  }

  const title = newTitle || `${source.title} (Copy)`;
  const slug = `${source.slug}-copy`;

  const clonedData: Omit<ResourceDocument, 'id' | 'createdAt' | 'updatedAt'> = {
    ...source,
    resourceNumber: newNumber,
    title,
    slug,
    published: false,
    status: 'draft',
    publishedAt: new Date().toISOString().split('T')[0],
  };

  return createResource(clonedData, adminEmail);
}

/**
 * Deletes a resource document permanently.
 */
export async function deleteResource(rawIdentifier: string): Promise<void> {
  const db = getFirebaseFirestore();

  const trimmedId = rawIdentifier ? String(rawIdentifier).trim() : '';
  if (!trimmedId) {
    throw new CmsError('Resource identifier is required for delete.', 'VALIDATION_ERROR');
  }

  const existing = (await getResourceById(trimmedId)) || (await getResourceByNumber(trimmedId));
  const targetDocId = existing?.id || trimmedId;

  try {
    const docRef = doc(db, COLLECTION, targetDocId);
    await deleteDoc(docRef);

    // Invalidate client-side live sync cache
    clearLiveSyncCache('resources');
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    throw new CmsError(`Failed to delete resource #${targetDocId}: ${msg}`, 'DELETE_FAILED');
  }
}
