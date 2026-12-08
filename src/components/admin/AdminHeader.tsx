import React from 'react';
import { LogOut, ExternalLink, ShieldCheck } from 'lucide-react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Menu01Icon } from '@hugeicons/core-free-icons';
import { GlassButton } from '../liquid-glass/glass-button';
import type { AdminUser } from '../../lib/auth/types.ts';

interface AdminHeaderProps {
  user: AdminUser;
  onLogout: () => void;
  mobileNavOpen?: boolean;
  onOpenMobileNav?: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  user,
  onLogout,
  mobileNavOpen = false,
  onOpenMobileNav,
}) => {
  const isDevPreview = Boolean(user.isDevPreview);

  const initials = user.displayName
    ? user.displayName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'AD';

  return (
    <header className="site-chrome-bar sticky top-0 z-30">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          {onOpenMobileNav && (
            <GlassButton
              type="button"
              size="sm"
              material="tinted"
              onClick={onOpenMobileNav}
              aria-label="Open navigation menu"
              aria-expanded={mobileNavOpen}
              aria-controls="admin-mobile-drawer"
              className="lg:hidden w-8 !px-0 -ml-1 bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:bg-[var(--border-hairline)] shrink-0"
            >
              <HugeiconsIcon icon={Menu01Icon} />
            </GlassButton>
          )}

          <a
            href="/admin"
            className="flex items-center gap-2 text-[var(--ink-primary)] font-semibold tracking-tight text-sm sm:text-[15px] no-underline min-w-0 truncate"
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isDevPreview ? 'bg-[var(--status-warning)]' : 'bg-[var(--status-success)]'
              }`}
              aria-hidden="true"
            />
            <span className="truncate">Admin Portal</span>
          </a>

          {isDevPreview ? (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--status-warning-bg)] text-[var(--status-warning)] border border-[var(--status-warning-border)] whitespace-nowrap shrink-0">
              Dev Preview
            </span>
          ) : (
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--status-success-bg)] text-[var(--status-success)] border border-[var(--status-success-border)] whitespace-nowrap shrink-0">
              <ShieldCheck className="w-3 h-3" />
              <span>Authorized</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <GlassButton
            asChild
            size="sm"
            material="tinted"
            className="hidden md:inline-flex bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:bg-[var(--border-hairline)] font-medium"
          >
            <a href="/" target="_blank" rel="noopener noreferrer" className="no-underline">
              <span>View Live Site</span>
              <ExternalLink className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
            </a>
          </GlassButton>

          <div className="flex items-center gap-2 sm:pl-3 sm:border-l border-[var(--border-hairline)]">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Administrator'}
                className="w-7 h-7 rounded-full border border-[var(--border-hairline)] object-cover shrink-0"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-[var(--accent-tint)] border border-[var(--accent-solid)]/25 text-[var(--accent-text)] flex items-center justify-center text-[11px] font-semibold shrink-0">
                {initials}
              </div>
            )}
            <div className="hidden lg:block text-left">
              <div className="text-[13px] font-medium text-[var(--ink-primary)] leading-none">
                {user.displayName || 'Aakash Das'}
              </div>
              <div className="text-[11px] text-[var(--ink-muted)] leading-tight mt-0.5">
                {user.email}
              </div>
            </div>
          </div>

          <GlassButton
            type="button"
            size="sm"
            material="tinted"
            onClick={onLogout}
            title={isDevPreview ? 'Exit development preview' : 'Sign out securely'}
            aria-label={isDevPreview ? 'Exit development preview' : 'Sign out'}
            className="bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:bg-[var(--border-hairline)] min-w-[36px] px-3 font-medium"
          >
            <LogOut className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0" />
            <span className="hidden sm:inline whitespace-nowrap">
              {isDevPreview ? 'Exit Preview' : 'Sign out'}
            </span>
          </GlassButton>
        </div>
      </div>
    </header>
  );
};
