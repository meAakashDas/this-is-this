import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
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
import { TINTED_SECONDARY_CLASS } from './glassOptics';
import { showToast } from './toastHelper';

const LazyResourceShareDialog = lazy(() => import('./ResourceShareDialogGlass'));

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
  const [mountDialog, setMountDialog] = useState(false);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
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
    showToast.success(msg);
    if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
    resetTimerRef.current = window.setTimeout(() => {
      setShareFeedback(null);
      setCopied(false);
      resetTimerRef.current = null;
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
      className="resource-top-actions overflow-visible flex items-center gap-2 sm:gap-3 pt-2 flex-wrap"
      aria-label="Resource actions"
    >
      {hasDocActions && (
        <GlassButtonGroup
          orientation="horizontal"
          size="md"
          material="tinted"
          tempo="quick"
          aria-label="Resource export actions"
          className={`${TINTED_SECONDARY_CLASS} max-w-full`}
        >
          {effectivePdfUrl && (
            <GlassButtonGroupItem asChild>
              <a
                href={effectivePdfUrl}
                download={pdfDownloadFilename}
                onClick={() => showToast.success('Downloading PDF guide')}
                className="action-btn btn-save-pdf inline-flex items-center gap-1.5 text-[12.5px] sm:text-[13.5px] max-[420px]:!px-2.5 no-underline"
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
                onClick={() => showToast.success('Downloading DOCX guide')}
                className="action-btn btn-save-docx inline-flex items-center gap-1.5 text-[12.5px] sm:text-[13.5px] max-[420px]:!px-2.5 no-underline"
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
                className="action-btn btn-view-pdf inline-flex items-center gap-1.5 text-[12.5px] sm:text-[13.5px] max-[420px]:!px-2.5 no-underline"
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
          <GlassDropdownMenuItem
            onSelect={() => {
              setMountDialog(true);
              setIsShareDialogOpen(true);
            }}
          >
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

      {mountDialog && (
        <Suspense fallback={null}>
          <LazyResourceShareDialog
            title={title}
            resolvedUrl={resolvedUrl}
            open={isShareDialogOpen}
            onOpenChange={setIsShareDialogOpen}
            onCopy={handleNativeShare}
          />
        </Suspense>
      )}

      <span
        data-share-feedback
        role="status"
        aria-live="polite"
        className={`text-[12.5px] font-medium text-[var(--status-success)] transition-opacity ${
          shareFeedback ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {shareFeedback || ''}
      </span>
    </div>
  );
};

export default ResourceActionsGlass;
