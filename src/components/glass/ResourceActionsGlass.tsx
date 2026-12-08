import React, { useState } from 'react';
import { Download, FileText, Eye, Share2, Check } from 'lucide-react';
import { setGlassTempo } from '@/components/liquid-glass/engine';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from '@/components/liquid-glass/glass-button-group';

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
  const [copied, setCopied] = useState(false);

  const handleScrollToPreview = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const previewTarget = document.getElementById('view-as-pdf');
    previewTarget?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleShare = async () => {
    const showStatus = (msg: string) => {
      setShareFeedback(msg);
      setCopied(true);
      window.setTimeout(() => {
        setShareFeedback(null);
        setCopied(false);
      }, 2500);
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
      className="resource-top-actions overflow-visible flex items-center gap-2.5 sm:gap-3 pt-2 flex-wrap"
      aria-label="Resource actions"
    >
      {hasDocActions && (
        <GlassButtonGroup
          size="md"
          material="tinted"
          tempo="quick"
          aria-label="Resource export actions"
          className="h-10 border border-[#e8e8e6] dark:border-[#38383a] bg-white dark:bg-[#1c1c1e] text-[#171717] dark:text-[#f5f5f7]"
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
          className="action-btn btn-view-pdf h-10 border border-[#e8e8e6] dark:border-[#38383a] bg-white dark:bg-[#1c1c1e] text-[#171717] dark:text-[#f5f5f7] hover:bg-[#f7f7f5] dark:hover:bg-[#2c2c2e] font-medium text-[13.5px]"
          icon={<Eye aria-hidden="true" />}
          iconPosition="start"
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

      <GlassButton
        type="button"
        material="tinted"
        size="md"
        tempo="quick"
        className="action-btn btn-share-resource h-10 border border-[#e8e8e6] dark:border-[#38383a] bg-white dark:bg-[#1c1c1e] text-[#171717] dark:text-[#f5f5f7] hover:bg-[#f7f7f5] dark:hover:bg-[#2c2c2e] font-medium text-[13.5px]"
        onClick={handleShare}
        data-share-btn
        data-title={title}
        data-url={permanentUrl}
        aria-label="Share resource"
        icon={copied ? <Check aria-hidden="true" className="text-[var(--status-success)]" /> : <Share2 aria-hidden="true" />}
        iconPosition="start"
      >
        <span data-share-label>{copied ? 'Copied' : 'Share'}</span>
      </GlassButton>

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
