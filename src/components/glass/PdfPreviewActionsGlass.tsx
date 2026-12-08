import React, { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Download01Icon, File02Icon, Maximize01Icon } from '@hugeicons/core-free-icons';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from '@/components/liquid-glass/glass-button-group';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog';
import { toast } from '@/components/liquid-glass/glass-toast';
import { TINTED_PRIMARY_CLASS, TINTED_SECONDARY_CLASS } from './glassOptics';

interface PdfPreviewActionsGlassProps {
  title: string;
  effectivePdfUrl: string;
  effectiveDocxUrl?: string;
  pdfDownloadFilename: string;
  docxDownloadFilename: string;
}

export const PdfPreviewActionsGlass: React.FC<PdfPreviewActionsGlassProps> = ({
  title,
  effectivePdfUrl,
  effectiveDocxUrl,
  pdfDownloadFilename,
  docxDownloadFilename,
}) => {
  const [expandedOpen, setExpandedOpen] = useState(false);

  return (
    <div className="preview-actions-bar flex items-center gap-2 flex-wrap">
      <GlassButtonGroup
        size="md"
        material="tinted"
        tempo="quick"
        aria-label="PDF preview export actions"
        className={TINTED_SECONDARY_CLASS}
      >
        <GlassButtonGroupItem asChild>
          <a
            href={effectivePdfUrl}
            download={pdfDownloadFilename}
            onClick={() => toast.success('Downloading PDF')}
            className="preview-action-btn btn-download-pdf inline-flex items-center gap-1.5 text-[13.5px] no-underline"
            aria-label={`Download ${title} PDF`}
          >
            <HugeiconsIcon icon={Download01Icon} />
            <span>Download PDF</span>
          </a>
        </GlassButtonGroupItem>

        {effectiveDocxUrl && <GlassButtonGroupSeparator />}

        {effectiveDocxUrl && (
          <GlassButtonGroupItem asChild>
            <a
              href={effectiveDocxUrl}
              download={docxDownloadFilename}
              onClick={() => toast.success('Downloading DOCX')}
              className="preview-action-btn btn-save-docx inline-flex items-center gap-1.5 text-[13.5px] no-underline"
              aria-label={`Save ${title} as DOCX`}
            >
              <HugeiconsIcon icon={File02Icon} />
              <span>Save as DOCX</span>
            </a>
          </GlassButtonGroupItem>
        )}
      </GlassButtonGroup>

      <GlassButton
        type="button"
        size="md"
        material="tinted"
        tempo="quick"
        onClick={() => setExpandedOpen(true)}
        className={`${TINTED_SECONDARY_CLASS} w-10 !px-0`}
        aria-label="Expand document view"
      >
        <HugeiconsIcon icon={Maximize01Icon} />
      </GlassButton>

      <GlassDialog open={expandedOpen} onOpenChange={setExpandedOpen}>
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
    </div>
  );
};

export default PdfPreviewActionsGlass;
