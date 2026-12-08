import React, { useEffect, useLayoutEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowUpRight01Icon,
  Cancel01Icon,
  Copy01Icon,
  Mail01Icon,
  Menu01Icon,
  Moon02Icon,
  Sun02Icon,
} from '@hugeicons/core-free-icons';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog';
import { GlassInput } from '@/components/liquid-glass/glass-input';
import { GlassSelect } from '@/components/liquid-glass/glass-select';
import { GlassSlideToConfirm } from '@/components/liquid-glass/glass-slide-to-confirm';
import { toast } from '@/components/liquid-glass/glass-toast';
import { FLAT_INPUT_OPTICS, TINTED_SECONDARY_CLASS } from './glassOptics';

interface HeaderActionsGlassProps {
  email: string;
}

const TOPIC_OPTIONS = [
  { value: 'General Inquiry', label: 'General Inquiry' },
  { value: 'Collaboration & Speaking', label: 'Collaboration & Speaking' },
  { value: 'RisePaisa Partnership', label: 'RisePaisa Partnership' },
  { value: 'Resource Feedback', label: 'Resource Feedback' },
];

export const HeaderActionsGlass: React.FC<HeaderActionsGlassProps> = ({ email }) => {
  const [isDark, setIsDark] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [senderName, setSenderName] = useState('');
  const [topic, setTopic] = useState<string>('General Inquiry');
  const [note, setNote] = useState('');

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

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      toast.success('Email copied to clipboard');
    } catch {
      const el = document.createElement('input');
      el.value = email;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      toast.success('Email copied to clipboard');
    }
  };

  const handleConfirmSend = () => {
    const subject = encodeURIComponent(
      senderName.trim() ? `${topic} — from ${senderName.trim()}` : topic
    );
    const body = encodeURIComponent(note.trim() || 'Hi Aakash,\n\n');
    toast.success('Opening email draft');
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
    window.setTimeout(() => {
      setComposerOpen(false);
      setNote('');
    }, 350);
  };

  return (
    <div className="header-actions flex items-center gap-2 shrink-0 overflow-visible">
      <GlassButton
        type="button"
        size="md"
        material="tinted"
        tempo="quick"
        onClick={() => setComposerOpen(true)}
        className={`header-contact-link max-sm:hidden sm:inline-flex font-medium text-[13.5px] ${TINTED_SECONDARY_CLASS}`}
        icon={<HugeiconsIcon icon={ArrowUpRight01Icon} />}
        iconPosition="end"
        aria-label="Say hello"
      >
        <span>Say hello</span>
      </GlassButton>

      <GlassDialog open={composerOpen} onOpenChange={setComposerOpen}>
        <GlassDialogContent className="max-w-md text-[var(--ink-primary)]">
          <GlassDialogTitle>Say hello</GlassDialogTitle>
          <GlassDialogDescription>
            Reach out to Aakash Das directly via {email}.
          </GlassDialogDescription>

          <div className="flex flex-wrap gap-2 pt-2">
            <GlassButton
              asChild
              size="sm"
              material="tinted"
              tempo="quick"
              className={`${TINTED_SECONDARY_CLASS} font-medium`}
              icon={<HugeiconsIcon icon={Mail01Icon} />}
              iconPosition="start"
            >
              <a href={`mailto:${email}`} className="no-underline">
                <span>Open email app</span>
              </a>
            </GlassButton>

            <GlassButton
              type="button"
              size="sm"
              material="tinted"
              tempo="quick"
              onClick={handleCopyEmail}
              className={`${TINTED_SECONDARY_CLASS} font-medium`}
              icon={<HugeiconsIcon icon={Copy01Icon} />}
              iconPosition="start"
            >
              <span>Copy email</span>
            </GlassButton>
          </div>

          <div className="flex flex-col gap-3.5 pt-2 border-t border-[var(--border-hairline)]">
            <GlassInput
              id="contact-name-input"
              size="lg"
              material="tinted"
              optics={FLAT_INPUT_OPTICS}
              value={senderName}
              onValueChange={setSenderName}
              placeholder="Your name (optional)"
              aria-label="Your name"
              className="w-full rounded-full border border-[var(--border-input)] bg-[var(--bg-elevated)]"
            />

            <GlassSelect
              label="Topic"
              options={TOPIC_OPTIONS}
              value={topic}
              onValueChange={(next) => {
                if (next) setTopic(next);
              }}
              tempo="quick"
              className="!w-full"
            />

            <GlassInput
              id="contact-note-input"
              size="lg"
              material="tinted"
              optics={FLAT_INPUT_OPTICS}
              value={note}
              onValueChange={setNote}
              placeholder="Write a brief message..."
              aria-label="Message"
              clearable
              className="w-full rounded-full border border-[var(--border-input)] bg-[var(--bg-elevated)]"
            />

            <div className="pt-1">
              <GlassSlideToConfirm
                size="md"
                pendingLabel="Opening..."
                successLabel="Draft opened"
                fillClassName="bg-[#0066CC] text-white"
                onConfirm={handleConfirmSend}
              >
                Slide to compose email
              </GlassSlideToConfirm>
            </div>
          </div>

          <GlassDialogFooter>
            <GlassDialogClose variant="quiet">Close</GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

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
