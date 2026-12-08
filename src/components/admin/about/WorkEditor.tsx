import React, { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Delete02Icon, PlusSignIcon } from '@hugeicons/core-free-icons';
import { GlassButton } from '../../liquid-glass/glass-button';
import type { CmsWorkEntry } from '../../../types/cms/pages.ts';

interface WorkEditorProps {
  workEntries: CmsWorkEntry[];
  onChange: (updated: CmsWorkEntry[]) => void;
}

export const WorkEditor: React.FC<WorkEditorProps> = ({ workEntries, onChange }) => {
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newLinkText, setNewLinkText] = useState('');

  const handleUpdate = (index: number, field: keyof CmsWorkEntry, value: any) => {
    const updated = [...workEntries];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  const handleUpdateLink = (index: number, field: 'text' | 'url', value: string) => {
    const updated = [...workEntries];
    const currentLink = updated[index].link || { text: '', url: '', isExternal: false };
    const newLink = { ...currentLink, [field]: value };
    newLink.isExternal = newLink.url.startsWith('http');

    if (!newLink.url.trim() && !newLink.text.trim()) {
      updated[index] = { ...updated[index], link: undefined };
    } else {
      updated[index] = { ...updated[index], link: newLink };
    }
    onChange(updated);
  };

  const handleRemove = (index: number) => {
    const updated = workEntries
      .filter((_, i) => i !== index)
      .map((w, i) => ({
        ...w,
        order: i + 1,
        index: String(i + 1).padStart(2, '0'),
      }));
    onChange(updated);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDesc.trim()) return;

    const newEntry: CmsWorkEntry = {
      id: `work-${Date.now()}`,
      index: String(workEntries.length + 1).padStart(2, '0'),
      name: newTitle.trim(),
      desc: newDesc.trim(),
      order: workEntries.length + 1,
      visible: true,
      ...(newUrl.trim()
        ? {
            link: {
              text: newLinkText.trim() || `Visit ${newTitle.trim()}`,
              url: newUrl.trim(),
              isExternal: newUrl.trim().startsWith('http'),
            },
          }
        : {}),
    };

    onChange([...workEntries, newEntry]);
    setNewTitle('');
    setNewDesc('');
    setNewUrl('');
    setNewLinkText('');
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {workEntries.map((item, index) => (
          <div
            key={item.id || index}
            className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground truncate">
                {item.name || `Work #${index + 1}`}
              </span>
              <GlassButton
                type="button"
                size="sm"
                material="tinted"
                onClick={() => handleRemove(index)}
                aria-label={`Delete work item ${index + 1}`}
                className="w-8 !px-0 bg-destructive/10 text-destructive hover:bg-destructive/20 shrink-0"
              >
                <HugeiconsIcon icon={Delete02Icon} />
              </GlassButton>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1 sm:col-span-2">
                <label className="text-[11px] font-medium text-muted-foreground block">
                  Title
                </label>
                <input
                  type="text"
                  value={item.name}
                  onChange={(e) => handleUpdate(index, 'name', e.target.value)}
                  placeholder="Initiative name"
                  className="w-full text-[13px] rounded-[8px] border border-[var(--border-input)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[var(--ink-primary)] focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-tint)] focus:border-[var(--accent-solid)]"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-[11px] font-medium text-muted-foreground block">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={item.desc}
                  onChange={(e) => handleUpdate(index, 'desc', e.target.value)}
                  placeholder="Description..."
                  className="w-full text-[13px] leading-relaxed rounded-[8px] border border-[var(--border-input)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[var(--ink-primary)] focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-tint)] focus:border-[var(--accent-solid)] resize-y"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground block">
                  Link Label (Optional)
                </label>
                <input
                  type="text"
                  value={item.link?.text || ''}
                  onChange={(e) => handleUpdateLink(index, 'text', e.target.value)}
                  placeholder="e.g. Visit RisePaisa"
                  className="w-full text-[13px] rounded-[8px] border border-[var(--border-input)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[var(--ink-primary)] focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-tint)] focus:border-[var(--accent-solid)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground block">
                  Link URL (Optional)
                </label>
                <input
                  type="text"
                  value={item.link?.url || ''}
                  onChange={(e) => handleUpdateLink(index, 'url', e.target.value)}
                  placeholder="https://... or /resources"
                  className="w-full text-[13px] rounded-[8px] border border-[var(--border-input)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[var(--ink-primary)] focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-tint)] focus:border-[var(--accent-solid)]"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add Initiative */}
      <form onSubmit={handleAdd} className="pt-3 border-t border-border/60 space-y-2.5">
        <span className="text-xs font-medium text-foreground block">Add Work Item</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Initiative title"
            aria-label="New work title"
            className="w-full text-[13px] rounded-[8px] border border-[var(--border-input)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[var(--ink-primary)] focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-tint)] focus:border-[var(--accent-solid)] sm:col-span-2"
          />
          <textarea
            rows={2}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Brief description"
            aria-label="New work description"
            className="w-full text-[13px] rounded-[8px] border border-[var(--border-input)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[var(--ink-primary)] focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-tint)] focus:border-[var(--accent-solid)] resize-y sm:col-span-2"
          />
          <input
            type="text"
            value={newLinkText}
            onChange={(e) => setNewLinkText(e.target.value)}
            placeholder="Link label (optional)"
            className="w-full text-[13px] rounded-[8px] border border-[var(--border-input)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[var(--ink-primary)] focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-tint)] focus:border-[var(--accent-solid)]"
          />
          <input
            type="text"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            placeholder="URL (optional)"
            className="w-full text-[13px] rounded-[8px] border border-[var(--border-input)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[var(--ink-primary)] focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-tint)] focus:border-[var(--accent-solid)]"
          />
        </div>
        <GlassButton
          type="submit"
          size="sm"
          material="tinted"
          disabled={!newTitle.trim() || !newDesc.trim()}
          icon={<HugeiconsIcon icon={PlusSignIcon} />}
          className="bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:bg-[var(--border-hairline)] font-medium"
        >
          <span>Add Initiative</span>
        </GlassButton>
      </form>
    </div>
  );
};
