import React from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Call02Icon, WhatsappIcon } from '@hugeicons/core-free-icons';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { TINTED_SECONDARY_CLASS } from './glassOptics';

interface FooterActionsGlassProps {
  phoneTel: string;
  whatsappHref: string;
}

export const FooterActionsGlass: React.FC<FooterActionsGlassProps> = ({
  phoneTel,
  whatsappHref,
}) => {
  return (
    <div
      className="footer-direct-actions flex items-center gap-2 flex-wrap justify-center lg:justify-end"
      aria-label="Direct Contact"
    >
      <GlassButton
        asChild
        size="sm"
        material="tinted"
        tempo="quick"
        className={`${TINTED_SECONDARY_CLASS} font-medium no-underline whitespace-nowrap shrink-0`}
        icon={<HugeiconsIcon icon={Call02Icon} />}
        iconPosition="start"
      >
        <a href={phoneTel} className="footer-action-btn no-underline" aria-label="Call me">
          <span>Call me</span>
        </a>
      </GlassButton>

      <GlassButton
        asChild
        size="sm"
        material="tinted"
        tempo="quick"
        className={`${TINTED_SECONDARY_CLASS} font-medium no-underline whitespace-nowrap shrink-0`}
        icon={<HugeiconsIcon icon={WhatsappIcon} />}
        iconPosition="start"
      >
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="footer-action-btn no-underline"
          aria-label="WhatsApp"
        >
          <span>WhatsApp</span>
        </a>
      </GlassButton>

      <a
        href="/admin"
        data-astro-prefetch="false"
        className="admin-sign-in-link inline-flex items-center h-8 px-2.5 text-[12.5px] font-normal text-[var(--ink-muted)] hover:text-[var(--accent-text)] transition-colors no-underline whitespace-nowrap shrink-0"
        aria-label="Admin Sign In"
      >
        Sign in
      </a>
    </div>
  );
};

export default FooterActionsGlass;
