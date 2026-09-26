import { QueryClient } from '@tanstack/react-query';

/** Shared client so session transitions can drop cached API/demo data on mode switches. */
export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false } },
});

export function clearQueries(): void {
  void queryClient.clear();
}
