import React, { Suspense, lazy, useState, useCallback, useRef } from 'react';
import {
  ArrowLeft,
  Save,
  Send,
  FileText,
  UploadCloud,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { GlassButton } from '../../liquid-glass/glass-button';
import { AttachmentManager, cleanupObsoleteAttachmentBinary } from './AttachmentManager.tsx';
import {
  legacyBlocksToBlockNote,
  blockNoteToHtml,
  blockNoteToContentBlocks,
} from '../../../utils/blockNoteMigration.ts';
import { sanitizeAssetUrl } from '../../../lib/cms/sanitize.ts';
import { isMeaningfulDescription } from '../../../utils/documentExport.ts';
import { validateAndFormatResourceNumber } from '../../../utils/resourceValidation.ts';
import { getResourcePublicUrl } from '../../../utils/resourceSearch.ts';

const BlockNoteEditor = lazy(() =>
  import('./BlockNoteEditor.tsx').then((m) => ({ default: m.BlockNoteEditor }))
);
import type {
  ResourceDocument,
  CmsAttachment,
  ResourceStatus,
} from '../../../types/cms/resource.ts';

interface ResourceEditorProps {
  initialResource?: Partial<ResourceDocument>;
  existingNumbers: string[];
  existingResources?: Array<{ id: string; resourceNumber: string; title?: string }>;
  defaultAutoNumber?: string;
  existingSlugs?: { number: string; slug: string }[];
  onSave: (
    doc: ResourceDocument,
    saveOptions?: { expectedUpdatedAt?: string }
  ) => Promise<ResourceDocument | void>;
  onCancel: () => void;
  isDevPreview?: boolean;
}

export const ResourceEditor: React.FC<ResourceEditorProps> = ({
  initialResource,
  existingNumbers,
  existingResources = [],
  defaultAutoNumber,
  onSave,
  onCancel,
  isDevPreview = false,
}) => {
  const isNewRecord = !initialResource?.id;
  const fallbackAutoNumber = (() => {
    if (defaultAutoNumber) return defaultAutoNumber;
    const nums = existingNumbers
      .map((n) => parseInt(String(n || ''), 10))
      .filter((n) => !Number.isNaN(n) && n > 0);
    const next = (nums.length > 0 ? Math.max(...nums) : 0) + 1;
    return String(next).padStart(3, '0');
  })();

  const [numberInput, setNumberInput] = useState<string>(
    isNewRecord ? '' : (initialResource?.resourceNumber || '').trim()
  );

  const previewResourceNumber = (() => {
    const trimmed = numberInput.trim();
    if (!trimmed) {
      return isNewRecord ? fallbackAutoNumber : (initialResource?.resourceNumber || '001');
    }
    const res = validateAndFormatResourceNumber(trimmed);
    return res.valid && res.resourceNumber ? res.resourceNumber : trimmed;
  })();

  const resourceNumber = previewResourceNumber;
  const [headingInput, setHeadingInput] = useState<string>(() => {
    if (isNewRecord) {
      const initTitle = (initialResource?.title || '').trim();
      return /^resource\s*#?\d+$/i.test(initTitle) ? '' : initTitle;
    }
    return (initialResource?.title || '').trim();
  });
  const [shortDescriptionInput, setShortDescriptionInput] = useState<string>(() => {
    const customShort = (initialResource?.shortDescription || '').trim();
    if (customShort) return customShort;
    if (isMeaningfulDescription(initialResource?.description, initialResource?.title)) {
      return (initialResource?.description || '').trim();
    }
    return '';
  });
  const displayTitle =
    headingInput.trim() || initialResource?.title?.trim() || `Resource #${resourceNumber}`;

  // Section 1: Downloadable Files
  const [attachments, setAttachments] = useState<CmsAttachment[]>(
    (initialResource?.attachments || []).filter(
      (a) => a.visible !== false && !a.url?.trim().toLowerCase().startsWith('blob:')
    )
  );
  const [stagedAttachmentIds, setStagedAttachmentIds] = useState<Set<string>>(new Set());

  // Queue storage paths removed/replaced during this edit session; only delete after Firestore save succeeds
  const pendingCleanupPathsRef = useRef<Set<string>>(new Set());

  // Section 2: Resource Content (BlockNote document canvas)
  const [blocknoteJson, setBlocknoteJson] = useState<any[]>(() => {
    if (
      initialResource?.blocknoteJson &&
      Array.isArray(initialResource.blocknoteJson) &&
      initialResource.blocknoteJson.length > 0
    ) {
      return initialResource.blocknoteJson;
    }
    if (
      initialResource?.contentBlocks &&
      initialResource.contentBlocks.length > 0
    ) {
      return legacyBlocksToBlockNote(
        initialResource.contentBlocks,
        initialResource.summaryPoints,
        initialResource.targetAudience
      );
    }
    return [];
  });

  // Publication & feedback state
  const [status, setStatus] = useState<ResourceStatus>(
    initialResource?.status || (initialResource?.published ? 'published' : 'draft')
  );
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAttachmentUploading, setIsAttachmentUploading] = useState(false);
  const [savingStage, setSavingStage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const isSavingRef = useRef(false);
  const saveSequenceRef = useRef(0);
  const lastKnownUpdatedAtRef = useRef<string | undefined>(initialResource?.updatedAt);

  const handleQueueBinaryCleanup = useCallback((storagePath: string) => {
    if (storagePath) {
      pendingCleanupPathsRef.current.add(storagePath);
    }
  }, []);

  const handleAttachmentsChange = (
    updated: CmsAttachment[],
    meta?: { attachmentsMutated?: boolean; stagedAttachmentId?: string }
  ) => {
    setAttachments(updated);
    if (meta?.stagedAttachmentId) {
      setStagedAttachmentIds((prev) => {
        const next = new Set(prev);
        meta.stagedAttachmentId!.split(',').filter(Boolean).forEach((id) => next.add(id));
        return next;
      });
    }
    setIsDirty(true);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleBlockNoteChange = useCallback((blocks: any[]) => {
    setBlocknoteJson(blocks);
    setIsDirty(true);
    setErrorMsg(null);
    setSuccessMsg(null);
  }, []);

  /**
   * Builds the full ResourceDocument preserving ALL existing metadata internally
   * (title, category, date, slug, resourceNumber, SEO, coverImage, ordering, etc.)
   * while updating Downloadable Files and Resource Content.
   */
  const buildDocument = (targetStatus: ResourceStatus, resolvedNumber: string): ResourceDocument => {
    const now = new Date().toISOString();
    const isPub = targetStatus === 'published';

    const generatedHtml = blockNoteToHtml(blocknoteJson);
    const contentBlocks = blockNoteToContentBlocks(blocknoteJson);

    const visibleAttachments = attachments.filter(
      (a) => a.visible !== false && !a.url?.trim().toLowerCase().startsWith('blob:')
    );

    // Keep generated Resource Document exports strictly independent from manual attachments.
    const rawPdfCandidate = sanitizeAssetUrl(
      initialResource?.generatedPdf?.url || initialResource?.pdfPreviewUrl,
      ''
    );
    const existingPdfPreview =
      rawPdfCandidate.startsWith('data:application/pdf') ||
      rawPdfCandidate.split(/[?#]/)[0].toLowerCase().endsWith('.pdf')
        ? rawPdfCandidate
        : '';
    const existingDocxUrl = sanitizeAssetUrl(
      initialResource?.generatedDocx?.url || initialResource?.docxUrl,
      ''
    );
    const firstPdfAttachment = visibleAttachments.find(
      (a) =>
        a.url?.startsWith('data:application/pdf') ||
        a.url?.split(/[?#]/)[0].toLowerCase().endsWith('.pdf')
    )?.url;
    const rawExistingDownload = sanitizeAssetUrl(initialResource?.downloadUrl, '');
    const existingDownloadUrl =
      existingPdfPreview ||
      firstPdfAttachment ||
      (rawExistingDownload.startsWith('data:application/pdf') ||
      rawExistingDownload.split(/[?#]/)[0].toLowerCase().endsWith('.pdf')
        ? rawExistingDownload
        : '');

    const resolvedTitle =
      headingInput.trim() || initialResource?.title?.trim() || `Resource #${resolvedNumber}`;
    const trimmedShortDesc = shortDescriptionInput.trim();
    const resolvedDescription =
      trimmedShortDesc ||
      (isMeaningfulDescription(initialResource?.description, initialResource?.title)
        ? initialResource!.description!.trim()
        : `Educational resource #${resolvedNumber}`);

    const safeSlug = isNewRecord
      ? resolvedTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') || `resource-${resolvedNumber}`
      : initialResource?.slug?.trim() ||
        resolvedTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') ||
        `resource-${resolvedNumber}`;

    return {
      ...initialResource,
      id: initialResource?.id || '',
      resourceNumber: resolvedNumber,
      createdAt: initialResource?.createdAt || now,
      updatedAt: now,
      updatedBy: 'aakashdas.photo@gmail.com',
      title: resolvedTitle,
      shortDescription: trimmedShortDesc || undefined,
      slug: safeSlug,
      category: initialResource?.category?.trim() || 'Personal Finance',
      description: resolvedDescription,
      tags: initialResource?.tags || [],
      author: initialResource?.author || 'Aakash Das',
      language: initialResource?.language || 'English',
      published: isPub,
      status: targetStatus,
      featured: Boolean(initialResource?.featured),
      order: initialResource?.order ?? 0,
      publishedAt: initialResource?.publishedAt || now.split('T')[0],
      updatedAtDate: now.split('T')[0],
      downloadUrl: existingDownloadUrl || '',
      pdfPreviewUrl: existingPdfPreview || '',
      docxUrl: existingDocxUrl || '',
      cardActionLabel: initialResource?.cardActionLabel || 'Open',
      detailActionLabel: initialResource?.detailActionLabel || 'Download Resources',
      attachments: visibleAttachments,
      blocknoteJson,
      contentJson: blocknoteJson,
      blocknoteHtml: generatedHtml,
      contentHtml: generatedHtml,
      contentBlocks,
      summaryPoints: initialResource?.summaryPoints || [],
      targetAudience: initialResource?.targetAudience || '',
      seo: {
        ...initialResource?.seo,
        title: `Resource #${resolvedNumber}: ${resolvedTitle} — Aakash Das`,
        description: trimmedShortDesc || initialResource?.seo?.description || resolvedTitle,
      },
    } as ResourceDocument;
  };

  const resolveValidatedNumber = (): string => {
    const raw = numberInput.trim();
    if (!raw) {
      if (isNewRecord) {
        return fallbackAutoNumber;
      }
      throw new Error('Resource number is required and must be a positive integer (1 or greater).');
    }

    const validation = validateAndFormatResourceNumber(raw);
    if (!validation.valid || !validation.resourceNumber) {
      throw new Error(validation.error || 'Resource number must be a positive integer.');
    }

    const formatted = validation.resourceNumber;
    const targetInt = parseInt(formatted, 10);
    const currentDocId = initialResource?.id;

    const pool: Array<{ id: string; resourceNumber: string; title?: string }> =
      existingResources.length > 0
        ? existingResources
        : existingNumbers.map((n) => ({ id: n, resourceNumber: n }));

    const duplicate = pool.find((item) => {
      if (currentDocId && item.id === currentDocId) return false;
      return parseInt(String(item.resourceNumber || ''), 10) === targetInt;
    });

    if (duplicate) {
      throw new Error(
        `Resource number NO. ${formatted} is already assigned${duplicate.title ? ` to "${duplicate.title}"` : ''}. Please choose a unique number.`
      );
    }

    return formatted;
  };

  const handleSave = async (targetStatus: ResourceStatus) => {
    if (isSavingRef.current) {
      return;
    }
    if (isAttachmentUploading) {
      setErrorMsg('Please wait for the active file upload to finish before saving.');
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);

    if (attachments.some((a) => !a.name?.trim())) {
      setErrorMsg('Every uploaded file must have a non-empty Display Name.');
      return;
    }

    let resolvedNumber: string;
    try {
      resolvedNumber = resolveValidatedNumber();
    } catch (numErr: any) {
      setErrorMsg(numErr?.message || 'Invalid resource number.');
      return;
    }

    isSavingRef.current = true;
    const currentSeq = ++saveSequenceRef.current;
    setIsSaving(true);
    setSavingStage('Saving Resource to database...');
    try {
      const wasAlreadyPublished = Boolean(initialResource?.published && initialResource?.status !== 'draft');
      // On initial Publish of a draft/new record, keep in draft until generated PDF & DOCX succeed
      // so unpublished/missing generated documents are never exposed live.
      const deferPublishUntilExportsReady = targetStatus === 'published' && !wasAlreadyPublished;
      const initialSaveStatus: ResourceStatus = deferPublishUntilExportsReady ? 'draft' : targetStatus;

      const { computeResourceContentVersion, generateAndStoreResourceExports } = await import(
        '../../../utils/clientDocumentExport.ts'
      );
      const doc = buildDocument(initialSaveStatus, resolvedNumber);
      const nextContentVersion = await computeResourceContentVersion(doc);
      doc.contentVersion = nextContentVersion;

      const persisted =
        (await onSave(doc, { expectedUpdatedAt: lastKnownUpdatedAtRef.current })) || doc;
      lastKnownUpdatedAtRef.current = persisted.updatedAt;
      if (persisted.resourceNumber && persisted.resourceNumber !== resolvedNumber) {
        resolvedNumber = persisted.resourceNumber;
      }

      if (saveSequenceRef.current !== currentSeq) return;

      // Clean up obsolete manual binaries ONLY after Firestore save has been confirmed
      if (!isDevPreview && pendingCleanupPathsRef.current.size > 0) {
        const stillInUse = new Set(persisted.attachments.map((a) => a.storagePath).filter(Boolean));
        const pathsToDelete = Array.from(pendingCleanupPathsRef.current).filter(
          (p) => !stillInUse.has(p)
        );
        pendingCleanupPathsRef.current.clear();
        await Promise.allSettled(pathsToDelete.map((p) => cleanupObsoleteAttachmentBinary(p)));
      }

      // Regenerate PDF & DOCX automatically when content version changed or exports are missing
      const needsRegeneration =
        !persisted.generatedPdf?.url ||
        !persisted.generatedDocx?.url ||
        persisted.generatedPdf.contentVersion !== nextContentVersion ||
        persisted.generatedDocx.contentVersion !== nextContentVersion ||
        !persisted.pdfPreviewUrl ||
        !persisted.docxUrl;

      let exportStatusNote = '';
      let exportGenerationFailed = false;
      let latestDoc = persisted;

      if (needsRegeneration) {
        try {
          const inlineAttachmentBytes = persisted.attachments.reduce(
            (sum, att) => sum + (att.url?.startsWith('data:') ? att.url.length : 0),
            0
          );
          const canvasBytes = JSON.stringify({
            blocknoteJson: persisted.blocknoteJson || [],
            blocknoteHtml: persisted.blocknoteHtml || '',
          }).length;

          const prevPdfPath = initialResource?.generatedPdf?.storagePath;
          const prevDocxPath = initialResource?.generatedDocx?.storagePath;

          const exportsBundle = await generateAndStoreResourceExports(persisted, {
            isDevPreview,
            existingDocOverheadBytes: inlineAttachmentBytes + canvasBytes + 8192,
            onStage: (stage) => setSavingStage(stage),
          });

          if (saveSequenceRef.current !== currentSeq) return;

          setSavingStage(
            deferPublishUntilExportsReady
              ? 'Publishing Resource with generated PDF & DOCX...'
              : 'Saving generated PDF & DOCX metadata...'
          );

          const updatedWithExports: ResourceDocument = {
            ...persisted,
            published: targetStatus === 'published',
            status: targetStatus,
            publishedAt:
              targetStatus === 'published'
                ? persisted.publishedAt || new Date().toISOString().split('T')[0]
                : persisted.publishedAt,
            contentVersion: exportsBundle.contentVersion,
            lastGeneratedAt: exportsBundle.lastGeneratedAt,
            generatedPdf: exportsBundle.generatedPdf,
            generatedDocx: exportsBundle.generatedDocx,
            pdfPreviewUrl: exportsBundle.pdfPreviewUrl,
            docxUrl: exportsBundle.docxUrl,
            downloadUrl:
              persisted.attachments.find(
                (a) =>
                  a.url?.startsWith('data:application/pdf') ||
                  a.url?.split(/[?#]/)[0].toLowerCase().endsWith('.pdf')
              )?.url || exportsBundle.pdfPreviewUrl,
            lastGenerationError: undefined,
          };

          latestDoc =
            (await onSave(updatedWithExports, {
              expectedUpdatedAt: lastKnownUpdatedAtRef.current,
            })) || updatedWithExports;
          lastKnownUpdatedAtRef.current = latestDoc.updatedAt;

          if (!isDevPreview) {
            const activePaths = new Set([
              ...latestDoc.attachments.map((a) => a.storagePath).filter(Boolean),
              exportsBundle.generatedPdf.storagePath,
              exportsBundle.generatedDocx.storagePath,
            ]);
            const obsoleteExports = [prevPdfPath, prevDocxPath].filter(
              (p): p is string => Boolean(p && !activePaths.has(p))
            );
            if (obsoleteExports.length > 0) {
              await Promise.allSettled(obsoleteExports.map((p) => cleanupObsoleteAttachmentBinary(p)));
            }
          }

          exportStatusNote = ` Auto-generated PDF (${exportsBundle.generatedPdf.fileSize}) & DOCX (${exportsBundle.generatedDocx.fileSize}).`;
        } catch (exportErr: any) {
          exportGenerationFailed = true;
          const errDetail = exportErr?.message || 'Document generation failed';
          console.error('[ResourceEditor] Auto PDF/DOCX generation failed:', exportErr);
          setErrorMsg(
            deferPublishUntilExportsReady
              ? `Resource #${resolvedNumber} content saved as Draft, but publishing was paused because PDF/DOCX generation failed: ${errDetail}.`
              : `Resource #${resolvedNumber} content saved, but automatic PDF/DOCX generation failed: ${errDetail}. Previously valid generated files were preserved.`
          );
        }
      } else if (deferPublishUntilExportsReady) {
        const publishedDoc: ResourceDocument = {
          ...persisted,
          published: true,
          status: 'published',
          publishedAt: persisted.publishedAt || new Date().toISOString().split('T')[0],
        };
        latestDoc =
          (await onSave(publishedDoc, { expectedUpdatedAt: lastKnownUpdatedAtRef.current })) ||
          publishedDoc;
        lastKnownUpdatedAtRef.current = latestDoc.updatedAt;
      }

      setNumberInput(resolvedNumber);
      setStatus(latestDoc.status || (latestDoc.published ? 'published' : 'draft'));
      setIsDirty(false);
      setStagedAttachmentIds(new Set());
      if (!exportGenerationFailed) {
        setSuccessMsg(
          (targetStatus === 'published'
            ? isDevPreview
              ? `Resource #${resolvedNumber} published in preview.`
              : `Resource #${resolvedNumber} saved and published to Cloud Firestore.`
            : isDevPreview
              ? `Resource #${resolvedNumber} saved as draft in preview.`
              : `Resource #${resolvedNumber} saved as draft in Cloud Firestore.`) + exportStatusNote
        );
      }
    } catch (err: any) {
      console.error('Failed to save resource:', err);
      // Do NOT clear unsaved content or change status when save fails
      setErrorMsg(
        err?.message || 'Failed to save changes to Cloud Firestore. Your edits remain intact.'
      );
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
      setSavingStage(null);
    }
  };

  return (
    <div className="resource-editor-container space-y-6 max-w-5xl mx-auto">
      {isDevPreview && (
        <div className="p-3.5 rounded-[12px] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)] text-[13px] flex items-center justify-between">
          <span>
            <strong>Development Preview Mode:</strong> Changes are stored locally in session preview until Google Sign-In.
          </span>
        </div>
      )}

      {/* Minimal Header & Save/Publish Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div className="flex items-center gap-3 min-w-0">
          <GlassButton
            type="button"
            size="sm"
            material="tinted"
            onClick={onCancel}
            className="w-8 !px-0 bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--border-hairline)] shrink-0"
            title="Back to Resources"
            aria-label="Back to Resources"
          >
            <ArrowLeft />
          </GlassButton>
          <div className="min-w-0 flex items-center gap-2.5 flex-wrap">
            <span className="text-[12px] font-semibold px-2.5 py-0.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--accent-text)] shrink-0">
              NO. {resourceNumber}
            </span>
            <span className="hidden sm:inline-flex text-[11px] font-mono text-[var(--ink-muted)] px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] shrink-0">
              {getResourcePublicUrl({ resourceNumber })}
            </span>
            <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-[var(--ink-primary)] m-0 truncate">
              {displayTitle}
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                status === 'published'
                  ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]'
                  : 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </span>
            {isDirty && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--status-warning-bg)] text-[var(--status-warning)] border border-[var(--status-warning-border)]">
                Unsaved changes
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto sm:shrink-0 flex-wrap">
          <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto sm:mr-1">
            <label
              htmlFor="resource-number-field"
              className="text-xs font-medium text-muted-foreground whitespace-nowrap"
            >
              {isNewRecord ? 'Resource Number' : 'Permanent Number'}
            </label>
            <input
              id="resource-number-field"
              type="number"
              min={1}
              max={999999}
              step={1}
              inputMode="numeric"
              readOnly={!isNewRecord}
              disabled={!isNewRecord}
              value={numberInput}
              onChange={(e) => {
                if (!isNewRecord) return;
                setNumberInput(e.target.value);
                setIsDirty(true);
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              placeholder={isNewRecord ? `Auto (${fallbackAutoNumber})` : 'Number'}
              aria-label="Resource Number"
              title={
                isNewRecord
                  ? 'Leave empty to auto-assign next sequential number'
                  : `Permanent resource number locked (${getResourcePublicUrl({ resourceNumber })})`
              }
              className={`w-28 sm:w-24 px-2.5 py-1.5 text-[13px] rounded-[8px] border border-[var(--border-input)] text-[var(--ink-primary)] ${
                isNewRecord
                  ? 'bg-[var(--bg-elevated)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-tint)] focus:border-[var(--accent-solid)]'
                  : 'bg-[var(--bg-surface)] text-[var(--ink-muted)] cursor-not-allowed opacity-85'
              }`}
            />
          </div>

          <GlassButton
            type="button"
            size="sm"
            material="tinted"
            disabled={isSaving || isAttachmentUploading}
            onClick={onCancel}
            className="flex-1 sm:flex-initial bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:bg-[var(--border-hairline)] font-medium"
          >
            <span>Cancel</span>
          </GlassButton>

          <GlassButton
            type="button"
            size="sm"
            material="tinted"
            disabled={isSaving || isAttachmentUploading}
            onClick={() => handleSave('draft')}
            icon={isSaving ? <Loader2 className="animate-spin" /> : <Save />}
            className="flex-1 sm:flex-initial bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:bg-[var(--border-hairline)] font-medium"
          >
            <span>Save Draft</span>
          </GlassButton>

          <GlassButton
            type="button"
            size="sm"
            material="tinted"
            disabled={isSaving || isAttachmentUploading}
            onClick={() => handleSave('published')}
            icon={isSaving ? <Loader2 className="animate-spin" /> : <Send />}
            className="flex-1 sm:flex-initial bg-[var(--accent-solid)] text-white hover:bg-[var(--accent-solid-hover)] active:bg-[var(--accent-solid-active)] font-medium"
          >
            <span>{status === 'published' ? 'Update' : 'Publish'}</span>
          </GlassButton>
        </div>
      </div>

      {/* Save Feedback Banners */}
      {isSaving && savingStage && (
        <div role="status" className="p-3 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--ink-muted)] text-[13px] flex items-center gap-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-primary shrink-0" />
          <span>{savingStage}</span>
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="p-3.5 rounded-[12px] border border-destructive/30 bg-destructive/10 text-destructive text-[13px] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div role="status" className="p-3.5 rounded-[12px] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)] text-[13px] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Simple Resource Heading & Short Description (kept outside Section 1/2 structure) */}
      <div className="resource-basic-fields grid grid-cols-1 gap-3.5 p-5 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
        <div className="space-y-1.5">
          <label
            htmlFor="resource-heading-field"
            className="block text-xs font-medium text-foreground"
          >
            Resource Heading
          </label>
          <input
            id="resource-heading-field"
            type="text"
            value={headingInput}
            onChange={(e) => {
              setHeadingInput(e.target.value);
              setIsDirty(true);
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            placeholder={`e.g. Complete Guide to Personal Budgeting in Nepal (default: Resource #${resourceNumber})`}
            aria-label="Resource Heading"
            className="w-full px-3 py-2 text-[15px] font-medium rounded-[8px] border border-[var(--border-input)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] placeholder:text-[var(--ink-faint)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-tint)] focus:border-[var(--accent-solid)]"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="resource-description-field"
            className="block text-xs font-medium text-foreground"
          >
            Short Description
          </label>
          <textarea
            id="resource-description-field"
            rows={2}
            value={shortDescriptionInput}
            onChange={(e) => {
              setShortDescriptionInput(e.target.value);
              setIsDirty(true);
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            placeholder="e.g. A practical guide to managing monthly income, expenses, savings and emergency funds in Nepal."
            aria-label="Short Description"
            className="w-full px-3 py-2 text-[13px] sm:text-[14px] rounded-[8px] border border-[var(--border-input)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] placeholder:text-[var(--ink-faint)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-tint)] focus:border-[var(--accent-solid)] resize-y"
          />
        </div>
      </div>

      {/* =====================================================================
          SECTION 1: DOWNLOADABLE FILES
          ===================================================================== */}
      <section
        id="downloadable-resources"
        aria-labelledby="downloadable-files-heading"
        className="space-y-4 pt-2"
      >
        <div className="flex items-center gap-2">
          <UploadCloud className="w-5 h-5 text-primary" />
          <h3 id="downloadable-files-heading" className="text-base font-semibold tracking-tight text-foreground m-0">
            1. Downloadable Files
          </h3>
        </div>

        <AttachmentManager
          resourceNumber={resourceNumber}
          attachments={attachments}
          stagedIds={stagedAttachmentIds}
          documentContentBytes={
            JSON.stringify({ blocknoteJson, contentHtml: '' }).length +
            (initialResource?.generatedPdf?.url?.startsWith('data:')
              ? initialResource.generatedPdf.url.length
              : 0) +
            (initialResource?.generatedDocx?.url?.startsWith('data:')
              ? initialResource.generatedDocx.url.length
              : 0)
          }
          onChange={handleAttachmentsChange}
          onQueueBinaryCleanup={handleQueueBinaryCleanup}
          onUploadingChange={setIsAttachmentUploading}
          isDevPreview={isDevPreview}
        />
      </section>

      {/* =====================================================================
          SECTION 2: RESOURCE CONTENT (BLOCKNOTE CANVAS)
          ===================================================================== */}
      <section
        id="resource-content"
        aria-labelledby="resource-content-heading"
        className="written-content-area pt-6 border-t border-border space-y-4"
      >
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary" />
          <h3 id="resource-content-heading" className="text-base font-semibold tracking-tight text-foreground m-0">
            2. Resource Content
          </h3>
        </div>

        <Suspense
          fallback={
            <div className="min-h-[260px] rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-center text-xs text-[var(--ink-muted)]">
              Loading document editor...
            </div>
          }
        >
          <BlockNoteEditor
            initialBlocks={blocknoteJson}
            onChange={handleBlockNoteChange}
            resourceNumber={resourceNumber}
            isDevPreview={isDevPreview}
          />
        </Suspense>
      </section>
    </div>
  );
};
