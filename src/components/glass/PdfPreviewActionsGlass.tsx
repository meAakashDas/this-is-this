import React, { Suspense, lazy, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Download01Icon, File02Icon, Maximize01Icon } from '@hugeicons/core-free-icons';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from '@/components/liquid-glass/glass-button-group';
import { TINTED_SECONDARY_CLASS } from './glassOptics';
import { showToast } from './toastHelper';

const LazyPdfExpandedDialog = lazy(() => import('./PdfExpandedDialogGlass'));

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
  const [mountExpanded, setMountExpanded] = useState(false);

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
            onClick={() => showToast.success('Downloading PDF')}
            className="preview-action-btn btn-download-pdf inline-flex items-center gap-1.5 text-[13px] sm:text-[13.5px] no-underline"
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
              onClick={() => showToast.success('Downloading DOCX')}
              className="preview-action-btn btn-save-docx inline-flex items-center gap-1.5 text-[13px] sm:text-[13.5px] no-underline"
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
        onMouseEnter={() => {
          void import('./PdfExpandedDialogGlass');
        }}
        onClick={() => {
          setMountExpanded(true);
          setExpandedOpen(true);
        }}
        className={`${TINTED_SECONDARY_CLASS} w-10 !px-0`}
        aria-label="Expand document view"
      >
        <HugeiconsIcon icon={Maximize01Icon} />
      </GlassButton>

      {mountExpanded && (
        <Suspense fallback={null}>
          <LazyPdfExpandedDialog
            title={title}
            effectivePdfUrl={effectivePdfUrl}
            pdfDownloadFilename={pdfDownloadFilename}
            open={expandedOpen}
            onOpenChange={setExpandedOpen}
          />
        </Suspense>
      )}
    </div>
  );
};

export default PdfPreviewActionsGlass;
