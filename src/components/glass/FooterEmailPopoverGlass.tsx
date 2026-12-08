import React, { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Copy01Icon, Mail01Icon } from '@hugeicons/core-free-icons';
import {
  GlassPopover,
  GlassPopoverClose,
  GlassPopoverContent,
  GlassPopoverDescription,
  GlassPopoverTitle,
  GlassPopoverTrigger,
} from '@/components/liquid-glass/glass-popover';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { toast } from '@/components/liquid-glass/glass-toast';
import { TINTED_SECONDARY_CLASS } from './glassOptics';

interface FooterEmailPopoverGlassProps {
  email: string;
}

export const FooterEmailPopoverGlass: React.FC<FooterEmailPopoverGlassProps> = ({
  email,
}) => {
  const [open, setOpen] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      toast.success('Email copied to clipboard');
    } catch {
      const temp = document.createElement('input');
      temp.value = email;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
      toast.success('Email copied to clipboard');
    }
  };

  return (
    <GlassPopover open={open} onOpenChange={setOpen} from="bottom" tempo="quick">
      <GlassPopoverTrigger
        type="button"
        className={`!h-7 !w-7 !px-0 !text-xs ${TINTED_SECONDARY_CLASS}`}
        aria-label="Email quick actions"
      >
        <HugeiconsIcon icon={Copy01Icon} className="!size-3.5" />
      </GlassPopoverTrigger>

      <GlassPopoverContent over="edge" side="top" align="end" className="w-64">
        <GlassPopoverTitle className="text-[var(--ink-primary)] text-sm">
          Email contact
        </GlassPopoverTitle>
        <GlassPopoverDescription className="text-[var(--ink-muted)] font-mono text-[12px] opacity-100">
          {email}
        </GlassPopoverDescription>
        <div className="flex flex-col gap-2 pt-1">
          <GlassPopoverClose
            type="button"
            variant="solid"
            onClick={handleCopy}
            className="w-full !h-9 text-[13px] justify-center"
          >
            <HugeiconsIcon icon={Copy01Icon} />
            <span>Copy email</span>
          </GlassPopoverClose>

          <GlassButton
            asChild
            size="sm"
            material="tinted"
            tempo="quick"
            className={`${TINTED_SECONDARY_CLASS} w-full justify-center font-medium`}
            icon={<HugeiconsIcon icon={Mail01Icon} />}
            iconPosition="start"
          >
            <a href={`mailto:${email}`} className="no-underline">
              <span>Open mail app</span>
            </a>
          </GlassButton>
        </div>
      </GlassPopoverContent>
    </GlassPopover>
  );
};

export default FooterEmailPopoverGlass;
