'use client';

import { SegmentedControl } from '@/components/ui/tabs';
import { useTheme, type ThemeName } from '@/lib/theme';

export function SettingsForm() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-[13px] font-medium text-white">Theme</p>
      <p className="text-xs text-[#9AA3B2]">Dark is the default. Light is a calmer equivalent for bright rooms.</p>
      <div className="mt-1">
        <SegmentedControl
          value={theme}
          onChange={(v) => setTheme(v as ThemeName)}
          ariaLabel="Color theme"
          options={[
            { value: 'dark', label: 'Dark' },
            { value: 'light', label: 'Light' },
          ]}
        />
      </div>
    </div>
  );
}
