import React, { useState, useEffect, useRef } from 'react';
import { RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from '../../liquid-glass/glass-toast';
import { GlassButton } from '../../liquid-glass/glass-button';
import { GlassInput } from '../../liquid-glass/glass-input';
import { GlassSlideToConfirm } from '../../liquid-glass/glass-slide-to-confirm';
import { sweepPage } from '../../liquid-glass/glass-sweep';
import { FLAT_INPUT_OPTICS, TINTED_PRIMARY_CLASS } from '../../glass/glassOptics';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '../../liquid-glass/glass-dialog';
import snapshotData from '../../../data/cms-snapshot.json';
import { getAllResourcesForAdmin } from '../../../lib/cms/resources.repository.ts';
import { getAllJournalsForAdmin } from '../../../lib/cms/journals.repository.ts';

interface PublishingDashboardProps {
  isDevPreview?: boolean;
}

type DeploymentPhase = 'idle' | 'running' | 'success' | 'failed';

const WORKFLOW_DISPATCH_URL =
  'https://api.github.com/repos/meAakashDas/this-is-this/actions/workflows/deploy.yml/dispatches';
const WORKFLOW_RUNS_URL =
  'https://api.github.com/repos/meAakashDas/this-is-this/actions/workflows/deploy.yml/runs?branch=main&per_page=5';

function formatDeploymentTimestamp(isoOrDate?: string): string {
  if (!isoOrDate) return 'Not available';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return 'Not available';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const PublishingDashboard: React.FC<PublishingDashboardProps> = ({
  isDevPreview = false,
}) => {
  const initialRes = (snapshotData as any)?.resources || [];
  const initialJour = (snapshotData as any)?.journals || [];

  const [inventory, setInventory] = useState({
    publishedResources: initialRes.filter((r: any) => Boolean(r.published || r.status === 'published')).length,
    draftResources: initialRes.filter((r: any) => !Boolean(r.published || r.status === 'published') && r.status !== 'archived').length,
    publishedJournals: initialJour.filter((j: any) => Boolean(j.published && j.status !== 'draft')).length,
    draftJournals: initialJour.filter((j: any) => !j.published || j.status === 'draft').length,
  });

  const [productionStatus, setProductionStatus] = useState<'Live' | 'Deploying' | 'Failed'>('Live');
  const [lastDeploymentTime, setLastDeploymentTime] = useState<string>(() =>
    formatDeploymentTimestamp((snapshotData as any)?._meta?.generatedAt)
  );

  const [deployPhase, setDeployPhase] = useState<DeploymentPhase>('idle');
  const [deployMessage, setDeployMessage] = useState<string | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const [needsTokenPrompt, setNeedsTokenPrompt] = useState(false);
  const [githubToken, setGithubToken] = useState<string>(() =>
    typeof window !== 'undefined' ? sessionStorage.getItem('admin_gh_dispatch_token') || '' : ''
  );

  const pollTimerRef = useRef<number | null>(null);

  const stopPolling = () => {
    if (pollTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopPolling();
  }, []);

  // Load real-time Firestore inventory and latest GitHub Actions deployment state
  useEffect(() => {
    let mounted = true;

    if (!isDevPreview) {
      Promise.all([
        getAllResourcesForAdmin().catch(() => null),
        getAllJournalsForAdmin().catch(() => null),
      ]).then(([resList, jourList]) => {
        if (!mounted) return;
        setInventory((prev) => ({
          publishedResources: resList
            ? resList.filter((r) => Boolean(r.published || r.status === 'published')).length
            : prev.publishedResources,
          draftResources: resList
            ? resList.filter((r) => !Boolean(r.published || r.status === 'published') && r.status !== 'archived').length
            : prev.draftResources,
          publishedJournals: jourList
            ? jourList.filter((j) => Boolean(j.published && j.status !== 'draft' && j.status !== 'archived')).length
            : prev.publishedJournals,
          draftJournals: jourList
            ? jourList.filter((j) => (!j.published || j.status === 'draft') && j.status !== 'archived').length
            : prev.draftJournals,
        }));
      });
    }

    // Check latest confirmed deployment run from GitHub Actions
    fetch(WORKFLOW_RUNS_URL, { headers: { Accept: 'application/vnd.github+json' } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!mounted || !data?.workflow_runs?.length) return;
        const latest = data.workflow_runs[0];
        const latestSuccess = data.workflow_runs.find(
          (r: any) => r.status === 'completed' && r.conclusion === 'success'
        );
        if (latestSuccess?.updated_at) {
          setLastDeploymentTime(formatDeploymentTimestamp(latestSuccess.updated_at));
        }
        if (latest.status !== 'completed') {
          setProductionStatus('Deploying');
        } else if (latest.conclusion === 'success') {
          setProductionStatus('Live');
        } else {
          setProductionStatus('Failed');
        }
      })
      .catch(() => {
        // Offline/rate-limited: keep snapshot fallback timestamp quietly
      });

    return () => {
      mounted = false;
    };
  }, [isDevPreview]);

  const pollDeploymentConfirmation = (token: string, dispatchedAtMs: number, prevLatestId?: number) => {
    stopPolling();
    let attempts = 0;
    const maxAttempts = 60; // ~6 minutes max

    const checkStatus = async () => {
      attempts += 1;
      try {
        const res = await fetch(WORKFLOW_RUNS_URL, {
          headers: {
            Authorization: `Bearer ${token.trim()}`,
            Accept: 'application/vnd.github+json',
          },
        });

        if (!res.ok) {
          if (attempts >= maxAttempts) {
            stopPolling();
          }
          return;
        }

        const data = await res.json();
        const runs: any[] = data?.workflow_runs || [];
        const trackedRun = runs.find(
          (r) =>
            (prevLatestId && r.id > prevLatestId) ||
            Date.parse(r.created_at) >= dispatchedAtMs - 10000
        );

        if (!trackedRun) {
          if (attempts >= maxAttempts) {
            stopPolling();
            setDeployPhase('running');
            setDeployMessage(
              'Workflow dispatch accepted by GitHub Actions; waiting for run registration.'
            );
          }
          return;
        }

        if (trackedRun.status !== 'completed') {
          setProductionStatus('Deploying');
          setDeployPhase('running');
          setDeployMessage('Deployment is running on GitHub Actions...');
          return;
        }

        stopPolling();
        if (trackedRun.conclusion === 'success') {
          setProductionStatus('Live');
          setLastDeploymentTime(formatDeploymentTimestamp(trackedRun.updated_at));
          setDeployPhase('success');
          setDeployMessage('Deployment completed successfully.');
          toast.success('Deployment completed successfully.');
        } else {
          setProductionStatus('Failed');
          setDeployPhase('failed');
          const msg = `Deployment failed (${trackedRun.conclusion || 'error'}).`;
          setDeployMessage(msg);
          toast.error(msg);
        }
      } catch {
        if (attempts >= maxAttempts) {
          stopPolling();
        }
      }
    };

    pollTimerRef.current = window.setInterval(checkStatus, 6000);
  };

  const executeWorkflowDispatch = async (activeToken: string) => {
    setDeployPhase('running');
    setDeployMessage('Starting deployment on GitHub Actions...');
    setProductionStatus('Deploying');
    setNeedsTokenPrompt(false);

    let prevLatestId: number | undefined;
    try {
      const preRes = await fetch(WORKFLOW_RUNS_URL, {
        headers: {
          Authorization: `Bearer ${activeToken.trim()}`,
          Accept: 'application/vnd.github+json',
        },
      });
      if (preRes.ok) {
        const preData = await preRes.json();
        prevLatestId = preData?.workflow_runs?.[0]?.id;
      }
    } catch {
      // Ignore pre-check failure
    }

    const dispatchedAtMs = Date.now();

    try {
      const res = await fetch(WORKFLOW_DISPATCH_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${activeToken.trim()}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ref: 'main' }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.message || `GitHub API error (${res.status})`);
      }

      setDeployPhase('running');
      setDeployMessage('Workflow dispatched. Waiting for GitHub Actions to finish...');
      pollDeploymentConfirmation(activeToken, dispatchedAtMs, prevLatestId);
    } catch (err: any) {
      const msg = err?.message || 'Failed to trigger GitHub Actions deployment.';
      setDeployPhase('failed');
      setDeployMessage(msg);
      setProductionStatus('Failed');
      toast.error(msg);
    }
  };

  const handleTriggerBuild = async () => {
    setIsConfirmOpen(false);
    const token =
      (typeof window !== 'undefined' ? sessionStorage.getItem('admin_gh_dispatch_token') : null) ||
      githubToken;

    if (!token || !token.trim()) {
      setNeedsTokenPrompt(true);
      setDeployPhase('failed');
      setDeployMessage('Enter a GitHub workflow dispatch token to run Build & Deploy.');
      return;
    }

    await executeWorkflowDispatch(token);
  };

  const handleSaveTokenAndDeploy = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = githubToken.trim();
    if (!cleaned) {
      setDeployPhase('failed');
      setDeployMessage('Please enter a valid GitHub dispatch token.');
      return;
    }
    sessionStorage.setItem('admin_gh_dispatch_token', cleaned);
    await executeWorkflowDispatch(cleaned);
  };

  const statusTone =
    productionStatus === 'Live'
      ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]'
      : productionStatus === 'Deploying'
      ? 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
      : 'border-destructive/30 bg-destructive/10 text-destructive';

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
        <h1 className="text-xl font-semibold tracking-tight text-foreground m-0">
          Publishing
        </h1>

        <GlassButton
          type="button"
          size="sm"
          material="tinted"
          tempo="quick"
          onClick={() => setIsConfirmOpen(true)}
          disabled={deployPhase === 'running'}
          icon={<RefreshCw className={deployPhase === 'running' ? 'animate-spin' : ''} />}
          className="bg-[var(--accent-solid)] text-white hover:bg-[var(--accent-solid-hover)] active:bg-[var(--accent-solid-active)] px-4 font-medium"
        >
          <span>{deployPhase === 'running' ? 'Deploying...' : 'Build & Deploy'}</span>
        </GlassButton>
      </div>

      {/* Deployment Feedback */}
      {deployMessage && (
        <div
          role="alert"
          className={`rounded-[12px] border px-4 py-3 text-[13px] flex items-center justify-between gap-3 ${
            deployPhase === 'success'
              ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]'
              : deployPhase === 'failed'
              ? 'border-destructive/30 bg-destructive/10 text-destructive'
              : 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
          }`}
        >
          <div className="flex items-center gap-2">
            {deployPhase === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : deployPhase === 'failed' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <RefreshCw className="w-4 h-4 shrink-0 animate-spin" />
            )}
            <span>{deployMessage}</span>
          </div>
          {deployPhase !== 'running' && (
            <button
              type="button"
              onClick={() => setDeployMessage(null)}
              className="text-[11px] underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Session Token Prompt (only shown on demand when unconfigured) */}
      {needsTokenPrompt && (
        <form
          onSubmit={handleSaveTokenAndDeploy}
          className="p-5 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] space-y-3"
        >
          <label htmlFor="gh-token" className="text-xs font-medium text-foreground block">
            GitHub Dispatch Token
          </label>
          <div className="flex flex-col sm:flex-row gap-2 items-center">
            <GlassInput
              id="gh-token"
              type="password"
              size="lg"
              material="tinted"
              optics={FLAT_INPUT_OPTICS}
              value={githubToken}
              onValueChange={setGithubToken}
              placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              className="flex-1 w-full rounded-full border border-[var(--border-input)] bg-[var(--bg-elevated)] text-[var(--ink-primary)]"
            />
            <GlassButton
              type="submit"
              size="lg"
              material="tinted"
              tempo="quick"
              className={`${TINTED_PRIMARY_CLASS} font-medium shrink-0`}
            >
              <span>Continue & Deploy</span>
            </GlassButton>
          </div>
        </form>
      )}

      {/* Deployment Status */}
      <div className="p-5 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <span className="text-xs text-muted-foreground block">Production Status</span>
          <span
            className={`inline-flex items-center text-[12px] font-semibold px-2.5 py-0.5 rounded-full border ${statusTone}`}
          >
            {productionStatus}
          </span>
        </div>

        <div className="space-y-1">
          <span className="text-xs text-muted-foreground block">Last Deployment</span>
          <span className="text-sm font-medium text-foreground block">{lastDeploymentTime}</span>
        </div>
      </div>

      {/* Publishing Inventory */}
      <div className="space-y-2.5">
        <h2 className="text-sm font-semibold text-foreground m-0">Publishing Inventory</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-foreground">Resources</span>
            <span className="text-xs font-mono text-muted-foreground">
              {inventory.publishedResources} Published · {inventory.draftResources} Draft
            </span>
          </div>

          <div className="p-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-foreground">Journal</span>
            <span className="text-xs font-mono text-muted-foreground">
              {inventory.publishedJournals} Published · {inventory.draftJournals} Draft
            </span>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <GlassDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <GlassDialogContent className="text-[var(--ink-primary)]">
          <GlassDialogTitle id="confirm-modal-title">
            Build & Deploy Website
          </GlassDialogTitle>
          <GlassDialogDescription>
            Publish {inventory.publishedResources} resources and {inventory.publishedJournals} journal articles via GitHub Actions. Draft items stay excluded.
          </GlassDialogDescription>
          <div className="pt-2">
            <GlassSlideToConfirm
              size="md"
              pendingLabel="Dispatching..."
              successLabel="Triggered"
              fillClassName="bg-[#0066CC] text-white"
              onConfirm={async () => {
                const point = {
                  x: typeof window !== 'undefined' ? window.innerWidth / 2 : 500,
                  y: typeof window !== 'undefined' ? window.innerHeight / 2 : 400,
                };
                const work = handleTriggerBuild();
                const didSweep = sweepPage({
                  at: point,
                  work,
                  change: () => setIsConfirmOpen(false),
                });
                if (!didSweep) {
                  await work;
                  setIsConfirmOpen(false);
                }
              }}
            >
              Slide to confirm deploy
            </GlassSlideToConfirm>
          </div>
          <GlassDialogFooter>
            <GlassDialogClose variant="quiet" onClick={() => setIsConfirmOpen(false)}>
              Cancel
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
    </div>
  );
};
