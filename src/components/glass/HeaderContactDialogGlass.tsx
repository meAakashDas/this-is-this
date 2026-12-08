import React, { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Copy01Icon, Mail01Icon } from '@hugeicons/core-free-icons';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog';
import { GlassInput } from '@/components/liquid-glass/glass-input';
import { GlassSelect } from '@/components/liquid-glass/glass-select';
import { GlassSlideToConfirm } from '@/components/liquid-glass/glass-slide-to-confirm';
import { FLAT_INPUT_OPTICS, TINTED_SECONDARY_CLASS } from './glassOptics';
import { showToast } from './toastHelper';

interface HeaderContactDialogGlassProps {
  email: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const TOPIC_OPTIONS = [
  { value: 'General Inquiry', label: 'General Inquiry' },
  { value: 'Collaboration & Speaking', label: 'Collaboration & Speaking' },
  { value: 'RisePaisa Partnership', label: 'RisePaisa Partnership' },
  { value: 'Resource Feedback', label: 'Resource Feedback' },
];

export const HeaderContactDialogGlass: React.FC<HeaderContactDialogGlassProps> = ({
  email,
  open,
  onOpenChange,
}) => {
  const [senderName, setSenderName] = useState('');
  const [topic, setTopic] = useState<string>('General Inquiry');
  const [note, setNote] = useState('');

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      showToast.success('Email copied to clipboard');
    } catch {
      const el = document.createElement('input');
      el.value = email;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      showToast.success('Email copied to clipboard');
    }
  };

  const handleConfirmSend = () => {
    const subject = encodeURIComponent(
      senderName.trim() ? `${topic} — from ${senderName.trim()}` : topic
    );
    const body = encodeURIComponent(note.trim() || 'Hi Aakash,\n\n');
    showToast.success('Opening email draft');
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
    window.setTimeout(() => {
      onOpenChange(false);
      setNote('');
    }, 350);
  };

  return (
    <GlassDialog open={open} onOpenChange={onOpenChange}>
      <GlassDialogContent className="max-w-md text-[var(--ink-primary)]">
        <GlassDialogTitle>Say hello</GlassDialogTitle>
        <GlassDialogDescription>
          Reach out to Aakash Das directly via {email}.
        </GlassDialogDescription>

        <div className="flex flex-wrap gap-2 pt-2">
          <GlassButton
            asChild
            size="sm"
            material="tinted"
            tempo="quick"
            className={`${TINTED_SECONDARY_CLASS} font-medium`}
            icon={<HugeiconsIcon icon={Mail01Icon} />}
            iconPosition="start"
          >
            <a href={`mailto:${email}`} className="no-underline">
              <span>Open email app</span>
            </a>
          </GlassButton>

          <GlassButton
            type="button"
            size="sm"
            material="tinted"
            tempo="quick"
            onClick={handleCopyEmail}
            className={`${TINTED_SECONDARY_CLASS} font-medium`}
            icon={<HugeiconsIcon icon={Copy01Icon} />}
            iconPosition="start"
          >
            <span>Copy email</span>
          </GlassButton>
        </div>

        <div className="flex flex-col gap-3.5 pt-2 border-t border-[var(--border-hairline)]">
          <GlassInput
            id="contact-name-input"
            size="lg"
            material="tinted"
            optics={FLAT_INPUT_OPTICS}
            value={senderName}
            onValueChange={setSenderName}
            placeholder="Your name (optional)"
            aria-label="Your name"
            className="w-full rounded-full border border-[var(--border-input)] bg-[var(--bg-elevated)]"
          />

          <GlassSelect
            label="Topic"
            options={TOPIC_OPTIONS}
            value={topic}
            onValueChange={(next) => {
              if (next) setTopic(next);
            }}
            tempo="quick"
            className="!w-full"
          />

          <GlassInput
            id="contact-note-input"
            size="lg"
            material="tinted"
            optics={FLAT_INPUT_OPTICS}
            value={note}
            onValueChange={setNote}
            placeholder="Write a brief message..."
            aria-label="Message"
            clearable
            className="w-full rounded-full border border-[var(--border-input)] bg-[var(--bg-elevated)]"
          />

          <div className="pt-1">
            <GlassSlideToConfirm
              size="md"
              pendingLabel="Opening..."
              successLabel="Draft opened"
              fillClassName="bg-[#0066CC] text-white"
              onConfirm={handleConfirmSend}
            >
              Slide to compose email
            </GlassSlideToConfirm>
          </div>
        </div>

        <GlassDialogFooter>
          <GlassDialogClose variant="quiet">Close</GlassDialogClose>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  );
};

export default HeaderContactDialogGlass;
