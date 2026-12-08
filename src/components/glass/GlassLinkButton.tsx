import React from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ArrowUpRight01Icon,
  Download01Icon,
  File02Icon,
  Search01Icon,
} from '@hugeicons/core-free-icons';
import { GlassButton, type GlassButtonSize } from '@/components/liquid-glass/glass-button';
import { TINTED_PRIMARY_CLASS, TINTED_SECONDARY_CLASS } from './glassOptics';

interface GlassLinkButtonProps {
  href: string;
  label: string;
  size?: GlassButtonSize;
  variant?: 'primary' | 'secondary';
  icon?: 'arrow-right' | 'arrow-left' | 'arrow-up-right' | 'download' | 'file' | 'search';
  iconPosition?: 'start' | 'end';
  external?: boolean;
  download?: string | boolean;
  linkClassName?: string;
  className?: string;
  ariaLabel?: string;
  onClick?: () => void;
}

const ICONS = {
  'arrow-right': ArrowRight01Icon,
  'arrow-left': ArrowLeft01Icon,
  'arrow-up-right': ArrowUpRight01Icon,
  download: Download01Icon,
  file: File02Icon,
  search: Search01Icon,
};

export const GlassLinkButton: React.FC<GlassLinkButtonProps> = ({
  href,
  label,
  size = 'md',
  variant = 'secondary',
  icon = 'arrow-right',
  iconPosition = 'end',
  external = false,
  download,
  linkClassName = '',
  className = '',
  ariaLabel,
  onClick,
}) => {
  const IconData = ICONS[icon];
  const paletteClass = variant === 'primary' ? TINTED_PRIMARY_CLASS : TINTED_SECONDARY_CLASS;
  const nudgeClass =
    icon === 'arrow-left'
      ? 'transition-transform duration-150 group-hover/link:-translate-x-0.5'
      : 'transition-transform duration-150 group-hover/link:translate-x-0.5';

  return (
    <GlassButton
      asChild
      size={size}
      material="tinted"
      tempo="quick"
      className={`${paletteClass} font-medium no-underline group/link ${className}`}
      icon={
        <span className={nudgeClass}>
          <HugeiconsIcon icon={IconData} />
        </span>
      }
      iconPosition={iconPosition}
    >
      <a
        href={href}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
        download={download === true ? '' : download || undefined}
        aria-label={ariaLabel}
        onClick={onClick}
        className={`${linkClassName} no-underline`.trim()}
      >
        <span>{label}</span>
      </a>
    </GlassButton>
  );
};

export default GlassLinkButton;
