import React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { GlassButton } from '../../liquid-glass/glass-button';

export interface SectionMeta {
  id: string;
  name: string;
  description: string;
  visible: boolean;
}

export const FIXED_HOMEPAGE_SECTIONS: Omit<SectionMeta, 'visible'>[] = [
  {
    id: 'hero',
    name: 'Hero Section',
    description: 'Profile portrait, main headline, role tagline, and action buttons.',
  },
  {
    id: 'finder',
    name: 'Resource Lookup',
    description: 'Numerical input for direct educational resource lookup.',
  },
  {
    id: 'featuredResources',
    name: 'Free Resources',
    description: 'Grid of selected featured educational resource cards.',
  },
  {
    id: 'journal',
    name: 'Journal',
    description: 'Editorial article preview card linking to the journal.',
  },
  {
    id: 'contact',
    name: 'Get in Touch',
    description: 'Email contact button and verified social media links.',
  },
];

interface HomepageSectionsEditorProps {
  sections: SectionMeta[];
  onChange: (updated: SectionMeta[]) => void;
}

export const HomepageSectionsEditor: React.FC<HomepageSectionsEditorProps> = ({
  sections,
  onChange,
}) => {
  // Ensure we always represent the 5 fixed sections in order
  const activeSections = FIXED_HOMEPAGE_SECTIONS.map((fixed) => {
    const found = sections.find((s) => s.id === fixed.id);
    return {
      ...fixed,
      visible: found ? found.visible !== false : true,
    };
  });

  const handleToggle = (id: string) => {
    const updated = activeSections.map((sec) =>
      sec.id === id ? { ...sec, visible: !sec.visible } : sec
    );
    onChange(updated);
  };

  return (
    <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 space-y-3">
      <h3 className="type-title text-[16px] text-[var(--ink-primary)] m-0">Section Visibility</h3>

      <div className="space-y-2">
        {activeSections.map((sec, index) => (
          <div
            key={sec.id}
            className={`flex items-center justify-between gap-4 p-3 rounded-[8px] border ${
              sec.visible
                ? 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] opacity-70'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-[12px] font-semibold text-[var(--ink-muted)] shrink-0">
                0{index + 1}
              </span>
              <span className="text-[13px] font-medium text-[var(--ink-primary)] truncate">
                {sec.name}
              </span>
            </div>

            <GlassButton
              type="button"
              size="sm"
              material="tinted"
              onClick={() => handleToggle(sec.id)}
              className="bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:bg-[var(--border-hairline)] font-medium shrink-0"
              aria-label={`Toggle visibility of ${sec.name}`}
              icon={
                sec.visible ? (
                  <Eye className="text-[var(--status-success)]" />
                ) : (
                  <EyeOff className="text-[var(--ink-muted)]" />
                )
              }
            >
              <span>{sec.visible ? 'Visible' : 'Hidden'}</span>
            </GlassButton>
          </div>
        ))}
      </div>
    </div>
  );
};
