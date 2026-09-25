import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { api, ApiError } from './api';
import { useAuth } from './auth-store';
import type { OnboardingStatus, TwinAggregate } from './twin-types';

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false } },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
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
    retry: (count, err) =>
      err instanceof ApiError && err.status === 404 ? false : count < 1,
  });
}
