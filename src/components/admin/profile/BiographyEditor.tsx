import React, { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowUp01Icon,
  ArrowDown01Icon,
  Delete02Icon,
  PlusSignIcon,
} from '@hugeicons/core-free-icons';
import { GlassButton } from '../../liquid-glass/glass-button';
import { GlassButtonGroup, GlassButtonGroupItem } from '../../liquid-glass/glass-button-group';

interface BiographyEditorProps {
  paragraphs: string[];
  onChange: (paragraphs: string[]) => void;
}

export const BiographyEditor: React.FC<BiographyEditorProps> = ({
  paragraphs,
  onChange,
}) => {
  const [newParagraph, setNewParagraph] = useState('');

  const handleUpdateParagraph = (index: number, value: string) => {
    const updated = [...paragraphs];
    updated[index] = value;
    onChange(updated);
  };

  const handleRemoveParagraph = (index: number) => {
    if (paragraphs.length <= 1) return;
    onChange(paragraphs.filter((_, i) => i !== index));
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const updated = [...paragraphs];
    const temp = updated[index - 1];
    updated[index - 1] = updated[index];
    updated[index] = temp;
    onChange(updated);
  };

  const handleMoveDown = (index: number) => {
    if (index === paragraphs.length - 1) return;
    const updated = [...paragraphs];
    const temp = updated[index + 1];
    updated[index + 1] = updated[index];
    updated[index] = temp;
    onChange(updated);
  };

  const handleAddParagraph = () => {
    if (!newParagraph.trim()) return;
    onChange([...paragraphs, newParagraph.trim()]);
    setNewParagraph('');
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {paragraphs.map((p, index) => (
          <div
            key={index}
            className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-muted-foreground">
                Paragraph #{index + 1}
              </span>

              <div className="flex items-center gap-2">
                <GlassButtonGroup size="sm" material="tinted" aria-label={`Reorder paragraph ${index + 1}`}>
                  <GlassButtonGroupItem
                    title="Move up"
                    aria-label={`Move paragraph ${index + 1} up`}
                    disabled={index === 0}
                    onClick={() => handleMoveUp(index)}
                  >
                    <HugeiconsIcon icon={ArrowUp01Icon} />
                  </GlassButtonGroupItem>
                  <GlassButtonGroupItem
                    title="Move down"
                    aria-label={`Move paragraph ${index + 1} down`}
                    disabled={index === paragraphs.length - 1}
                    onClick={() => handleMoveDown(index)}
                  >
                    <HugeiconsIcon icon={ArrowDown01Icon} />
                  </GlassButtonGroupItem>
                </GlassButtonGroup>

                <GlassButton
                  type="button"
                  size="sm"
                  material="tinted"
                  title="Delete paragraph"
                  aria-label={`Delete paragraph ${index + 1}`}
                  disabled={paragraphs.length <= 1}
                  onClick={() => handleRemoveParagraph(index)}
                  className="w-8 !px-0 bg-destructive/10 text-destructive hover:bg-destructive/20"
                >
                  <HugeiconsIcon icon={Delete02Icon} />
                </GlassButton>
              </div>
            </div>

            <textarea
              rows={3}
              value={p}
              onChange={(e) => handleUpdateParagraph(index, e.target.value)}
              className="w-full text-[13px] leading-relaxed rounded-[8px] border border-[var(--border-input)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--ink-primary)] focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-tint)] focus:border-[var(--accent-solid)] resize-y"
              placeholder="Enter biography paragraph..."
            />
          </div>
        ))}
      </div>

      {/* Add Paragraph */}
      <div className="pt-2 space-y-2 border-t border-border/60">
        <label htmlFor="profile-new-paragraph" className="text-xs font-medium text-foreground block">
          Add Paragraph
        </label>
        <textarea
          id="profile-new-paragraph"
          rows={2}
          value={newParagraph}
          onChange={(e) => setNewParagraph(e.target.value)}
          placeholder="Write a new biography paragraph..."
          className="w-full text-[13px] leading-relaxed rounded-[8px] border border-[var(--border-input)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--ink-primary)] focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-tint)] focus:border-[var(--accent-solid)] resize-y"
        />
        <GlassButton
          type="button"
          size="sm"
          material="tinted"
          disabled={!newParagraph.trim()}
          onClick={handleAddParagraph}
          icon={<HugeiconsIcon icon={PlusSignIcon} />}
          className="bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:bg-[var(--border-hairline)] font-medium"
        >
          <span>Add Paragraph</span>
        </GlassButton>
      </div>
    </div>
  );
};
