import React, { useEffect, useMemo, useState } from 'react';
import { GlassTabs } from '@/components/liquid-glass/glass-tabs';
import { getResponsiveGridClass } from '@/utils/gridLayout';
import { getResourcePublicUrl } from '@/utils/resourceSearch';
import { GlassSurfaceCard } from './GlassSurfaceCard';
import { GlassLinkButton } from './GlassLinkButton';

export interface ResourceCatalogItem {
  id?: string;
  resourceNumber: string;
  title: string;
  descriptionText: string;
  category?: string;
}

interface ResourcesLibraryGlassProps {
  resources: ResourceCatalogItem[];
}

export const ResourcesLibraryGlass: React.FC<ResourcesLibraryGlassProps> = ({
  resources,
}) => {
  const [items, setItems] = useState<ResourceCatalogItem[]>(resources);

  useEffect(() => {
    setItems(resources);
  }, [resources]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<ResourceCatalogItem[]>).detail;
      if (Array.isArray(detail)) {
        setItems(detail);
      }
    };
    window.addEventListener('risepaisa:resources-updated', handler);
    return () => window.removeEventListener('risepaisa:resources-updated', handler);
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(
        items
          .map((r) => r.category?.trim())
          .filter((c): c is string => Boolean(c))
      )
    );
    return unique;
  }, [items]);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const filtered = useMemo(() => {
    if (selectedCategory === 'all' || categories.length <= 1) return items;
    return items.filter((r) => r.category?.trim() === selectedCategory);
  }, [items, selectedCategory, categories.length]);

  const tabOptions = useMemo(
    () => [
      { value: 'all', label: 'All' },
      ...categories.map((c) => ({ value: c, label: c })),
    ],
    [categories]
  );

  if (items.length === 0) {
    return (
      <GlassSurfaceCard className="empty-resources-card p-12 text-center text-[var(--ink-muted)] type-body-md">
        <p className="empty-resources-text m-0">No resources published yet.</p>
      </GlassSurfaceCard>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {categories.length > 1 && (
        <div className="flex justify-center">
          <GlassTabs
            options={tabOptions}
            value={selectedCategory}
            onValueChange={setSelectedCategory}
            aria-label="Filter resources by category"
            size="md"
          />
        </div>
      )}

      <div
        className={`resources-library-grid ${getResponsiveGridClass(filtered.length, 3)}`}
        role="list"
      >
        {filtered.map((res) => {
          const href = getResourcePublicUrl({ id: res.id, resourceNumber: res.resourceNumber });
          return (
            <GlassSurfaceCard
              key={res.id || res.resourceNumber}
              role="listitem"
              data-resource-number={res.resourceNumber}
              data-resource-id={res.id || res.resourceNumber}
              className="resource-row-card group flex flex-col h-full p-6 text-left"
            >
              <div className="flex flex-col flex-1">
                <div className="resource-card-header flex items-center justify-between gap-2 mb-3.5">
                  <span className="resource-num badge-pill">
                    NO. {res.resourceNumber}
                  </span>
                </div>

                <div className="resource-card-body flex-1 flex flex-col mb-5">
                  <h3 className="resource-title type-title m-0 mb-2">
                    <a
                      href={href}
                      className="resource-card-link no-underline text-[var(--ink-primary)] visited:text-[var(--ink-primary)] group-hover:text-[var(--accent-text)] transition-colors"
                      aria-label={`Open Resource ${res.resourceNumber}: ${res.title}`}
                    >
                      {res.title}
                    </a>
                  </h3>
                  <p className="resource-desc type-body-sm text-[var(--ink-muted)] leading-relaxed m-0 flex-1 line-clamp-3 break-words">
                    {res.descriptionText}
                  </p>
                </div>

                <div className="resource-card-footer flex items-center justify-end pt-2 mt-auto text-[14px]">
                  <GlassLinkButton
                    href={href}
                    label="Open"
                    size="sm"
                    variant="secondary"
                    icon="arrow-right"
                    iconPosition="end"
                    linkClassName="resource-open-action"
                    ariaLabel={`Open Resource ${res.resourceNumber}: ${res.title}`}
                  />
                </div>
              </div>
            </GlassSurfaceCard>
          );
        })}
      </div>
    </div>
  );
};

export default ResourcesLibraryGlass;
