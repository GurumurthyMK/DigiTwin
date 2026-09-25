'use client';

import { useState } from 'react';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { SegmentedControl } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/toast';

export function SystemInteractiveDemos() {
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const { notify } = useToast();
  return (
    <>
      <SegmentedControl
        value={density}
        onChange={setDensity}
        ariaLabel="Density"
        options={[
          { value: 'comfortable', label: 'Comfortable' },
          { value: 'compact', label: 'Compact' },
        ]}
      />
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <EmptyState
          title="No sessions scheduled"
          description="Your next adaptive plan will appear here once scheduling lands in Phase 4."
          actionLabel="Preview plan"
          onAction={() => notify({ title: 'Preview', description: 'Placeholder action — nothing to show yet.', tone: 'info' })}
        />
        <ErrorState
          onRetry={() => notify({ title: 'Retrying…', description: 'Placeholder retry — data is static in Phase 1.', tone: 'info' })}
        />
      </div>
    </>
  );
}
