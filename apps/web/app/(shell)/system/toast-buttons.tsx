'use client';

import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';

export function SystemToastButtons() {
  const { notify } = useToast();
  return (
    <span className="inline-flex gap-2">
      <Button
        size="sm"
        variant="secondary"
        onClick={() => notify({ title: 'Session saved', description: 'Placeholder feedback — nothing persisted.', tone: 'success' })}
      >
        Toast: success
      </Button>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => notify({ title: 'Sync paused', description: 'You are offline. Changes will retry.', tone: 'warning' })}
      >
        Toast: warning
      </Button>
    </span>
  );
}
