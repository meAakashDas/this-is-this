import React, { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Share08Icon } from '@hugeicons/core-free-icons';
import { GlassActionButton } from '@/components/liquid-glass/glass-action-button';
import { toast } from '@/components/liquid-glass/glass-toast';
import { TINTED_SECONDARY_CLASS } from './glassOptics';

interface JournalShareGlassProps {
  title: string;
}

export const JournalShareGlass: React.FC<JournalShareGlassProps> = ({ title }) => {
  const [resetKey, setResetKey] = useState(0);

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Article link copied to clipboard');
      } catch {
        const tempInput = document.createElement('input');
        tempInput.value = shareUrl;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
        toast.success('Article link copied to clipboard');
      }
    };

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title, url: shareUrl });
        toast.success('Shared article');
      } catch (err: unknown) {
        if (err instanceof Error && err.name !== 'AbortError') {
          await copy();
        } else {
          setResetKey((k) => k + 1);
          throw err;
        }
      }
    } else {
      await copy();
    }
  };

  return (
    <GlassActionButton
      material="tinted"
      size="md"
      resetKey={resetKey}
      resetAfter={2400}
      pendingLabel="Sharing"
      successLabel="Copied"
      errorLabel="Share"
      onAction={handleShare}
      icon={<HugeiconsIcon icon={Share08Icon} />}
      className={`${TINTED_SECONDARY_CLASS} font-medium text-[13.5px]`}
      aria-label={`Share ${title}`}
    >
      <span>Share article</span>
    </GlassActionButton>
  );
};

export default JournalShareGlass;
