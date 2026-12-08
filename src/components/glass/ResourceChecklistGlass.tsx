import React, { useEffect, useState } from 'react';
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { toast } from '@/components/liquid-glass/glass-toast';
import { GlassSurfaceCard } from './GlassSurfaceCard';
import { TINTED_SECONDARY_CLASS } from './glassOptics';

interface ResourceChecklistGlassProps {
  resourceKey: string;
  items: string[];
}

export const ResourceChecklistGlass: React.FC<ResourceChecklistGlassProps> = ({
  resourceKey,
  items,
}) => {
  const storageKey = `aakashdas_checklist_${resourceKey}`;
  const [checkedMap, setCheckedMap] = useState<Record<number, boolean>>({});
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          setCheckedMap(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }

    return () => observer.disconnect();
  }, [storageKey]);

  if (!items || items.length === 0) return null;

  const updateChecked = (idx: number, next: boolean) => {
    setCheckedMap((prev) => {
      const updated = { ...prev, [idx]: next };
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch {
        // ignore storage quota errors
      }
      return updated;
    });
  };

  const completedCount = items.reduce((acc, _, i) => acc + (checkedMap[i] ? 1 : 0), 0);

  const handleReset = () => {
    setCheckedMap({});
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
    toast.info('Progress checklist cleared');
  };

  return (
    <GlassSurfaceCard className="resource-checklist-card p-6 flex flex-col gap-4 text-left">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5">
          <h2 className="type-title text-[17px] text-[var(--ink-primary)] m-0">
            Progress Checklist
          </h2>
          <span className="badge-pill">
            {completedCount} / {items.length}
          </span>
        </div>

        {completedCount > 0 && (
          <GlassButton
            type="button"
            size="sm"
            material="tinted"
            tempo="quick"
            onClick={handleReset}
            className={`${TINTED_SECONDARY_CLASS} font-medium`}
          >
            Reset
          </GlassButton>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {items.map((itemText, idx) => (
          <div key={idx} className="checklist-checkbox-wrap flex items-start py-0.5">
            <Checkbox
              size="md"
              theme={isDark ? 'dark' : 'light'}
              color="#0066CC"
              checked={Boolean(checkedMap[idx])}
              onChange={(next) => updateChecked(idx, next)}
              label={itemText}
            />
          </div>
        ))}
      </div>
    </GlassSurfaceCard>
  );
};

export default ResourceChecklistGlass;
