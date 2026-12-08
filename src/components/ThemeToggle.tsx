import * as React from 'react';
import { Moon, Sun } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';

export function ThemeToggle() {
  const [theme, setTheme] = React.useState<'light' | 'dark'>('light');
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const isDark = document.documentElement.classList.contains('dark');
    setTheme(isDark ? 'dark' : 'light');
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      if (themeMeta) themeMeta.setAttribute('content', '#000000');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      if (themeMeta) themeMeta.setAttribute('content', '#ffffff');
    }
  };

  if (!mounted) {
    return (
      <GlassButton
        size="sm"
        material="clear"
        className="w-11 sm:w-8 h-11 sm:h-8 !px-0 rounded-full text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
        aria-label="Toggle theme"
        icon={<Sun aria-hidden="true" />}
      />
    );
  }

  return (
    <GlassButton
      size="sm"
      material="clear"
      onClick={toggleTheme}
      className="w-11 sm:w-8 h-11 sm:h-8 !px-0 rounded-full text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      icon={
        theme === 'dark' ? (
          <Sun aria-hidden="true" />
        ) : (
          <Moon aria-hidden="true" />
        )
      }
    />
  );
}

export default ThemeToggle;
