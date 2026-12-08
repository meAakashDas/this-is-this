import React, { useEffect, useState } from 'react';
import { getResponsiveGridClass } from '@/utils/gridLayout';
import { getResourcePublicUrl } from '@/utils/resourceSearch';
import { GlassSurfaceCard } from './GlassSurfaceCard';
import { GlassLinkButton } from './GlassLinkButton';

export interface FeaturedResourceItem {
  id?: string;
  resourceNumber: string;
  title: string;
  description?: string;
}

interface FeaturedResourcesGlassProps {
  resources: FeaturedResourceItem[];
}

export const FeaturedResourcesGlass: React.FC<FeaturedResourcesGlassProps> = ({
  resources,
}) => {
  const [items, setItems] = useState<FeaturedResourceItem[]>(resources);

  useEffect(() => {
    setItems(resources);
  }, [resources]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<FeaturedResourceItem[]>).detail;
      if (Array.isArray(detail)) {
        setItems(detail);
      }
    };
    window.addEventListener('risepaisa:featured-resources-updated', handler);
    return () => window.removeEventListener('risepaisa:featured-resources-updated', handler);
  }, []);

  return (
    <>
      <div
        className={`featured-list ${getResponsiveGridClass(items.length, 3)}`}
        role="list"
      >
        {items.map((res) => {
          const href = getResourcePublicUrl({ id: res.id, resourceNumber: res.resourceNumber });
          return (
            <GlassSurfaceCard
              key={res.id || res.resourceNumber}
              role="listitem"
              data-featured-resource-number={res.resourceNumber}
              data-featured-resource-id={res.id || res.resourceNumber}
              className="featured-card group flex flex-col h-full p-6 text-left transition-all duration-150"
            >
              <div className="flex flex-col flex-1">
                <div className="card-meta-row flex items-center justify-between gap-2 mb-3.5">
                  <span className="res-num-badge badge-pill">
                    NO. {res.resourceNumber}
                  </span>
                </div>

                <h3 className="card-title type-h3 m-0 mb-2">
                  <a
                    href={href}
                    className="featured-card-link no-underline text-[var(--ink-primary)] visited:text-[var(--ink-primary)] group-hover:text-[var(--accent-text)] transition-colors"
                    aria-label={`Resource ${res.resourceNumber}: ${res.title}`}
                  >
                    {res.title}
                  </a>
                </h3>

                <p className="card-desc type-body-sm text-[var(--ink-muted)] line-clamp-3 break-words mb-5 flex-1 m-0 leading-relaxed">
                  {res.description}
                </p>

                <div className="card-footer flex items-center justify-end pt-2 mt-auto">
                  <GlassLinkButton
                    href={href}
                    label="Open"
                    size="sm"
                    variant="secondary"
                    icon="arrow-right"
                    iconPosition="end"
                    linkClassName="card-action"
                    ariaLabel={`Open Resource ${res.resourceNumber}: ${res.title}`}
                  />
                </div>
              </div>
            </GlassSurfaceCard>
          );
        })}
      </div>

      <div className="featured-actions mt-6 sm:mt-7 flex justify-center">
        <GlassLinkButton
          href="/resources"
          label="View all"
          size="sm"
          variant="secondary"
          icon="arrow-right"
          iconPosition="end"
          linkClassName="view-all-link"
        />
      </div>
    </>
  );
};

export default FeaturedResourcesGlass;
