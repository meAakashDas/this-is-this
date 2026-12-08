import React, { useState } from 'react';
import {
  Monitor,
  Smartphone,
  ArrowRight,
  Mail,
} from 'lucide-react';
import { GlassTabs } from '../../liquid-glass/glass-tabs';
import type { HeroFormState } from './HeroEditor.tsx';
import type { FeaturedResourcesState } from './FeaturedResourcesEditor.tsx';
import type { FeaturedJournalState } from './FeaturedJournalEditor.tsx';
import type { SectionMeta } from './HomepageSectionsEditor.tsx';
import { resourcesData } from '../../../data/resources.ts';
import { getResponsiveGridClass } from '../../../utils/gridLayout.ts';

interface HomepagePreviewProps {
  hero: HeroFormState;
  sections: SectionMeta[];
  resourcesConfig: FeaturedResourcesState;
  journalConfig: FeaturedJournalState;
}

export const HomepagePreview: React.FC<HomepagePreviewProps> = ({
  hero,
  sections,
  resourcesConfig,
  journalConfig,
}) => {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');

  const isSectionVisible = (id: string) => {
    const sec = sections.find((s) => s.id === id);
    return sec ? sec.visible !== false : true;
  };

  const currentResourceIds = resourcesConfig.customResourceIds || [];

  return (
    <div className="space-y-4">
      {/* Viewport Toolbar */}
      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
        <div>
          <h3 className="text-base font-semibold text-[var(--ink-primary)] m-0">
            Live Preview
          </h3>
          <p className="text-xs text-[var(--ink-muted)] m-0">
            Preview homepage appearance on desktop and mobile viewports.
          </p>
        </div>

        <GlassTabs
          size="sm"
          aria-label="Preview viewport"
          value={device}
          onValueChange={setDevice}
          options={[
            {
              value: 'desktop',
              icon: <Monitor />,
              label: <span className="hidden sm:inline">Desktop</span>,
              'aria-label': 'Desktop preview',
            },
            {
              value: 'mobile',
              icon: <Smartphone />,
              label: <span className="hidden sm:inline">Mobile (390px)</span>,
              'aria-label': 'Mobile preview',
            },
          ]}
        />
      </div>

      {/* Frame Container */}
      <div className="flex justify-center bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[16px] p-4 sm:p-8 overflow-x-auto">
        <div
          className={`bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition-all duration-300 rounded-[14px] border border-[var(--border-hairline)] shadow-[var(--shadow-subtle)] overflow-hidden ${
            device === 'mobile' ? 'w-[390px] min-w-[390px]' : 'w-full max-w-4xl'
          }`}
        >
          {/* SECTION: Apple Editorial Canvas Hero */}
          {isSectionVisible('hero') && (
            <div className="bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)] px-5 sm:px-8 py-10 sm:py-12 text-center space-y-5">
              <div className="flex justify-center">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
                  <img
                    src={hero.heroPhotoUrl || '/images/aakash-das.webp'}
                    alt={hero.heroPhotoAlt || 'Aakash Das'}
                    className="w-full h-full object-cover object-[center_20%]"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/images/aakash-das.webp';
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2.5 max-w-lg mx-auto">
                <h1 className="type-display-2 text-[var(--ink-primary)] m-0">
                  {hero.heroHeadline || "I'm Aakash Das."}
                </h1>

                <p className="text-sm sm:text-base text-[var(--ink-muted)] m-0">
                  <span>{hero.heroRolePrefix || 'Founder of'}</span>{' '}
                  <span className="font-medium text-[var(--accent-text)]">
                    {hero.heroRoleBrand || 'RisePaisa'}
                  </span>
                  .
                </p>

                <p className="text-xs sm:text-sm text-[var(--ink-secondary)] m-0">
                  {hero.heroTagline || 'I love learning, building, and sharing.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                {hero.primaryCta.visible && (
                  <span className="inline-flex items-center gap-2 h-10 px-5 text-[14px] font-medium rounded-full bg-[var(--accent-solid)] text-white">
                    <span>{hero.primaryCta.text || 'Explore free resources'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                )}

                {hero.secondaryCta.visible && (
                  <span className="inline-flex items-center gap-2 h-10 px-5 text-[14px] font-medium rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)]">
                    <span>{hero.secondaryCta.text || 'About me'}</span>
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="p-5 sm:p-8 space-y-10">
            {/* SECTION: Open Finder */}
            {isSectionVisible('finder') && (
              <div className="max-w-md mx-auto text-center space-y-3">
                <h2 className="type-title text-[var(--ink-primary)] m-0">
                  Find Resources
                </h2>
                <div className="flex gap-2">
                  <input
                    type="text"
                    disabled
                    placeholder="Enter resource number"
                    className="flex-1 text-[14px] rounded-[10px] border border-[var(--border-input)] bg-[var(--bg-elevated)] px-3.5 py-2 text-[var(--ink-muted)]"
                  />
                  <button
                    type="button"
                    disabled
                    className="h-10 px-5 text-[14px] font-medium rounded-full bg-[var(--accent-solid)] text-white"
                  >
                    Find
                  </button>
                </div>
              </div>
            )}

            {/* SECTION: Featured Resources */}
            {isSectionVisible('featuredResources') && resourcesConfig.visible && (
              <div className="space-y-5 pt-6">
                <div className="text-center">
                  <h2 className="type-h2 text-[var(--ink-primary)] m-0">
                    {resourcesConfig.heading || 'Free Resources'}
                  </h2>
                </div>

                <div
                  className={
                    device === 'mobile'
                      ? 'grid grid-cols-1 gap-4'
                      : getResponsiveGridClass(currentResourceIds.length, 3)
                  }
                >
                  {currentResourceIds.map((resId) => {
                    const matched = resourcesData.find((r) => r.resourceNumber === resId);
                    const title = matched?.title || `Resource #${resId}`;
                    const desc = matched?.description || 'Educational resource and guide.';

                    return (
                      <div
                        key={resId}
                        className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 space-y-2.5 flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          <span className="badge-pill">
                            NO. {resId}
                          </span>
                          <h3 className="text-[16px] font-semibold text-[var(--ink-primary)] leading-snug m-0">
                            {title}
                          </h3>
                          <p className="text-[13px] text-[var(--ink-muted)] line-clamp-3 m-0">
                            {desc}
                          </p>
                        </div>

                        <div className="pt-2 flex justify-end">
                          <span className="text-[13px] font-medium text-[var(--accent-text)] inline-flex items-center gap-1">
                            <span>Open</span>
                            <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-center pt-1">
                  <span className="btn-secondary text-[13px] h-9 px-4 inline-flex items-center gap-1.5 shrink-0">
                    <span>View all</span>
                    <ArrowRight className="w-3 h-3 text-[var(--ink-muted)]" />
                  </span>
                </div>
              </div>
            )}

            {/* SECTION: Journal */}
            {isSectionVisible('journal') && journalConfig.visible && (
              <div className="border-t border-b border-[var(--border-hairline)] py-6 flex flex-col items-center text-center gap-4">
                <div className="space-y-1 max-w-xl">
                  <h2 className="type-title text-[var(--ink-primary)] m-0">
                    {journalConfig.heading || 'Journal'}
                  </h2>
                  <p className="text-[14px] text-[var(--ink-muted)] m-0">
                    {journalConfig.description ||
                      'Essays, research notes, and reflections on finance, technology, and building in Nepal.'}
                  </p>
                </div>

                <span className="btn-secondary text-[13px] h-9 px-4 inline-flex items-center gap-1.5 shrink-0">
                  <span>{journalConfig.ctaText || 'Read articles'}</span>
                  <ArrowRight className="w-3 h-3 text-[var(--ink-muted)]" />
                </span>
              </div>
            )}

            {/* SECTION: Contact */}
            {isSectionVisible('contact') && (
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="type-title text-[var(--ink-primary)] m-0">
                    Get in Touch
                  </h2>
                  <p className="text-[14px] text-[var(--ink-muted)] m-0">
                    Feel free to reach out directly via email or connect on social platforms.
                  </p>
                </div>

                <span className="btn-secondary text-[13px] h-9 px-4 inline-flex items-center gap-1.5 shrink-0">
                  <Mail className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
                  <span>contact@aakashdas.live</span>
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
