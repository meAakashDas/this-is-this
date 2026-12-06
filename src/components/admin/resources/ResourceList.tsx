import React, { useState, useMemo } from 'react';
import { Plus, Edit3, Trash2 } from 'lucide-react';
import type { ResourceDocument } from '../../../types/cms/resource.ts';

interface ResourceListProps {
  resources: ResourceDocument[];
  busyResourceId?: string | null;
  onCreate: () => void;
  onEdit: (resource: ResourceDocument) => void;
  onPreview?: (resource: ResourceDocument) => void;
  onDuplicate?: (resource: ResourceDocument) => void;
  onTogglePublish: (resource: ResourceDocument) => void;
  onArchive?: (resource: ResourceDocument) => void;
  onDelete: (resourceNumber: string) => void;
  isDevPreview?: boolean;
}

export const ResourceList: React.FC<ResourceListProps> = ({
  resources,
  busyResourceId = null,
  onCreate,
  onEdit,
  onTogglePublish,
  onDelete,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [deleteTarget, setDeleteTarget] = useState<ResourceDocument | null>(null);

  const filteredResources = useMemo(() => {
    return [...resources]
      .filter((res) => {
        const isPub = Boolean(res.published || res.status === 'published');
        if (statusFilter === 'published') return isPub;
        if (statusFilter === 'draft') return !isPub && res.status !== 'archived';
        return true;
      })
      .sort((a, b) =>
        a.resourceNumber.localeCompare(b.resourceNumber, undefined, { numeric: true })
      );
  }, [resources, statusFilter]);

  return (
    <div className="space-y-4">
      {/* Header: Page title and Create Resource action */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
        <h2 className="text-xl font-semibold tracking-tight text-foreground m-0">
          Resources
        </h2>

        <button
          type="button"
          onClick={onCreate}
          className="notion-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create Resource</span>
        </button>
      </div>

      {/* Simple status filter: All, Published, Draft */}
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter resources by status">
        {(['all', 'published', 'draft'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 min-h-[36px] sm:min-h-0 rounded-full text-[13px] font-medium cursor-pointer transition-colors ${
              statusFilter === st
                ? 'bg-[#0075de] text-white'
                : 'border border-[var(--notion-hairline)] bg-[var(--notion-surface)] text-[var(--notion-ink-muted)] hover:bg-[var(--notion-canvas-soft)] hover:text-[var(--notion-ink)]'
            }`}
          >
            {st.charAt(0).toUpperCase() + st.slice(1)}
          </button>
        ))}
      </div>

      {/* Compact resource list */}
      {filteredResources.length === 0 ? (
        <div className="p-8 text-center border border-[var(--notion-hairline)] rounded-[16px] bg-[var(--notion-surface)] shadow-[var(--shadow-notion-soft)] text-[14px] text-[var(--notion-ink-muted)]">
          {statusFilter === 'all'
            ? 'No resources found. Click "Create Resource" to add one.'
            : `No ${statusFilter} resources found.`}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredResources.map((res) => {
            const isPub = Boolean(res.published || res.status === 'published');
            const isArch = res.status === 'archived';
            const statusLabel = isPub ? 'PUBLISHED' : isArch ? 'ARCHIVED' : 'DRAFT';

            return (
              <div
                key={res.id || res.resourceNumber}
                className="resource-card px-4 py-3.5 rounded-[12px] border border-[var(--notion-hairline)] bg-[var(--notion-surface)] shadow-[var(--shadow-notion-soft)] hover:shadow-[var(--shadow-notion-elevated)] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                data-resource-number={res.resourceNumber}
                data-resource-id={res.id || res.resourceNumber}
              >
                {/* Number, Title, Status */}
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="font-mono text-xs font-medium text-muted-foreground shrink-0">
                    NO. {res.resourceNumber}
                  </span>

                  <h3 className="text-sm font-medium text-foreground m-0 truncate min-w-0 flex-1">
                    {res.title}
                  </h3>

                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border shrink-0 ${
                      isPub
                        ? 'border-[#1aae39]/30 bg-[#1aae39]/10 text-[#13852c] dark:text-[#4ade80]'
                        : isArch
                        ? 'border-[var(--notion-hairline)] bg-[var(--notion-canvas-soft)] text-[var(--notion-ink-muted)]'
                        : 'border-[#dd5b00]/30 bg-[#dd5b00]/10 text-[#793400] dark:text-[#fb923c]'
                    }`}
                  >
                    {statusLabel}
                  </span>
                </div>

                {/* Actions: Edit, Publish/Unpublish, Delete */}
                <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto sm:shrink-0">
                  <button
                    type="button"
                    disabled={busyResourceId === (res.id || res.resourceNumber)}
                    onClick={() => onEdit(res)}
                    className="notion-btn-utility inline-flex items-center justify-center gap-1 px-3 py-1.5 min-h-[36px] sm:min-h-0 text-[12px] font-medium cursor-pointer disabled:opacity-50"
                    aria-label={`Edit Resource ${res.resourceNumber}`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    disabled={busyResourceId === (res.id || res.resourceNumber)}
                    onClick={() => onTogglePublish(res)}
                    className={`px-3 py-1.5 min-h-[36px] sm:min-h-0 text-[12px] font-medium rounded-[8px] border cursor-pointer disabled:opacity-50 ${
                      isPub
                        ? 'border-[var(--notion-hairline)] bg-[var(--notion-surface)] hover:bg-[var(--notion-canvas-soft)] text-[var(--notion-ink-muted)] hover:text-[var(--notion-ink)]'
                        : 'border-[#1aae39]/30 bg-[#1aae39]/10 text-[#13852c] dark:text-[#4ade80] hover:bg-[#1aae39]/20'
                    }`}
                    aria-label={`${isPub ? 'Unpublish' : 'Publish'} Resource ${res.resourceNumber}`}
                  >
                    {busyResourceId === (res.id || res.resourceNumber)
                      ? 'Working...'
                      : isPub
                        ? 'Unpublish'
                        : 'Publish'}
                  </button>

                  <button
                    type="button"
                    disabled={busyResourceId === (res.id || res.resourceNumber)}
                    onClick={() => setDeleteTarget(res)}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 min-h-[36px] sm:min-h-0 text-[12px] font-medium rounded-[8px] border border-destructive/20 bg-destructive/5 hover:bg-destructive/15 text-destructive cursor-pointer disabled:opacity-50"
                    aria-label={`Delete Resource ${res.resourceNumber}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80">
          <div className="w-full max-w-sm p-6 rounded-[16px] border border-[var(--notion-hairline)] bg-[var(--notion-surface)] shadow-[var(--shadow-notion-elevated)] space-y-4">
            <h3 className="text-base font-semibold text-foreground m-0">Delete Resource</h3>
            <p className="text-xs text-muted-foreground m-0 leading-relaxed">
              Permanently delete <strong>NO. {deleteTarget.resourceNumber}</strong> ({deleteTarget.title})?
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="notion-btn-utility px-3.5 py-1.5 text-[13px] font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDelete(deleteTarget.id || deleteTarget.resourceNumber);
                  setDeleteTarget(null);
                }}
                className="px-4 py-1.5 text-[13px] font-medium rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
