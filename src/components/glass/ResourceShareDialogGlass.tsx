import React from 'react';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog';

interface ResourceShareDialogGlassProps {
  title: string;
  resolvedUrl: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCopy: () => void;
}

export const ResourceShareDialogGlass: React.FC<ResourceShareDialogGlassProps> = ({
  title,
  resolvedUrl,
  open,
  onOpenChange,
  onCopy,
}) => {
  return (
    <GlassDialog open={open} onOpenChange={onOpenChange}>
      <GlassDialogContent>
        <GlassDialogTitle>Share Resource</GlassDialogTitle>
        <GlassDialogDescription>
          Share {title} using its direct public address.
        </GlassDialogDescription>
        <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.08] text-xs font-mono text-[var(--ink-secondary)] break-all select-all">
          {resolvedUrl}
        </div>
        <GlassDialogFooter>
          <GlassDialogClose variant="quiet">Close</GlassDialogClose>
          <GlassDialogClose variant="solid" onClick={onCopy}>
            Copy Link
          </GlassDialogClose>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  );
};

export default ResourceShareDialogGlass;
