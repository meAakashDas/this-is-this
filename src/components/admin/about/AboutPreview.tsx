import React, { useState } from 'react';
import {
  Monitor,
  Smartphone,
  ArrowRight,
  ArrowUpRight,
  Mail,
  Calendar,
} from 'lucide-react';
import { GlassTabs } from '../../liquid-glass/glass-tabs';
import type {
  CmsWorkEntry,
  CmsMediaEntry,
  CmsEducationEntry,
  CmsExperienceEntry,
  AboutPageDocument,
} from '../../../types/cms/pages.ts';

interface AboutPreviewProps {
  title: string;
  introParagraphs: string[];
  workEntries: CmsWorkEntry[];
  mediaEntries: CmsMediaEntry[];
  educationEntries: CmsEducationEntry[];
  experienceEntries: CmsExperienceEntry[];
  contact: AboutPageDocument['contact'];
  sectionOrder: string[];
  sectionVisibility: Record<string, boolean>;
}

const DEFAULT_ORDER = ['intro', 'work', 'media', 'education', 'experience', 'contact'];

export const AboutPreview: React.FC<AboutPreviewProps> = ({
  title,
  introParagraphs,
  workEntries,
  mediaEntries,
  educationEntries,
  experienceEntries,
  contact,
  sectionOrder,
  sectionVisibility,
}) => {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');

  const currentOrder = sectionOrder.length > 0 ? sectionOrder : DEFAULT_ORDER;
  const isSectionVisible = (id: string) => sectionVisibility[id] !== false;

  return (
    <div className="space-y-4">
      {/* Viewport Toolbar */}
      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3 gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[var(--ink-muted)]">Preview Device:</span>
          <GlassTabs
            size="sm"
            aria-label="Preview Device"
            value={device}
            onValueChange={setDevice}
            options={[
              { value: 'desktop', icon: <Monitor />, label: 'Desktop' },
              { value: 'mobile', icon: <Smartphone />, label: 'Mobile (390px)' },
            ]}
          />
        </div>

        <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
          <span className="w-2 h-2 rounded-full bg-[var(--status-success)]"></span>
          <span>Live Preview · {device === 'desktop' ? 'Fluid Width' : '390px Viewport'}</span>
        </div>
      </div>

      {/* Preview Container Frame */}
      <div className="flex justify-center bg-[var(--bg-surface)] rounded-[14px] p-4 md:p-6 border border-[var(--border-hairline)] overflow-x-auto">
        <div
          className={`transition-all duration-200 bg-[var(--bg-canvas)] text-[var(--ink-primary)] rounded-[12px] shadow-[var(--shadow-elevated)] border border-[var(--border-hairline)] overflow-hidden ${
            device === 'desktop' ? 'w-full max-w-4xl' : 'w-[390px] min-w-[390px]'
          }`}
        >
          {/* Mock Browser Header */}
          <div className="px-4 py-2.5 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--border-strong)]"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--border-strong)]"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--border-strong)]"></span>
            </div>
            <div className="text-[11px] font-mono text-[var(--ink-muted)] bg-[var(--bg-elevated)] px-4 py-0.5 rounded-md border border-[var(--border-hairline)]">
              aakashdas.live/about
            </div>
            <div className="w-10"></div>
          </div>

          {/* Rendered About Page Preview Content */}
          <div className="p-6 md:p-10 space-y-8">
            {currentOrder.map((sectionId) => {
              if (!isSectionVisible(sectionId)) return null;

              if (sectionId === 'intro') {
                return (
                  <div key="intro" className="space-y-4">
                    <h1 className="type-h1 text-[var(--ink-primary)]">
                      {title || 'About Aakash Das'}
                    </h1>
                    <div className="space-y-3 max-w-3xl text-sm md:text-base leading-relaxed text-[var(--ink-muted)]">
                      {introParagraphs.length > 0 ? (
                        introParagraphs.map((para, i) => (
                          <p key={i} className={i === 0 ? 'text-[var(--ink-primary)] font-normal' : ''}>
                            {para}
                          </p>
                        ))
                      ) : (
                        <p className="text-[var(--ink-muted)] italic">No bio paragraphs added yet.</p>
                      )}
                    </div>
                    <div className="h-px bg-[var(--border-hairline)] w-full mt-6" />
                  </div>
                );
              }

              if (sectionId === 'work') {
                const visibleWorks = workEntries.filter((w) => w.visible);
                if (visibleWorks.length === 0) return null;

                return (
                  <div key="work" className="space-y-4">
                    <h2 className="type-h2 text-[var(--ink-primary)]">
                      My Work
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {visibleWorks.map((work) => (
                        <div
                          key={work.id || work.index}
                          className="surface-card p-5 flex flex-col justify-between"
                        >
                          <div>
                            <span className="badge-pill mb-2 inline-block">
                              {work.index}
                            </span>
                            <h3 className="text-base font-semibold text-[var(--ink-primary)] mb-1">
                              {work.name}
                            </h3>
                            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                              {work.desc}
                            </p>
                          </div>
                          {work.link && work.link.text && (
                            <div className="pt-3 mt-3 border-t border-[var(--border-hairline)] flex items-center gap-1 text-[13px] font-medium text-[var(--accent-text)]">
                              <span>{work.link.text}</span>
                              {work.link.isExternal ? (
                                <ArrowUpRight className="w-3 h-3 text-[var(--ink-muted)]" />
                              ) : (
                                <ArrowRight className="w-3 h-3 text-[var(--ink-muted)]" />
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="h-px bg-[var(--border-hairline)] w-full mt-6" />
                  </div>
                );
              }

              if (sectionId === 'media') {
                const visibleMedia = mediaEntries.filter((m) => m.visible);
                if (visibleMedia.length === 0) return null;

                return (
                  <div key="media" className="space-y-4">
                    <h2 className="type-h2 text-[var(--ink-primary)]">
                      Conversations & Media
                    </h2>
                    <div className="space-y-3">
                      {visibleMedia.map((media) => (
                        <div
                          key={media.id}
                          className="surface-card p-5 space-y-2"
                        >
                          <div className="flex items-center gap-2">
                            <span className="badge-pill">
                              {media.role}
                            </span>
                            <span className="text-xs text-[var(--ink-muted)]">
                              {media.format}
                            </span>
                          </div>
                          <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                            {media.show}
                          </h3>
                          <p className="text-xs text-[var(--ink-muted)] leading-relaxed max-w-2xl">
                            {media.desc}
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="h-px bg-[var(--border-hairline)] w-full mt-6" />
                  </div>
                );
              }

              if (sectionId === 'education') {
                const visibleEdus = educationEntries.filter((e) => e.visible);
                if (visibleEdus.length === 0) return null;

                return (
                  <div key="education" className="space-y-4">
                    <h2 className="type-h2 text-[var(--ink-primary)]">
                      Education
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {visibleEdus.map((edu) => (
                        <div
                          key={edu.id || edu.index}
                          className="surface-card p-5 flex flex-col justify-between space-y-2"
                        >
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="badge-pill">
                                {edu.index}
                              </span>
                              {edu.period && (
                                <span className="text-xs tabular-nums text-[var(--ink-muted)]">
                                  {edu.period}
                                </span>
                              )}
                            </div>
                            <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                              {edu.title}
                            </h3>
                            {edu.degree && (
                              <p className="text-xs font-medium text-[var(--ink-secondary)]">{edu.degree}</p>
                            )}
                            {edu.institution && (
                              <p className="text-xs text-[var(--ink-muted)]">{edu.institution}</p>
                            )}
                            {edu.desc && (
                              <p className="text-xs text-[var(--ink-muted)] leading-relaxed mt-1">{edu.desc}</p>
                            )}
                          </div>
                          {edu.status && (
                            <div className="inline-flex items-center gap-1.5 pt-2 text-[12px] text-[var(--status-success)] font-medium">
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-success)]"></span>
                              <span>{edu.status}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="h-px bg-[var(--border-hairline)] w-full mt-6" />
                  </div>
                );
              }

              if (sectionId === 'experience') {
                const visibleExps = experienceEntries.filter((e) => e.visible);
                if (visibleExps.length === 0) return null;

                return (
                  <div key="experience" className="space-y-4">
                    <h2 className="type-h2 text-[var(--ink-primary)]">
                      Professional Experience
                    </h2>
                    <div className="space-y-3">
                      {visibleExps.map((exp) => (
                        <div
                          key={exp.id}
                          className="surface-card p-4 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[var(--ink-primary)]">
                              {exp.position} at {exp.organization}
                            </span>
                            {exp.period && (
                              <span className="text-xs text-[var(--ink-muted)] flex items-center gap-1 shrink-0">
                                <Calendar className="w-3 h-3" />
                                {exp.period}
                              </span>
                            )}
                          </div>
                          {exp.desc && (
                            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">{exp.desc}</p>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="h-px bg-[var(--border-hairline)] w-full mt-6" />
                  </div>
                );
              }

              if (sectionId === 'contact' && contact.visible) {
                return (
                  <div key="contact" className="space-y-4 pt-2">
                    <h2 className="type-h2 text-[var(--ink-primary)]">
                      Get in Touch
                    </h2>
                    <div className="flex items-center gap-3 flex-wrap">
                      {contact.showEmail && (
                        <div className="btn-primary inline-flex items-center gap-2 h-10 px-5 text-[14px]">
                          <Mail className="w-3.5 h-3.5" />
                          <span>contact@aakashdas.live</span>
                        </div>
                      )}
                      {contact.showSocial && (
                        <div className="flex items-center gap-2 flex-wrap">
                          {['YouTube', 'Instagram', 'LinkedIn', 'X'].map((plat) => (
                            <div
                              key={plat}
                              className="btn-utility rounded-full inline-flex items-center gap-1 h-9 px-3.5 text-[13px]"
                            >
                              <span>{plat}</span>
                              <ArrowUpRight className="w-3 h-3 text-[var(--ink-muted)]" />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              return null;
            })}

            <div className="pt-8 pb-2 text-center">
              <span className="text-[12px] font-normal text-[var(--ink-muted)] cursor-default">
                Sign in
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
