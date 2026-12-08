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
          ? 'email-cta-btn bg-[#0066CC] text-white hover:bg-[#005bb5] active:bg-[#004c99] text-[14.5px] font-medium no-underline shrink-0 self-start sm:self-center'
          : 'email-cta-btn border border-[#e8e8e6] dark:border-[#38383a] bg-white dark:bg-[#1c1c1e] text-[#171717] dark:text-[#f5f5f7] hover:bg-[#f7f7f5] dark:hover:bg-[#2c2c2e] text-[14.5px] font-medium no-underline shrink-0 self-start sm:self-center'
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
