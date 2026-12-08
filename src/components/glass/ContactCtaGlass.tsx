import React from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Mail01Icon } from '@hugeicons/core-free-icons';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { TINTED_PRIMARY_CLASS, TINTED_SECONDARY_CLASS } from './glassOptics';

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
      tempo="quick"
      size="lg"
      className={
        primaryStyle
          ? `email-cta-btn ${TINTED_PRIMARY_CLASS} text-[14.5px] font-medium no-underline shrink-0 self-start sm:self-center`
          : `email-cta-btn ${TINTED_SECONDARY_CLASS} text-[14.5px] font-medium no-underline shrink-0 self-start sm:self-center`
      }
      icon={<HugeiconsIcon icon={Mail01Icon} />}
      iconPosition="start"
    >
      <a href={`mailto:${email}`}>
        <span>{email}</span>
      </a>
    </GlassButton>
  );
};

export default ContactCtaGlass;
