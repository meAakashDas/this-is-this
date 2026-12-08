import React, { Suspense, lazy, useState, useEffect } from 'react';
import { useAdminAuth } from '../../lib/auth/useAdminAuth.ts';
import { AdminLoginCard } from './AdminLoginCard.tsx';
import { AdminHeader } from './AdminHeader.tsx';
import { AdminSidebar, type AdminTab } from './AdminSidebar.tsx';
import { GlassToaster } from '../liquid-glass/glass-toast';
import { setGlassTempo } from '../liquid-glass/engine';
import { Loader2, Info } from 'lucide-react';

setGlassTempo('quick');

const ProfileEditor = lazy(() =>
  import('./profile/ProfileEditor.tsx').then((m) => ({ default: m.ProfileEditor }))
);
const HomepageEditor = lazy(() =>
  import('./homepage/HomepageEditor.tsx').then((m) => ({ default: m.HomepageEditor }))
);
const AboutEditor = lazy(() =>
  import('./about/AboutEditor.tsx').then((m) => ({ default: m.AboutEditor }))
);
const ResourcesManager = lazy(() =>
  import('./resources/ResourcesManager.tsx').then((m) => ({ default: m.ResourcesManager }))
);
const JournalManager = lazy(() =>
  import('./journal/JournalManager.tsx').then((m) => ({ default: m.JournalManager }))
);
const PublishingDashboard = lazy(() =>
  import('./publishing/PublishingDashboard.tsx').then((m) => ({ default: m.PublishingDashboard }))
);
const WebsiteSettingsEditor = lazy(() =>
  import('./settings/WebsiteSettingsEditor.tsx').then((m) => ({ default: m.WebsiteSettingsEditor }))
);

const AdminTabFallback = () => (
  <div className="min-h-[320px] flex items-center justify-center text-[var(--ink-muted)]">
    <div className="inline-flex items-center gap-2.5 text-[13px] font-medium">
      <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-text)]" />
      <span>Loading workspace...</span>
    </div>
  </div>
);

const VALID_TABS: AdminTab[] = [
  'profile',
  'homepage',
  'about',
  'resources',
  'journal',
  'publishing',
  'settings',
];

const DEFAULT_TAB: AdminTab = 'profile';

export const AdminPortal: React.FC = () => {
  const {
    user,
    status,
    isLoading,
    error,
    isDevPreview,
    loginWithGoogle,
    logout,
    clearError,
    enableDevPreview,
  } = useAdminAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab') as AdminTab;
      if (tabParam && VALID_TABS.includes(tabParam)) {
        return tabParam;
      }
    }
    return DEFAULT_TAB;
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handleSelectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      url.searchParams.delete('id');
      url.searchParams.delete('slug');
      url.searchParams.delete('edit');
      window.history.pushState(null, '', url.toString());
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const tabParam = params.get('tab') as AdminTab;
        if (tabParam && VALID_TABS.includes(tabParam)) {
          setActiveTab(tabParam);
        } else {
          setActiveTab(DEFAULT_TAB);
        }
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  if (status === 'initializing') {
    return (
      <div className="min-h-[85vh] bg-[var(--bg-surface)] flex flex-col items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3 text-[var(--ink-muted)]">
          <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-text)]" />
          <p className="text-[13px] font-medium">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  if (status !== 'authorized' || !user) {
    return (
      <AdminLoginCard
        isLoading={isLoading}
        status={status}
        error={error}
        onLogin={loginWithGoogle}
        onClearError={clearError}
        onEnableDevPreview={enableDevPreview}
      />
    );
  }

  return (
    <div className="min-h-screen lg:h-dvh bg-[var(--bg-surface)] text-[var(--ink-primary)] flex flex-col lg:grid lg:grid-rows-[auto_minmax(0,1fr)] overflow-x-clip lg:overflow-hidden">
      <div className="shrink-0">
        <AdminHeader
          user={user}
          onLogout={logout}
          mobileNavOpen={mobileNavOpen}
          onOpenMobileNav={() => setMobileNavOpen(true)}
        />

        {isDevPreview && (
          <div className="bg-[var(--status-warning-bg)] border-b border-[var(--status-warning-border)] px-3 sm:px-4 py-2 text-center text-[12px] font-medium text-[var(--status-warning)] flex items-center justify-center gap-2">
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span className="leading-snug">
              Development Preview Mode Active. Live Firestore writes require Google Sign-In.
            </span>
          </div>
        )}
      </div>

      <main className="flex-1 min-h-0 max-w-[1160px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:overflow-hidden">
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start lg:h-full lg:min-h-0">
          <AdminSidebar
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            mobileOpen={mobileNavOpen}
            onCloseMobile={() => setMobileNavOpen(false)}
            user={user}
          />

          <section
            className="flex-1 w-full min-w-0 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:pr-1"
            aria-label="Admin Content Pane"
          >
            <Suspense fallback={<AdminTabFallback />}>
              {activeTab === 'homepage' ? (
                <HomepageEditor isDevPreview={isDevPreview} />
              ) : activeTab === 'about' ? (
                <AboutEditor isDevPreview={isDevPreview} />
              ) : activeTab === 'resources' ? (
                <ResourcesManager isDevPreview={isDevPreview} />
              ) : activeTab === 'journal' ? (
                <JournalManager isDevPreview={isDevPreview} />
              ) : activeTab === 'publishing' ? (
                <PublishingDashboard isDevPreview={isDevPreview} />
              ) : activeTab === 'settings' ? (
                <WebsiteSettingsEditor isDevPreview={isDevPreview} />
              ) : (
                <ProfileEditor isDevPreview={isDevPreview} />
              )}
            </Suspense>
          </section>
        </div>
      </main>
      <GlassToaster side="bottom" align="end" />
    </div>
  );
};
