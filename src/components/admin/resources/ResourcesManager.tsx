import React, { useState, useEffect, useCallback } from 'react';
import { Loader2, AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { toast } from '../../liquid-glass/glass-toast';
import { ResourceList } from './ResourceList.tsx';
import { ResourceEditor } from './ResourceEditor.tsx';
import { ResourcePreview } from './ResourcePreview.tsx';
import { cleanupObsoleteAttachmentBinary } from './AttachmentManager.tsx';
import {
  getAllResourcesForAdmin,
  getResourceByNumber,
  getResourceById,
  createResource,
  updateResource,
  deleteResource,
  publishResource,
  unpublishResource,
  archiveResource,
  getBaselineFallbackResources,
  getNextAvailableResourceNumber,
  getResourceSequenceHighWaterMark,
} from '../../../lib/cms/resources.repository.ts';
import type { ResourceDocument } from '../../../types/cms/resource.ts';

interface ResourcesManagerProps {
  isDevPreview?: boolean;
}

const DEV_STORAGE_KEY = 'aakashdas_cms_resources_preview';
const DEV_HWM_STORAGE_KEY = 'aakashdas_cms_resource_hwm';

function readDevHwm(resources: ResourceDocument[]): number {
  let maxNum = 0;
  for (const r of resources) {
    const p = parseInt(String(r.resourceNumber || ''), 10);
    if (!Number.isNaN(p) && p > maxNum) maxNum = p;
  }
  if (typeof window !== 'undefined') {
    const stored = parseInt(sessionStorage.getItem(DEV_HWM_STORAGE_KEY) || '0', 10);
    if (!Number.isNaN(stored) && stored > maxNum) maxNum = stored;
  }
  return maxNum;
}

function advanceDevHwm(numStrOrInt: string | number) {
  if (typeof window === 'undefined') return;
  const parsed = parseInt(String(numStrOrInt || '0'), 10);
  if (Number.isNaN(parsed) || parsed <= 0) return;
  const current = parseInt(sessionStorage.getItem(DEV_HWM_STORAGE_KEY) || '0', 10) || 0;
  if (parsed > current) {
    sessionStorage.setItem(DEV_HWM_STORAGE_KEY, String(parsed));
  }
}

export const ResourcesManager: React.FC<ResourcesManagerProps> = ({ isDevPreview = false }) => {
  const [resources, setResources] = useState<ResourceDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sequenceHwm, setSequenceHwm] = useState<number>(0);
  const [isRecordLoading, setIsRecordLoading] = useState(false);
  const [recordNotFoundId, setRecordNotFoundId] = useState<string | null>(null);
  const [viewState, setViewState] = useState<'list' | 'editor' | 'preview'>('list');
  const [selectedResource, setSelectedResource] = useState<ResourceDocument | null>(null);
  const [editorSessionKey, setEditorSessionKey] = useState<string>('editor-init');
  const [busyResourceId, setBusyResourceId] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Helper to sync URL search params
  const updateUrlParam = useCallback((id: string | null, isCreate: boolean = false) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'resources');
    if (id) {
      url.searchParams.set('id', id);
      url.searchParams.delete('create');
    } else if (isCreate) {
      url.searchParams.set('create', 'true');
      url.searchParams.delete('id');
    } else {
      url.searchParams.delete('id');
      url.searchParams.delete('create');
      url.searchParams.delete('edit');
    }
    window.history.pushState(null, '', url.toString());
  }, []);

  // Load resources and check URL parameters on mount
  useEffect(() => {
    let mounted = true;

    async function loadData() {
      setIsLoading(true);
      try {
        let loadedResources: ResourceDocument[] = [];

        if (isDevPreview && typeof window !== 'undefined') {
          const cached = sessionStorage.getItem(DEV_STORAGE_KEY);
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length > 0) {
              loadedResources = parsed;
            }
          }
          if (loadedResources.length === 0) {
            loadedResources = getBaselineFallbackResources();
            sessionStorage.setItem(DEV_STORAGE_KEY, JSON.stringify(loadedResources));
          }
        } else {
          // Live Firestore fetch
          const [liveList, liveHwm] = await Promise.all([
            getAllResourcesForAdmin(),
            getResourceSequenceHighWaterMark(),
          ]);
          loadedResources = liveList;
          if (mounted) {
            setSequenceHwm(liveHwm);
          }
        }

        if (mounted) {
          setResources(loadedResources);
          if (isDevPreview) {
            const devMax = readDevHwm(loadedResources);
            setSequenceHwm(devMax);
            advanceDevHwm(devMax);
          }

          // Check direct navigation URL search params: ?tab=resources&id=001 or create=true
          if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const targetId = params.get('id') || params.get('edit');
            const isCreate = params.get('create') === 'true';

            if (targetId) {
              setIsRecordLoading(true);
              const found =
                loadedResources.find((r) => r.resourceNumber === targetId || r.id === targetId || r.slug === targetId) ||
                (await getResourceByNumber(targetId)) ||
                (await getResourceById(targetId));

              if (mounted) {
                if (found) {
                  setSelectedResource(found);
                  setEditorSessionKey(found.id || found.resourceNumber);
                  setViewState('editor');
                  setRecordNotFoundId(null);
                } else {
                  setRecordNotFoundId(targetId);
                  setViewState('list');
                }
                setIsRecordLoading(false);
              }
            } else if (isCreate) {
              const effectiveHwm = isDevPreview ? readDevHwm(loadedResources) : sequenceHwm;
              const nextNum = getNextAvailableResourceNumber(loadedResources, effectiveHwm);
              const newDoc: Partial<ResourceDocument> = {
                resourceNumber: nextNum,
                title: `Resource #${nextNum}`,
                slug: `resource-${nextNum}`,
                category: 'Personal Finance',
                description: `Educational resource #${nextNum}`,
                tags: ['Finance'],
                author: 'Aakash Das',
                language: 'English',
                published: false,
                status: 'draft',
                featured: false,
                order: loadedResources.length + 1,
                publishedAt: new Date().toISOString().split('T')[0],
                attachments: [],
                summaryPoints: [],
                targetAudience: '',
                contentBlocks: [],
              };
              setSelectedResource(newDoc as ResourceDocument);
              setEditorSessionKey(`create-${Date.now()}`);
              setViewState('editor');
            }
          }
        }
      } catch (err: any) {
        console.warn('Could not load resources, falling back to baseline:', err);
        if (mounted) {
          setResources(getBaselineFallbackResources());
          setStatusFeedback({
            type: 'error',
            message: err?.message || 'Could not load resources from Firestore.',
          });
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    loadData();

    return () => {
      mounted = false;
    };
  }, [isDevPreview]);

  // Persist dev changes to sessionStorage (never decrements monotonic HWM on delete)
  const persistDevChanges = (updated: ResourceDocument[]) => {
    setResources(updated);
    if (isDevPreview && typeof window !== 'undefined') {
      sessionStorage.setItem(DEV_STORAGE_KEY, JSON.stringify(updated));
    }
  };

  // Actions
  const handleCreate = () => {
    setStatusFeedback(null);
    const effectiveHwm = isDevPreview ? readDevHwm(resources) : sequenceHwm;
    const nextNum = getNextAvailableResourceNumber(resources, effectiveHwm);
    const newDoc: Partial<ResourceDocument> = {
      resourceNumber: nextNum,
      title: `Resource #${nextNum}`,
      slug: `resource-${nextNum}`,
      category: 'Personal Finance',
      description: `Educational resource #${nextNum}`,
      tags: ['Finance'],
      author: 'Aakash Das',
      language: 'English',
      published: false,
      status: 'draft',
      featured: false,
      order: resources.length + 1,
      publishedAt: new Date().toISOString().split('T')[0],
      attachments: [],
      summaryPoints: [],
      targetAudience: '',
      contentBlocks: [],
    };
    setSelectedResource(newDoc as ResourceDocument);
    setEditorSessionKey(`create-${Date.now()}`);
    setViewState('editor');
    setRecordNotFoundId(null);
    updateUrlParam(null, true);
  };

  const handleEdit = async (resource: ResourceDocument) => {
    setStatusFeedback(null);
    const canonicalId = resource.id || resource.resourceNumber;
    updateUrlParam(canonicalId);
    setRecordNotFoundId(null);
    setIsRecordLoading(true);

    try {
      if (isDevPreview) {
        const foundLocal = resources.find(
          (r) => r.id === canonicalId || r.resourceNumber === resource.resourceNumber
        );
        if (foundLocal) {
          setSelectedResource(foundLocal);
          setEditorSessionKey(foundLocal.id || foundLocal.resourceNumber);
          setViewState('editor');
          return;
        }
      }

      const fullRecord =
        (await getResourceById(canonicalId)) ||
        (await getResourceByNumber(resource.resourceNumber)) ||
        resource;
      setSelectedResource(fullRecord);
      setEditorSessionKey(fullRecord.id || fullRecord.resourceNumber);
      setViewState('editor');
    } catch (err) {
      console.warn('Error loading fresh resource record, using cached:', err);
      setSelectedResource(resource);
      setEditorSessionKey(canonicalId);
      setViewState('editor');
    } finally {
      setIsRecordLoading(false);
    }
  };

  const handlePreview = (resource: ResourceDocument) => {
    setSelectedResource(resource);
    setViewState('preview');
  };

  const handleDuplicate = async (resource: ResourceDocument) => {
    setStatusFeedback(null);
    const effectiveHwm = isDevPreview ? readDevHwm(resources) : sequenceHwm;
    const nextNum = getNextAvailableResourceNumber(resources, effectiveHwm);
    const baseSlug = `${resource.slug}-copy-${nextNum}`;
    const duplicated: ResourceDocument = {
      ...resource,
      id: nextNum,
      resourceNumber: nextNum,
      title: `${resource.title} (Copy)`,
      slug: baseSlug,
      published: false,
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      publishedAt: new Date().toISOString().split('T')[0],
    };

    if (isDevPreview) {
      const updated = [...resources, duplicated];
      persistDevChanges(updated);
      toast.success(`Duplicated into draft Resource #${nextNum}.`);
    } else {
      try {
        await createResource(duplicated);
        const refreshed = await getAllResourcesForAdmin();
        setResources(refreshed);
        const msg = `Duplicated Resource #${resource.resourceNumber} into draft #${nextNum}.`;
        toast.success(msg);
        setStatusFeedback({ type: 'success', message: msg });
      } catch (err: any) {
        const msg = err?.message || 'Failed to duplicate resource in Firestore.';
        toast.error(msg);
        setStatusFeedback({ type: 'error', message: msg });
      }
    }
  };

  const handleTogglePublish = async (resource: ResourceDocument) => {
    const targetId = resource.id || resource.resourceNumber;
    if (busyResourceId === targetId) return;
    setBusyResourceId(targetId);
    setStatusFeedback(null);
    const willPublish = !resource.published;
    const updatedStatus = willPublish ? 'published' : 'draft';

    try {
      if (isDevPreview) {
        let updatedResource: ResourceDocument = {
          ...resource,
          published: willPublish,
          status: updatedStatus,
          updatedAt: new Date().toISOString(),
        };
        if (willPublish) {
          const { computeResourceContentVersion, generateAndStoreResourceExports } = await import(
            '../../../utils/clientDocumentExport.ts'
          );
          const v = await computeResourceContentVersion(updatedResource);
          if (
            !updatedResource.generatedPdf?.url ||
            !updatedResource.generatedDocx?.url ||
            updatedResource.generatedPdf.contentVersion !== v
          ) {
            const exportsBundle = await generateAndStoreResourceExports(updatedResource, {
              isDevPreview: true,
            });
            updatedResource = { ...updatedResource, ...exportsBundle };
          }
        }
        const updatedList = resources.map((r) =>
          (r.id || r.resourceNumber) === targetId ? updatedResource : r
        );
        persistDevChanges(updatedList);
        toast.success(
          willPublish
            ? `Resource #${resource.resourceNumber} published.`
            : `Resource #${resource.resourceNumber} unpublished.`
        );
      } else {
        if (willPublish) {
          const { computeResourceContentVersion, generateAndStoreResourceExports } = await import(
            '../../../utils/clientDocumentExport.ts'
          );
          const fresh = (await getResourceById(targetId)) || resource;
          const v = await computeResourceContentVersion(fresh);
          const needsGen =
            !fresh.generatedPdf?.url ||
            !fresh.generatedDocx?.url ||
            fresh.generatedPdf.contentVersion !== v ||
            fresh.generatedDocx.contentVersion !== v;

          if (needsGen) {
            const exportsBundle = await generateAndStoreResourceExports(fresh, {
              isDevPreview: false,
            });
            await updateResource(targetId, {
              ...exportsBundle,
              published: true,
              status: 'published',
              publishedAt: fresh.publishedAt || new Date().toISOString().split('T')[0],
            });
          } else {
            await publishResource(targetId);
          }
        } else {
          const fresh = (await getResourceById(targetId)) || resource;
          const attPaths = new Set((fresh.attachments || []).map((a) => a.storagePath).filter(Boolean));
          const extExportPaths = [
            fresh.generatedPdf?.storagePath,
            fresh.generatedDocx?.storagePath,
          ].filter((p): p is string => Boolean(p && !attPaths.has(p)));

          if (extExportPaths.length > 0) {
            await updateResource(targetId, {
              published: false,
              status: 'draft',
              generatedPdf: undefined,
              generatedDocx: undefined,
              pdfPreviewUrl: attPaths.size > 0 ? fresh.pdfPreviewUrl : '',
              docxUrl: '',
            });
            await Promise.allSettled(extExportPaths.map((p) => cleanupObsoleteAttachmentBinary(p)));
          } else {
            await unpublishResource(targetId);
          }
        }
        const refreshed = await getAllResourcesForAdmin();
        setResources(refreshed);
        const msg = willPublish
          ? `Resource #${resource.resourceNumber} published to Cloud Firestore with up-to-date PDF & DOCX.`
          : `Resource #${resource.resourceNumber} unpublished and removed from public listing.`;
        toast.success(msg);
        setStatusFeedback({ type: 'success', message: msg });
      }
    } catch (err: any) {
      const msg = err?.message || 'Failed to update publication status.';
      toast.error(msg);
      setStatusFeedback({ type: 'error', message: msg });
    } finally {
      setBusyResourceId(null);
    }
  };

  const handleArchive = async (resource: ResourceDocument) => {
    setStatusFeedback(null);
    const isCurrentlyArchived = resource.status === 'archived';
    const newStatus = isCurrentlyArchived ? 'draft' : 'archived';

    const updatedResource: ResourceDocument = {
      ...resource,
      published: false,
      status: newStatus,
      updatedAt: new Date().toISOString(),
    };

    if (isDevPreview) {
      const targetId = resource.id || resource.resourceNumber;
      const updatedList = resources.map((r) =>
        (r.id || r.resourceNumber) === targetId ? updatedResource : r
      );
      persistDevChanges(updatedList);
      toast.success(isCurrentlyArchived ? `Restored #${resource.resourceNumber} to draft.` : `Archived #${resource.resourceNumber}.`);
    } else {
      try {
        if (!isCurrentlyArchived) {
          await archiveResource(resource.id || resource.resourceNumber);
        } else {
          await unpublishResource(resource.id || resource.resourceNumber);
        }
        const refreshed = await getAllResourcesForAdmin();
        setResources(refreshed);
        const msg = isCurrentlyArchived
          ? `Resource #${resource.resourceNumber} restored to draft.`
          : `Resource #${resource.resourceNumber} archived.`;
        toast.success(msg);
        setStatusFeedback({ type: 'success', message: msg });
      } catch (err: any) {
        const msg = err?.message || 'Failed to update archive status.';
        toast.error(msg);
        setStatusFeedback({ type: 'error', message: msg });
      }
    }
  };

  const handleDelete = async (idOrNumber: string) => {
    setStatusFeedback(null);
    const targetResource = resources.find(
      (r) => r.id === idOrNumber || r.resourceNumber === idOrNumber
    );
    const displayNum = targetResource?.resourceNumber || idOrNumber;
    if (isDevPreview) {
      const updatedList = resources.filter(
        (r) => (r.id || r.resourceNumber) !== (targetResource?.id || targetResource?.resourceNumber || idOrNumber)
      );
      persistDevChanges(updatedList);
      toast.success(`Resource #${displayNum} deleted from preview.`);
    } else {
      try {
        await deleteResource(targetResource?.id || idOrNumber);
        const obsoletePaths = [
          ...(targetResource?.attachments || []).map((a) => a.storagePath),
          targetResource?.generatedPdf?.storagePath,
          targetResource?.generatedDocx?.storagePath,
        ].filter((p): p is string => Boolean(p));
        if (obsoletePaths.length > 0) {
          await Promise.allSettled(obsoletePaths.map((p) => cleanupObsoleteAttachmentBinary(p)));
        }
        const refreshed = await getAllResourcesForAdmin();
        setResources(refreshed);
        const msg = `Resource #${displayNum} permanently deleted from Cloud Firestore.`;
        toast.success(msg);
        setStatusFeedback({ type: 'success', message: msg });
      } catch (err: any) {
        const msg = err?.message || 'Failed to delete resource in Firestore.';
        toast.error(msg);
        setStatusFeedback({ type: 'error', message: msg });
      }
    }
  };

  const handleSaveEditor = async (
    doc: ResourceDocument,
    saveOptions?: { expectedUpdatedAt?: string }
  ): Promise<ResourceDocument> => {
    setStatusFeedback(null);

    if (isDevPreview) {
      const targetInt = parseInt(String(doc.resourceNumber || ''), 10);
      const currentDocId = (doc.id && doc.id.trim()) || selectedResource?.id;
      const isEditing = Boolean(currentDocId);

      const conflict = resources.find((r) => {
        const rId = r.id || r.resourceNumber;
        if (isEditing && rId === currentDocId) return false;
        return parseInt(String(r.resourceNumber || ''), 10) === targetInt;
      });
      if (conflict) {
        throw new Error(
          `Resource number NO. ${doc.resourceNumber} is already assigned to "${conflict.title}".`
        );
      }

      let savedDoc: ResourceDocument;
      let updatedList: ResourceDocument[];
      if (isEditing) {
        const existingIndex = resources.findIndex(
          (r) => (r.id || r.resourceNumber) === currentDocId
        );
        savedDoc = { ...doc, id: currentDocId! };
        updatedList = [...resources];
        if (existingIndex >= 0) {
          updatedList[existingIndex] = savedDoc;
        } else {
          updatedList.push(savedDoc);
        }
      } else {
        const newDocId = `res-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
        savedDoc = { ...doc, id: newDocId };
        advanceDevHwm(savedDoc.resourceNumber);
        setSequenceHwm(readDevHwm([...resources, savedDoc]));
        updatedList = [...resources, savedDoc];
      }

      persistDevChanges(updatedList);
      setSelectedResource(savedDoc);
      updateUrlParam(savedDoc.id || savedDoc.resourceNumber);
      toast.success(
        savedDoc.published
          ? `Resource #${savedDoc.resourceNumber} published (Dev Preview).`
          : `Resource #${savedDoc.resourceNumber} saved as draft (Dev Preview).`
      );
      return savedDoc;
    } else {
      const existingDocId = (doc.id && doc.id.trim()) || selectedResource?.id;
      const existing = existingDocId ? await getResourceById(existingDocId) : null;

      const savedDoc = existing
        ? await updateResource(
            existing.id,
            doc,
            'aakashdas.photo@gmail.com',
            saveOptions?.expectedUpdatedAt
              ? { expectedUpdatedAt: saveOptions.expectedUpdatedAt }
              : undefined
          )
        : await createResource(doc);

      const [refreshed, updatedHwm] = await Promise.all([
        getAllResourcesForAdmin(),
        getResourceSequenceHighWaterMark(),
      ]);
      setResources(refreshed);
      setSequenceHwm((prev) => Math.max(prev, updatedHwm, parseInt(savedDoc.resourceNumber, 10) || 0));
      setSelectedResource(savedDoc);
      updateUrlParam(savedDoc.id || savedDoc.resourceNumber);
      const msg = savedDoc.published
        ? `Resource #${savedDoc.resourceNumber} saved & published to Cloud Firestore.`
        : `Resource #${savedDoc.resourceNumber} saved as ${savedDoc.status || 'draft'} in Cloud Firestore.`;
      toast.success(msg);
      return savedDoc;
    }
  };

  const handleCancelEditor = () => {
    updateUrlParam(null);
    setViewState('list');
    setSelectedResource(null);
    setRecordNotFoundId(null);
  };

  if (isLoading || isRecordLoading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center space-y-3 text-muted-foreground">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
        <p className="text-sm">
          {isRecordLoading ? 'Retrieving resource record from database...' : 'Loading Educational Resources CMS...'}
        </p>
      </div>
    );
  }

  if (recordNotFoundId && viewState === 'list') {
    return (
      <div className="p-8 max-w-xl mx-auto text-center space-y-4 border border-destructive/20 bg-destructive/5 rounded-[16px]">
        <AlertCircle className="w-10 h-10 text-destructive mx-auto" />
        <h3 className="text-base font-bold text-foreground">Resource Not Found</h3>
        <p className="text-sm text-muted-foreground">
          Resource with identifier &quot;{recordNotFoundId}&quot; was not found in the educational archive.
        </p>
        <button
          type="button"
          onClick={() => {
            setRecordNotFoundId(null);
            updateUrlParam(null);
          }}
          className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Resources List</span>
        </button>
      </div>
    );
  }

  if (viewState === 'editor') {
    return (
      <ResourceEditor
        key={editorSessionKey}
        initialResource={selectedResource || undefined}
        existingNumbers={resources.map((r) => r.resourceNumber)}
        existingResources={resources.map((r) => ({
          id: r.id || r.resourceNumber,
          resourceNumber: r.resourceNumber,
          title: r.title,
        }))}
        defaultAutoNumber={getNextAvailableResourceNumber(
          resources,
          isDevPreview ? readDevHwm(resources) : sequenceHwm
        )}
        existingSlugs={resources.map((r) => ({ number: r.resourceNumber, slug: r.slug }))}
        onSave={handleSaveEditor}
        onCancel={handleCancelEditor}
        isDevPreview={isDevPreview}
      />
    );
  }

  if (viewState === 'preview' && selectedResource) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <button
            type="button"
            onClick={handleCancelEditor}
            className="text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
          >
            ← Back to Resources List
          </button>
          <button
            type="button"
            onClick={() => setViewState('editor')}
            className="btn-primary px-4 py-1.5 text-[13px] font-medium cursor-pointer"
          >
            Edit This Resource
          </button>
        </div>
        <ResourcePreview resource={selectedResource} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {statusFeedback && (
        <div
          role="alert"
          className={`rounded-[12px] border p-3.5 text-[13px] flex items-center justify-between gap-3 ${
            statusFeedback.type === 'success'
              ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]'
              : 'border-destructive/30 bg-destructive/10 text-destructive'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--status-success)]" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span className="font-medium">{statusFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusFeedback(null)}
            className="text-[11px] underline cursor-pointer hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      <ResourceList
        resources={resources}
        busyResourceId={busyResourceId}
        onCreate={handleCreate}
        onEdit={handleEdit}
        onPreview={handlePreview}
        onDuplicate={handleDuplicate}
        onTogglePublish={handleTogglePublish}
        onArchive={handleArchive}
        onDelete={handleDelete}
        isDevPreview={isDevPreview}
      />
    </div>
  );
};
