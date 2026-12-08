import React, { useEffect } from 'react';
import {
  User,
  Home,
  FileText,
  BookOpen,
  PenSquare,
  Globe,
  Settings,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon } from '@hugeicons/core-free-icons';
import { GlassButton } from '../liquid-glass/glass-button';
import type { AdminUser } from '../../lib/auth/types.ts';

export type AdminTab =
  | 'profile'
  | 'homepage'
  | 'about'
  | 'resources'
  | 'journal'
  | 'publishing'
  | 'settings';

interface AdminSidebarProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  user?: AdminUser;
}

const NAV_ITEMS: Array<{
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'homepage', label: 'Homepage', icon: Home },
  { id: 'about', label: 'About', icon: FileText },
  { id: 'resources', label: 'Resources', icon: BookOpen },
  { id: 'journal', label: 'Journal', icon: PenSquare },
  { id: 'publishing', label: 'Publishing', icon: Globe },
  { id: 'settings', label: 'Website Settings', icon: Settings },
];

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeTab,
  onSelectTab,
  mobileOpen = false,
  onCloseMobile,
  user,
}) => {
  useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseMobile?.();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen, onCloseMobile]);

  const handleMobileSelect = (tab: AdminTab) => {
    onSelectTab(tab);
    onCloseMobile?.();
  };

  return (
    <>
      {/* Desktop Sidebar Navigation (1024px+) */}
      <aside className="hidden lg:block w-56 shrink-0 lg:max-h-full lg:min-h-0 lg:overflow-y-auto">
        <nav aria-label="Admin Navigation" className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-2 flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const IconComponent = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-[13.5px] whitespace-nowrap cursor-pointer text-left w-full transition-colors ${
                  isActive
                    ? 'bg-[var(--accent-tint)] text-[var(--accent-text)] font-medium'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] font-normal'
                }`}
              >
                <IconComponent
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[var(--accent-text)]' : 'text-[var(--ink-muted)]'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Mobile & Tablet Navigation Drawer (< 1024px) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/25 backdrop-blur-xs"
            aria-hidden="true"
            onClick={() => onCloseMobile?.()}
          />

          <div
            id="admin-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Admin Navigation Drawer"
            className="relative z-10 w-[280px] max-w-[85vw] h-full bg-[var(--bg-elevated)] border-r border-[var(--border-hairline)] shadow-[var(--shadow-elevated)] flex flex-col"
          >
            <div className="h-14 px-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    user?.isDevPreview ? 'bg-[var(--status-warning)]' : 'bg-[var(--status-success)]'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-[14px] font-semibold text-[var(--ink-primary)] truncate">
                  Admin Menu
                </span>
              </div>

              <GlassButton
                type="button"
                size="sm"
                material="tinted"
                onClick={() => onCloseMobile?.()}
                aria-label="Close navigation menu"
                className="w-8 !px-0 bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--border-hairline)] shrink-0"
              >
                <HugeiconsIcon icon={Cancel01Icon} />
              </GlassButton>
            </div>

            {user && (
              <div className="px-4 py-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[var(--ink-primary)] truncate">
                    {user.displayName || 'Aakash Das'}
                  </div>
                  {user.email && (
                    <div className="text-[11px] text-[var(--ink-muted)] truncate mt-0.5">
                      {user.email}
                    </div>
                  )}
                </div>
                {user.isDevPreview ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--status-warning-bg)] text-[var(--status-warning)] border border-[var(--status-warning-border)] shrink-0">
                    Dev Preview
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--status-success-bg)] text-[var(--status-success)] border border-[var(--status-success-border)] shrink-0">
                    <ShieldCheck className="w-3 h-3" />
                    <span>Authorized</span>
                  </span>
                )}
              </div>
            )}

            <nav
              aria-label="Mobile Admin Navigation"
              className="flex-1 overflow-y-auto p-3 flex flex-col gap-1"
            >
              {NAV_ITEMS.map((item) => {
                const IconComponent = item.icon;
                const isActive = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleMobileSelect(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex items-center gap-3 px-3.5 min-h-[44px] py-2.5 rounded-[10px] text-[14px] cursor-pointer text-left w-full transition-colors ${
                      isActive
                        ? 'bg-[var(--accent-tint)] text-[var(--accent-text)] font-medium'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] font-normal'
                    }`}
                  >
                    <IconComponent
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[var(--accent-text)]' : 'text-[var(--ink-muted)]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-3 border-t border-[var(--border-hairline)] shrink-0">
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 px-3.5 min-h-[44px] py-2 rounded-[10px] text-[13.5px] font-medium text-[var(--ink-muted)] hover:text-[var(--accent-text)] hover:bg-[var(--bg-surface)] no-underline"
              >
                <span>View Live Site</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
