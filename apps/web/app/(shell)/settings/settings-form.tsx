'use client';

import { useState } from 'react';
import { SegmentedControl } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';

export function SettingsForm() {
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const { notify } = useToast();
  return (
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
      <Button
        size="sm"
        variant="secondary"
        onClick={() => notify({ title: 'Preferences saved', description: 'Phase 1 placeholder — nothing is persisted yet.', tone: 'success' })}
      >
        Save density
      </Button>
    </div>
  );
}
