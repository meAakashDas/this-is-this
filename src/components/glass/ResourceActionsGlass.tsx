import React, { useState } from 'react';
import { Download, FileText, Eye, Share2 } from 'lucide-react';
import { setGlassTempo } from '@/components/liquid-glass/engine';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from '@/components/liquid-glass/glass-button-group';
import { GlassActionButton } from '@/components/liquid-glass/glass-action-button';

setGlassTempo('quick');

interface ResourceActionsGlassProps {
  title: string;
  permanentUrl: string;
  effectivePdfUrl?: string;
  effectiveDocxUrl?: string;
  pdfDownloadFilename: string;
  docxDownloadFilename: string;
}

export const ResourceActionsGlass: React.FC<ResourceActionsGlassProps> = ({
  title,
  permanentUrl,
  effectivePdfUrl,
  effectiveDocxUrl,
  pdfDownloadFilename,
  docxDownloadFilename,
}) => {
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const handleScrollToPreview = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const previewTarget = document.getElementById('view-as-pdf');
    previewTarget?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleShare = async () => {
    const showStatus = (msg: string) => {
      setShareFeedback(msg);
      window.setTimeout(() => setShareFeedback(null), 3000);
    };

    const copyUrl = async (targetUrl: string) => {
      try {
        await navigator.clipboard.writeText(targetUrl);
        showStatus('Link copied to clipboard');
      } catch {
        const tempInput = document.createElement('input');
        tempInput.value = targetUrl;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
        showStatus('Link copied to clipboard');
      }
    };

    if (navigator.share) {
      try {
        await navigator.share({ title, url: permanentUrl || window.location.href });
        showStatus('Shared successfully');
      } catch (err: unknown) {
        if (err instanceof Error && err.name !== 'AbortError') {
          await copyUrl(permanentUrl || window.location.href);
        }
      }
    } else {
      await copyUrl(permanentUrl || window.location.href);
    }
  };

  const hasDocActions = Boolean(effectivePdfUrl || effectiveDocxUrl);

  return (
    <div
      className="resource-top-actions flex items-center gap-2.5 pt-3 border-t border-[var(--border-hairline)] flex-wrap"
      aria-label="Resource actions"
    >
      {hasDocActions && (
        <GlassButtonGroup
          size="md"
          material="tinted"
          tempo="quick"
          aria-label="Resource export actions"
          className="border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] flex-wrap"
        >
          {effectivePdfUrl && (
            <GlassButtonGroupItem asChild>
              <a
                href={effectivePdfUrl}
                download={pdfDownloadFilename}
                className="action-btn btn-save-pdf inline-flex items-center gap-1.5 text-[13.5px] no-underline"
                aria-label={`Save ${title} as PDF`}
              >
                <Download aria-hidden="true" />
                <span>Save as PDF</span>
              </a>
            </GlassButtonGroupItem>
          )}

          {effectivePdfUrl && effectiveDocxUrl && <GlassButtonGroupSeparator />}

          {effectiveDocxUrl && (
            <GlassButtonGroupItem asChild>
              <a
                href={effectiveDocxUrl}
                download={docxDownloadFilename}
                className="action-btn btn-save-docx inline-flex items-center gap-1.5 text-[13.5px] no-underline"
                aria-label={`Save ${title} as DOCX`}
              >
                <FileText aria-hidden="true" />
                <span>Save as DOCX</span>
              </a>
            </GlassButtonGroupItem>
          )}
        </GlassButtonGroup>
      )}

      {effectivePdfUrl && (
        <GlassButton
          asChild
          size="md"
          material="tinted"
          tempo="quick"
          className="action-btn btn-view-pdf border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] font-medium text-[13.5px]"
          icon={<Eye aria-hidden="true" />}
        >
          <a
            href="#view-as-pdf"
            className="no-underline"
            data-scroll-to-preview
            onClick={handleScrollToPreview}
            aria-label="View embedded PDF preview"
          >
            <span>View as PDF</span>
          </a>
        </GlassButton>
      )}

      <GlassActionButton
        material="tinted"
        size="md"
        className="action-btn btn-share-resource border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] font-medium"
        pendingLabel="Sharing"
        successLabel="Copied"
        errorLabel="Retry"
        resetAfter={2500}
        onAction={handleShare}
        data-share-btn
        data-title={title}
        data-url={permanentUrl}
        aria-label="Share resource"
        icon={<Share2 aria-hidden="true" />}
      >
        <span data-share-label>Share</span>
      </GlassActionButton>

      <span
        data-share-feedback
        className="share-feedback-msg text-[13px] font-medium text-[var(--status-success)] transition-opacity duration-200 px-1"
        style={{ display: shareFeedback ? 'inline-block' : 'none' }}
        role="status"
        aria-live="polite"
      >
        {shareFeedback || 'Link copied to clipboard'}
      </span>
    </div>
  );
};

export default ResourceActionsGlass;
