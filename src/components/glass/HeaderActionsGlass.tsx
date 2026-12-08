import React, { Suspense, lazy, useEffect, useLayoutEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowUpRight01Icon,
  Cancel01Icon,
  Menu01Icon,
  Moon02Icon,
  Sun02Icon,
} from '@hugeicons/core-free-icons';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { TINTED_SECONDARY_CLASS } from './glassOptics';

const LazyHeaderContactDialog = lazy(() => import('./HeaderContactDialogGlass'));

interface HeaderActionsGlassProps {
  email: string;
}

export const HeaderActionsGlass: React.FC<HeaderActionsGlassProps> = ({ email }) => {
  const [isDark, setIsDark] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [mountComposer, setMountComposer] = useState(false);

  useLayoutEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  useEffect(() => {
    const syncDrawer = (open: boolean) => {
      const drawer = document.getElementById('mobile-nav-drawer');
      if (!drawer) return;
      if (open) drawer.removeAttribute('hidden');
      else drawer.setAttribute('hidden', '');
      setMobileOpen(open);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const drawer = document.getElementById('mobile-nav-drawer');
        if (drawer && !drawer.hasAttribute('hidden')) {
          syncDrawer(false);
          document.getElementById('mobile-nav-toggle')?.focus();
        }
      }
    };

    const drawer = document.getElementById('mobile-nav-drawer');
    const links = drawer?.querySelectorAll('.mobile-nav-link');
    const closeOnNav = () => syncDrawer(false);
    links?.forEach((lnk) => lnk.addEventListener('click', closeOnNav));
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      links?.forEach((lnk) => lnk.removeEventListener('click', closeOnNav));
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleToggleTheme = () => {
    const nextDark = document.documentElement.classList.toggle('dark');
    try {
      localStorage.setItem('theme', nextDark ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', nextDark ? '#000000' : '#ffffff');
    }
    setIsDark(nextDark);
  };

  const handleToggleMobileMenu = () => {
    const drawer = document.getElementById('mobile-nav-drawer');
    if (!drawer) return;
    const willOpen = drawer.hasAttribute('hidden');
    if (willOpen) drawer.removeAttribute('hidden');
    else drawer.setAttribute('hidden', '');
    setMobileOpen(willOpen);
  };

  return (
    <div className="header-actions flex items-center gap-2 shrink-0 overflow-visible">
      <GlassButton
        type="button"
        size="md"
        material="tinted"
        tempo="quick"
        onMouseEnter={() => {
          void import('./HeaderContactDialogGlass');
        }}
        onClick={() => {
          setMountComposer(true);
          setComposerOpen(true);
        }}
        className={`header-contact-link max-sm:hidden sm:inline-flex font-medium text-[13.5px] ${TINTED_SECONDARY_CLASS}`}
        icon={<HugeiconsIcon icon={ArrowUpRight01Icon} />}
        iconPosition="end"
        aria-label="Say hello"
      >
        <span>Say hello</span>
      </GlassButton>

      {mountComposer && (
        <Suspense fallback={null}>
          <LazyHeaderContactDialog
            email={email}
            open={composerOpen}
            onOpenChange={setComposerOpen}
          />
        </Suspense>
      )}

      <GlassButton
        type="button"
        id="theme-toggle-btn"
        data-theme-toggle=""
        size="md"
        material="tinted"
        tempo="quick"
        onClick={handleToggleTheme}
        className={`${TINTED_SECONDARY_CLASS} theme-toggle-btn w-10 !px-0`}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        <HugeiconsIcon icon={isDark ? Sun02Icon : Moon02Icon} />
      </GlassButton>

      <GlassButton
        type="button"
        id="mobile-nav-toggle"
        size="md"
        material="tinted"
        tempo="quick"
        onClick={handleToggleMobileMenu}
        className={`${TINTED_SECONDARY_CLASS} mobile-menu-btn sm:hidden w-10 !px-0`}
        aria-label="Toggle navigation menu"
        aria-expanded={mobileOpen}
        aria-controls="mobile-nav-drawer"
      >
        <HugeiconsIcon icon={mobileOpen ? Cancel01Icon : Menu01Icon} />
      </GlassButton>
    </div>
  );
};

export default HeaderActionsGlass;
