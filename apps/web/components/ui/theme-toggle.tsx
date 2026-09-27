'use client';

import { Moon, Sun } from 'lucide-react';
import { IconButton } from '@/components/ui/icon-button';
import { useTheme } from '@/lib/theme';

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const isDark = theme === 'dark';
  return (
    <IconButton
      label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={toggle}
      aria-pressed={isDark}
      data-theme-toggle={theme}
    >
      {isDark ? <Moon aria-hidden /> : <Sun aria-hidden />}
    </IconButton>
  );
}
