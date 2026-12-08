import React from 'react';
import { getResponsiveGridClass } from '@/utils/gridLayout';
import { GlassSurfaceCard } from './GlassSurfaceCard';
import { GlassLinkButton } from './GlassLinkButton';

export interface WorkCardItem {
  index: string;
  name: string;
  desc: string;
  link?: {
    text: string;
    url: string;
    isExternal?: boolean;
  };
}

export interface MediaCardItem {
  role: string;
  format?: string;
  show: string;
  desc: string;
}

export interface EducationCardItem {
  index: string;
  title: string;
  degree?: string;
  institution?: string;
  period?: string;
  desc?: string;
  status?: string;
}

export interface ExperienceCardItem {
  position: string;
  organization: string;
  period?: string;
  desc?: string;
  status?: string;
}

type AboutCardsGlassProps =
  | { kind: 'work'; items: WorkCardItem[] }
  | { kind: 'media'; items: MediaCardItem[] }
  | { kind: 'education'; items: EducationCardItem[] }
  | { kind: 'experience'; items: ExperienceCardItem[] };

export const AboutCardsGlass: React.FC<AboutCardsGlassProps> = (props) => {
  if (props.kind === 'work') {
    return (
      <div className={`cards-grid work-grid ${getResponsiveGridClass(props.items.length, 3)}`}>
        {props.items.map((work, idx) => (
          <GlassSurfaceCard
            key={`${work.index}-${idx}`}
            className="entry-card work-card p-6 flex flex-col gap-3 h-full text-left"
          >
            <div className="card-top-bar flex items-center justify-between gap-2">
              <span className="entry-index badge-pill">{work.index}</span>
            </div>
            <h3 className="card-title type-title text-[var(--ink-primary)] m-0">
              {work.name}
            </h3>
            <p className="card-detail type-body-sm text-[var(--ink-muted)] leading-relaxed m-0 flex-1">
              {work.desc}
            </p>
            {work.link?.text && (
              <div className="card-link-wrap pt-2 mt-auto">
                <GlassLinkButton
                  href={work.link.url}
                  external={work.link.isExternal}
                  label={work.link.text}
                  size="sm"
                  variant="secondary"
                  icon={work.link.isExternal ? 'arrow-up-right' : 'arrow-right'}
                  iconPosition="end"
                  linkClassName="entry-link"
                  ariaLabel={
                    work.link.isExternal
                      ? `${work.link.text} (opens in a new tab)`
                      : work.link.text
                  }
                />
              </div>
            )}
          </GlassSurfaceCard>
        ))}
      </div>
    );
  }

  if (props.kind === 'media') {
    return (
      <div className={`media-cards-list ${getResponsiveGridClass(props.items.length, 2)}`}>
        {props.items.map((m, idx) => (
          <GlassSurfaceCard
            key={`${m.show}-${idx}`}
            className="media-feature-card p-6 flex flex-col gap-3 h-full text-left"
          >
            <div className="media-card-header flex items-center justify-between gap-2">
              <div className="media-badge-group flex items-center gap-2.5 flex-wrap">
                <span className="card-role-badge media-role-badge badge-pill">
                  {m.role}
                </span>
                <span className="media-format-tag type-caption text-[var(--ink-muted)]">
                  {m.format || 'Featured Interview'}
                </span>
              </div>
            </div>
            <div className="media-card-body flex flex-col gap-1.5">
              <h3 className="media-show-title type-title text-[var(--ink-primary)] m-0">
                {m.show}
              </h3>
              <p className="media-show-desc type-body-sm text-[var(--ink-muted)] leading-relaxed m-0 max-w-2xl">
                {m.desc}
              </p>
            </div>
          </GlassSurfaceCard>
        ))}
      </div>
    );
  }

  if (props.kind === 'education') {
    return (
      <div className={`cards-grid education-grid ${getResponsiveGridClass(props.items.length, 2)}`}>
        {props.items.map((edu, idx) => (
          <GlassSurfaceCard
            key={`${edu.index}-${idx}`}
            className="entry-card education-card p-6 flex flex-col gap-2.5 h-full text-left"
          >
            <div className="card-top-bar flex items-center justify-between gap-2 mb-1">
              <span className="entry-index badge-pill">{edu.index}</span>
              {edu.period && (
                <span className="edu-period-tag type-caption tabular-nums text-[var(--ink-muted)]">
                  {edu.period}
                </span>
              )}
            </div>
            <h3 className="card-title type-title text-[var(--ink-primary)] m-0">
              {edu.title}
            </h3>
            {edu.degree && (
              <p className="edu-degree-line type-body-sm font-medium text-[var(--ink-secondary)] m-0">
                {edu.degree}
              </p>
            )}
            {edu.institution && (
              <p className="edu-institution-line type-caption text-[var(--ink-muted)] m-0">
                {edu.institution}
              </p>
            )}
            {edu.desc && (
              <p className="card-detail type-body-sm text-[var(--ink-muted)] leading-relaxed m-0 flex-1">
                {edu.desc}
              </p>
            )}
            {edu.status && (
              <div className="edu-status-wrap inline-flex items-center gap-2 pt-3 mt-auto text-[13px] font-medium text-[var(--status-success)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-success)] shrink-0" aria-hidden="true" />
                <span className="status-text">{edu.status.replace(/\.+$/, '')}</span>
              </div>
            )}
          </GlassSurfaceCard>
        ))}
      </div>
    );
  }

  return (
    <div className={`cards-grid experience-grid ${getResponsiveGridClass(props.items.length, 2)}`}>
      {props.items.map((exp, eIdx) => (
        <GlassSurfaceCard
          key={`${exp.position}-${eIdx}`}
          className="entry-card experience-card p-6 flex flex-col gap-2.5 h-full text-left"
        >
          <div className="card-top-bar flex items-center justify-between gap-2 mb-1">
            <span className="entry-index badge-pill">
              {String(eIdx + 1).padStart(2, '0')}
            </span>
            {exp.period && (
              <span className="exp-period-tag type-caption tabular-nums text-[var(--ink-muted)]">
                {exp.period}
              </span>
            )}
          </div>
          <h3 className="card-title type-title text-[var(--ink-primary)] m-0">
            {exp.position}
          </h3>
          <p className="exp-org-line type-body-sm font-medium text-[var(--ink-secondary)] m-0">
            {exp.organization}
          </p>
          {exp.desc && (
            <p className="card-detail type-body-sm text-[var(--ink-muted)] leading-relaxed m-0 flex-1">
              {exp.desc}
            </p>
          )}
          {exp.status && (
            <div className="exp-status-wrap inline-flex items-center gap-2 pt-3 mt-auto text-[13px] font-medium text-[var(--status-success)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-success)] shrink-0" aria-hidden="true" />
              <span className="status-text">{exp.status.replace(/\.+$/, '')}</span>
            </div>
          )}
        </GlassSurfaceCard>
      ))}
    </div>
  );
};

export default AboutCardsGlass;
