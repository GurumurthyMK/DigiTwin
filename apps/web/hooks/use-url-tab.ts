'use client';

import { useCallback } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

/** Tab state synced to `?view=` for deep links and back-button support. */
export function useUrlTab(defaultTab: string, valid: string[]): [string, (v: string) => void] {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = params.get('view');
  const tab = current && valid.includes(current) ? current : defaultTab;
  const setTab = useCallback(
    (v: string) => {
      const next = new URLSearchParams(params.toString());
      if (v === defaultTab) next.delete('view');
      else next.set('view', v);
      const qs = next.toString();
      router.replace(`${pathname}${qs ? `?${qs}` : ''}`, { scroll: false });
    },
    [router, pathname, params, defaultTab],
  );
  return [tab, setTab];
}
