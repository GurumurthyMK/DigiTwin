'use client';

import { useEffect, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import { ThemeProvider } from '@/lib/theme';
import type { OnboardingStatus, TwinAggregate } from '@/lib/twin-types';

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false } },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <ThemeProvider>{children}</ThemeProvider>
    </QueryClientProvider>
  );
}

export function useOnboardingStatus(enabled: boolean) {
  const token = useAuth((s) => s.token);
  return useQuery({
    queryKey: ['onboarding-status'],
    queryFn: () => api.get<OnboardingStatus>('/api/v1/onboarding/status', token),
    enabled: enabled && !!token,
  });
}

export function useTwin(enabled = true) {
  const token = useAuth((s) => s.token);
  return useQuery({
    queryKey: ['twin'],
    queryFn: () => api.get<TwinAggregate>('/api/v1/twin', token),
    enabled: enabled && !!token,
    retry: (count, err) => (err instanceof Error && 'status' in err && (err as { status: number }).status === 404 ? false : count < 1),
  });
}

/** Protects the app shell: requires auth, then routes to onboarding until complete. */
export function ShellGate({ children, allowIncomplete = false }: { children: ReactNode; allowIncomplete?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const { token, initialized, initialize } = useAuth();
  const statusQuery = useOnboardingStatus(initialized && !!token);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    if (!initialized) return;
    if (!token) {
      router.replace('/login');
      return;
    }
    if (statusQuery.data && !statusQuery.data.completed && !allowIncomplete && pathname !== '/onboarding') {
      router.replace('/onboarding');
      return;
    }
    // Completed users may revisit /onboarding to refresh their state
    // (each completion freezes a new snapshot — history is preserved).
  }, [initialized, token, statusQuery.data, pathname, router, allowIncomplete]);

  if (!initialized || !token) {
    return (
      <main className="flex min-h-screen items-center justify-center" aria-busy="true" aria-label="Loading">
        <div className="size-8 animate-spin rounded-full border-2 border-white/10 border-t-[#6D5DFB]" />
      </main>
    );
  }
  if (statusQuery.isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center" aria-busy="true" aria-label="Loading">
        <div className="size-8 animate-spin rounded-full border-2 border-white/10 border-t-[#6D5DFB]" />
      </main>
    );
  }
  return <>{children}</>;
}
