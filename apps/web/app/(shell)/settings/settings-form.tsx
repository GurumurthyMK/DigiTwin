'use client';

import { useEffect, useState } from 'react';
import { SegmentedControl } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { useTheme, type ThemeName } from '@/lib/theme';

const DENSITY_KEY = 'digitwin-density';

export function SettingsForm() {
  const { theme, setTheme } = useTheme();
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const { notify } = useToast();

  useEffect(() => {
    try {
      const v = localStorage.getItem(DENSITY_KEY);
      if (v === 'compact' || v === 'comfortable') setDensity(v);
    } catch {
      /* storage unavailable */
    }
  }, []);

  function saveDensity() {
    try {
      localStorage.setItem(DENSITY_KEY, density);
    } catch {
      /* storage unavailable — selection still applies for the session */
    }
    notify({ title: 'Preferences saved', description: 'Your appearance choices apply on this device.', tone: 'success' });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <p className="text-[13px] font-medium text-white">
          Theme
        </p>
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
      <div className="flex flex-col gap-1.5">
        <p className="text-[13px] font-medium text-white">Density</p>
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl
            value={density}
            onChange={setDensity}
            ariaLabel="Interface density"
            options={[
              { value: 'comfortable', label: 'Comfortable' },
              { value: 'compact', label: 'Compact' },
            ]}
          />
          <Button size="sm" variant="secondary" onClick={saveDensity}>
            Save preferences
          </Button>
        </div>
      </div>
    </div>
  );
}
