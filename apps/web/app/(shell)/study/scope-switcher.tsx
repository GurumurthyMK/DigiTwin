'use client';

import { useState } from 'react';
import { SegmentedControl } from '@/components/ui/tabs';

export function ScopeSwitcher() {
  const [v, setV] = useState<'day' | 'week'>('day');
  return (
    <SegmentedControl
      value={v}
      onChange={setV}
      ariaLabel="Study scope"
      options={[
        { value: 'day', label: 'Day' },
        { value: 'week', label: 'Week' },
      ]}
    />
  );
}
