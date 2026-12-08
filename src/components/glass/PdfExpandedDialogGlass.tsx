import React from 'react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog';
import { TINTED_PRIMARY_CLASS } from './glassOptics';

interface PdfExpandedDialogGlassProps {
  title: string;
  effectivePdfUrl: string;
  pdfDownloadFilename: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const PdfExpandedDialogGlass: React.FC<PdfExpandedDialogGlassProps> = ({
  title,
  effectivePdfUrl,
  pdfDownloadFilename,
  open,
  onOpenChange,
}) => {
  return (
    <GlassDialog open={open} onOpenChange={onOpenChange}>
      <GlassDialogContent className="max-w-4xl w-[min(92vw,56rem)]">
        <GlassDialogTitle>{title}</GlassDialogTitle>
        <GlassDialogDescription>
          Full document reader and download controls.
        </GlassDialogDescription>
        <div className="mt-3 h-[68vh] w-full rounded-xl overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
          <object
            data={effectivePdfUrl}
            type="application/pdf"
            className="w-full h-full border-0 block"
            aria-label={`Expanded PDF reader for ${title}`}
          >
            <p className="p-6 text-center text-sm text-[var(--ink-muted)] m-0">
              Inline reader unavailable in this browser.
            </p>
          </object>
        </div>
        <GlassDialogFooter>
          <GlassDialogClose variant="quiet">Done</GlassDialogClose>
          <GlassButton
            asChild
            size="md"
            material="tinted"
            tempo="quick"
            className={TINTED_PRIMARY_CLASS}
          >
            <a
              href={effectivePdfUrl}
              download={pdfDownloadFilename}
              className="no-underline"
            >
              <span>Download PDF</span>
            </a>
          </GlassButton>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  );
};

export default PdfExpandedDialogGlass;
