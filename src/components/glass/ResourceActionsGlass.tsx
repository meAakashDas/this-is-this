import React, { useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowUpRight01Icon,
  Copy01Icon,
  Download01Icon,
  File02Icon,
  Share08Icon,
  Tick02Icon,
  ViewIcon,
} from '@hugeicons/core-free-icons';
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from '@/components/liquid-glass/glass-button-group';
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from '@/components/liquid-glass/glass-dropdown-menu';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog';
import { toast } from '@/components/liquid-glass/glass-toast';
import { TINTED_SECONDARY_CLASS } from './glassOptics';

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
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const [isNarrow, setIsNarrow] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 420px)');
    const update = () => setIsNarrow(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const resolvedUrl = permanentUrl || (typeof window !== 'undefined' ? window.location.href : '');

  const handleScrollToPreview = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const previewTarget = document.getElementById('view-as-pdf');
    previewTarget?.scrollIntoView({ behavior: 'smooth' });
  };

  const showCopySuccess = (msg = 'Link copied to clipboard') => {
    setShareFeedback(msg);
    setCopied(true);
    toast.success(msg);
    window.setTimeout(() => {
      setShareFeedback(null);
      setCopied(false);
    }, 2500);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(resolvedUrl);
      showCopySuccess();
    } catch {
      const tempInput = document.createElement('input');
      tempInput.value = resolvedUrl;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand('copy');
      document.body.removeChild(tempInput);
      showCopySuccess();
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title, url: resolvedUrl });
        showCopySuccess('Shared successfully');
      } catch (err: unknown) {
        if (err instanceof Error && err.name !== 'AbortError') {
          await handleCopyLink();
        }
      }
    } else {
      await handleCopyLink();
    }
  };

  const hasDocActions = Boolean(effectivePdfUrl || effectiveDocxUrl);
  const encodedUrl = encodeURIComponent(resolvedUrl);
  const encodedTitle = encodeURIComponent(title);

  return (
    <div
      className="resource-top-actions overflow-visible flex items-center gap-2.5 sm:gap-3 pt-2 flex-wrap"
      aria-label="Resource actions"
    >
      {hasDocActions && (
        <GlassButtonGroup
          orientation={isNarrow ? 'vertical' : 'horizontal'}
          size="md"
          material="tinted"
          tempo="quick"
          aria-label="Resource export actions"
          className={TINTED_SECONDARY_CLASS}
        >
          {effectivePdfUrl && (
            <GlassButtonGroupItem asChild>
              <a
                href={effectivePdfUrl}
                download={pdfDownloadFilename}
                onClick={() => toast.success('Downloading PDF guide')}
                className="action-btn btn-save-pdf inline-flex items-center gap-1.5 text-[13.5px] no-underline"
                aria-label={`Save ${title} as PDF`}
              >
                <HugeiconsIcon icon={Download01Icon} />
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
                onClick={() => toast.success('Downloading DOCX guide')}
                className="action-btn btn-save-docx inline-flex items-center gap-1.5 text-[13.5px] no-underline"
                aria-label={`Save ${title} as DOCX`}
              >
                <HugeiconsIcon icon={File02Icon} />
                <span>Save as DOCX</span>
              </a>
            </GlassButtonGroupItem>
          )}

          {effectivePdfUrl && <GlassButtonGroupSeparator />}

          {effectivePdfUrl && (
            <GlassButtonGroupItem asChild>
              <a
                href="#view-as-pdf"
                data-scroll-to-preview
                onClick={handleScrollToPreview}
                className="action-btn btn-view-pdf inline-flex items-center gap-1.5 text-[13.5px] no-underline"
                aria-label="View embedded PDF preview"
              >
                <HugeiconsIcon icon={ViewIcon} />
                <span>View as PDF</span>
              </a>
            </GlassButtonGroupItem>
          )}
        </GlassButtonGroup>
      )}

      <GlassDropdownMenu tempo="quick">
        <GlassDropdownMenuTrigger
          className={`action-btn btn-share-resource border-0 font-medium text-[13.5px] ${TINTED_SECONDARY_CLASS}`}
          data-share-btn=""
          data-title={title}
          data-url={permanentUrl}
          aria-label="Share resource"
        >
          {copied ? <HugeiconsIcon icon={Tick02Icon} /> : <HugeiconsIcon icon={Share08Icon} />}
          <span data-share-label>{copied ? 'Copied' : 'Share'}</span>
        </GlassDropdownMenuTrigger>

        <GlassDropdownMenuContent align="start">
          <GlassDropdownMenuItem onSelect={handleCopyLink}>
            <HugeiconsIcon icon={Copy01Icon} />
            <span>Copy link</span>
          </GlassDropdownMenuItem>
          <GlassDropdownMenuItem onSelect={() => setIsShareDialogOpen(true)}>
            <HugeiconsIcon icon={Share08Icon} />
            <span>Open share dialog</span>
          </GlassDropdownMenuItem>
          <GlassDropdownMenuSeparator />
          <GlassDropdownMenuItem
            onSelect={() => {
              window.open(`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`, '_blank', 'noopener,noreferrer');
            }}
          >
            <HugeiconsIcon icon={ArrowUpRight01Icon} />
            <span>WhatsApp</span>
          </GlassDropdownMenuItem>
          <GlassDropdownMenuItem
            onSelect={() => {
              window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`, '_blank', 'noopener,noreferrer');
            }}
          >
            <HugeiconsIcon icon={ArrowUpRight01Icon} />
            <span>LinkedIn</span>
          </GlassDropdownMenuItem>
          <GlassDropdownMenuItem
            onSelect={() => {
              window.open(`https://x.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`, '_blank', 'noopener,noreferrer');
            }}
          >
            <HugeiconsIcon icon={ArrowUpRight01Icon} />
            <span>X</span>
          </GlassDropdownMenuItem>
        </GlassDropdownMenuContent>
      </GlassDropdownMenu>

      <GlassDialog open={isShareDialogOpen} onOpenChange={setIsShareDialogOpen}>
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
            <GlassDialogClose variant="solid" onClick={handleNativeShare}>
              Copy Link
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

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
