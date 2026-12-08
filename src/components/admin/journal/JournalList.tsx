import React, { useState, useMemo } from 'react';
import {
  FileText,
  Search,
  Edit3,
  AlertCircle,
} from 'lucide-react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Delete02Icon, PlusSignIcon } from '@hugeicons/core-free-icons';
import { GlassButton } from '../../liquid-glass/glass-button';
import { GlassInput } from '../../liquid-glass/glass-input';
import { GlassTabs } from '../../liquid-glass/glass-tabs';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogIcon,
  GlassDialogTitle,
} from '../../liquid-glass/glass-dialog';
import type { JournalDocument, JournalStatus } from '../../../types/cms/journal.ts';

interface JournalListProps {
  articles: JournalDocument[];
  onCreate: () => void;
  onEdit: (slug: string) => void;
  onTogglePublish: (slug: string) => void;
  onDelete: (slug: string) => void;
  isDevPreview?: boolean;
}

export const JournalList: React.FC<JournalListProps> = ({
  articles,
  onCreate,
  onEdit,
  onTogglePublish,
  onDelete,
  isDevPreview = false,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [deleteConfirmSlug, setDeleteConfirmSlug] = useState<string | null>(null);

  const filteredArticles = useMemo(() => {
    return articles.filter((art) => {
      const currentStatus: JournalStatus = art.status || (art.published ? 'published' : 'draft');
      if (statusFilter === 'published' && currentStatus !== 'published') return false;
      if (statusFilter === 'draft' && currentStatus !== 'draft') return false;

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const titleMatch = (art.title || '').toLowerCase().includes(q);
        const excerptMatch = (art.excerpt || '').toLowerCase().includes(q);
        const slugMatch = (art.slug || '').toLowerCase().includes(q);
        if (!titleMatch && !excerptMatch && !slugMatch) return false;
      }

      return true;
    });
  }, [articles, searchTerm, statusFilter]);

  return (
    <div className="space-y-6">
      {isDevPreview && (
        <div className="p-3.5 rounded-[12px] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)] text-[13px]">
          <strong>Development Preview Mode:</strong> Changes are preserved locally until Google Sign-In.
        </div>
      )}

      {/* Header & Create CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2 m-0">
          <FileText className="w-5 h-5 text-primary" />
          Journal & Articles
        </h2>

        <GlassButton
          type="button"
          size="sm"
          material="tinted"
          onClick={onCreate}
          icon={<HugeiconsIcon icon={PlusSignIcon} />}
          className="w-full sm:w-auto bg-[var(--accent-solid)] text-white hover:bg-[var(--accent-solid-hover)] active:bg-[var(--accent-solid-active)] font-medium shrink-0"
        >
          <span>Create Article</span>
        </GlassButton>
      </div>

      {/* LiquidGlass Search & Status Filter (consistent 40px row height) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <GlassInput
            type="text"
            size="md"
            material="tinted"
            clearable
            clearLabel="Clear search"
            start={<Search className="text-[var(--ink-muted)]" />}
            value={searchTerm}
            onValueChange={setSearchTerm}
            placeholder="Search articles by title or excerpt..."
            className="w-full rounded-[10px] border border-[var(--border-input)] bg-[var(--bg-elevated)] text-[var(--ink-primary)]"
            inputClassName="text-[13.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-faint)]"
          />
        </div>

        <GlassTabs
          size="lg"
          aria-label="Filter journal articles by status"
          value={statusFilter}
          onValueChange={setStatusFilter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'published', label: 'Published' },
            { value: 'draft', label: 'Draft' },
          ]}
        />
      </div>

      {/* Simple Article List */}
      <div className="space-y-3">
        {filteredArticles.length === 0 ? (
          <div className="p-10 text-center border border-dashed border-[var(--border-hairline)] rounded-[16px] bg-[var(--bg-elevated)] text-[var(--ink-muted)]">
            <FileText className="w-9 h-9 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-medium text-foreground m-0">No articles found</p>
            <p className="text-xs text-muted-foreground mt-1 m-0">
              {searchTerm || statusFilter !== 'all'
                ? 'Try clearing your search or status filter.'
                : 'Click "Create Article" to write your first journal entry.'}
            </p>
          </div>
        ) : (
          filteredArticles.map((art) => {
            const isPub = Boolean(art.published || art.status === 'published');

            return (
              <div
                key={art.slug}
                className="article-card p-4 sm:p-5 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:shadow-[var(--shadow-subtle)] transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                data-article-slug={art.slug}
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-semibold text-foreground m-0 truncate">
                      {art.title}
                    </h3>
                    <span
                      className={`text-[11px] font-mono px-2 py-0.5 rounded-md border shrink-0 ${
                        isPub
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {isPub ? 'PUBLISHED' : 'DRAFT'}
                    </span>
                  </div>

                  {art.excerpt && (
                    <p className="text-xs text-muted-foreground line-clamp-2 m-0 max-w-3xl">
                      {art.excerpt}
                    </p>
                  )}
                </div>

                {/* Essential Actions: Edit, Publish/Unpublish, Delete */}
                <div className="flex items-center gap-2 flex-wrap w-full md:w-auto md:shrink-0 md:self-center">
                  <GlassButton
                    type="button"
                    size="sm"
                    material="tinted"
                    onClick={() => onEdit(art.slug)}
                    icon={<Edit3 />}
                    className="bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:bg-[var(--border-hairline)] font-medium"
                    aria-label={`Edit Article ${art.slug}`}
                  >
                    <span>Edit</span>
                  </GlassButton>

                  <GlassButton
                    type="button"
                    size="sm"
                    material="tinted"
                    onClick={() => onTogglePublish(art.slug)}
                    className={
                      isPub
                        ? 'bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] font-medium'
                        : 'bg-[var(--status-success-bg)] text-[var(--status-success)] font-medium'
                    }
                    aria-label={isPub ? 'Unpublish article' : 'Publish article'}
                  >
                    <span>{isPub ? 'Unpublish' : 'Publish'}</span>
                  </GlassButton>

                  <GlassButton
                    type="button"
                    size="sm"
                    material="tinted"
                    onClick={() => setDeleteConfirmSlug(art.slug)}
                    className="w-8 !px-0 bg-destructive/10 text-destructive hover:bg-destructive/20 shrink-0"
                    aria-label={`Delete Article ${art.slug}`}
                  >
                    <HugeiconsIcon icon={Delete02Icon} />
                  </GlassButton>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <GlassDialog
        alert
        open={Boolean(deleteConfirmSlug)}
        onOpenChange={(open) => {
          if (!open) setDeleteConfirmSlug(null);
        }}
      >
        <GlassDialogContent className="text-[var(--ink-primary)]">
          <GlassDialogIcon className="text-destructive">
            <AlertCircle className="w-6 h-6" />
          </GlassDialogIcon>
          <GlassDialogTitle>Delete Article</GlassDialogTitle>
          <GlassDialogDescription>
            {deleteConfirmSlug
              ? `Delete article /journal/${deleteConfirmSlug}? This permanently removes it from the website and database.`
              : ''}
          </GlassDialogDescription>
          <GlassDialogFooter>
            <GlassDialogClose variant="quiet" onClick={() => setDeleteConfirmSlug(null)}>
              Cancel
            </GlassDialogClose>
            <GlassDialogClose
              variant="destructive"
              onClick={() => {
                if (deleteConfirmSlug) {
                  onDelete(deleteConfirmSlug);
                  setDeleteConfirmSlug(null);
                }
              }}
            >
              Delete Article
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
    </div>
  );
};
