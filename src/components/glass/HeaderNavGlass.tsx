import React, { useState } from 'react';
import { GlassLens } from '@/components/liquid-glass/glass-lens';
import './glassOptics';

export interface HeaderNavItem {
  label: string;
  href: string;
}

interface HeaderNavGlassProps {
  navItems: HeaderNavItem[];
  currentPath: string;
}

function matchActiveHref(items: HeaderNavItem[], path: string): string {
  const found = items.find(
    (item) => path === item.href || (item.href !== '/' && path.startsWith(item.href))
  );
  return found ? found.href : '/';
}

export const HeaderNavGlass: React.FC<HeaderNavGlassProps> = ({
  navItems,
  currentPath,
}) => {
  const [activeHref, setActiveHref] = useState(() => matchActiveHref(navItems, currentPath));

  return (
    <nav className="desktop-nav hidden sm:flex items-center" aria-label="Primary Navigation">
      <div
        data-glass-host=""
        className="relative isolate inline-flex items-center gap-1 rounded-full bg-black/[0.04] dark:bg-white/[0.08] p-1"
      >
        <GlassLens value={activeHref} />
        {navItems.map((item) => {
          const isActive = item.href === activeHref;
          return (
            <div key={item.href} role="tab" aria-selected={isActive} className="relative flex">
              {isActive && (
                <span
                  aria-hidden
                  data-glass-highlight=""
                  className="absolute inset-0 rounded-full bg-white dark:bg-[#2c2c2e] shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:shadow-none [[data-glass-moving]_&]:opacity-0"
                />
              )}
              <a
                href={item.href}
                onClick={() => setActiveHref(item.href)}
                className={`nav-link relative z-20 inline-flex h-8 items-center px-3 rounded-full text-[13.5px] leading-none transition-colors no-underline whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-[#3291FF] ${
                  isActive
                    ? 'nav-link-active text-[#171717] dark:text-[#f5f5f7] font-medium'
                    : 'text-[#666666] dark:text-[#98989d] hover:text-[#171717] dark:hover:text-[#f5f5f7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] font-normal'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span>{item.label}</span>
              </a>
            </div>
          );
        })}
      </div>
    </nav>
  );
};

export default HeaderNavGlass;
