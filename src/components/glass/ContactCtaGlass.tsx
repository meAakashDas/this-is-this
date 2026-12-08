import React from 'react';
import { Mail } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';

interface ContactCtaGlassProps {
  email: string;
  primaryStyle?: boolean;
}

export const ContactCtaGlass: React.FC<ContactCtaGlassProps> = ({
  email,
  primaryStyle = false,
}) => {
  return (
    <GlassButton
      asChild
      material="tinted"
      size="lg"
      className={
        primaryStyle
          ? 'email-cta-btn btn btn-primary bg-[#0071e3] text-white hover:bg-[#0077ed] active:bg-[#005bb5] text-[14.5px] font-medium no-underline shrink-0 self-start sm:self-center'
          : 'email-cta-btn btn btn-secondary border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-muted)] text-[14.5px] font-medium no-underline shrink-0 self-start sm:self-center'
      }
      icon={<Mail aria-hidden="true" className={primaryStyle ? 'text-white' : 'text-[var(--ink-muted)]'} />}
      iconPosition="start"
    >
      <a href={`mailto:${email}`}>
        <span>{email}</span>
      </a>
    </GlassButton>
  );
};

export default ContactCtaGlass;
