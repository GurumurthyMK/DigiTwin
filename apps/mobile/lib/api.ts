/**
 * Typed HTTP client for the DigiTwin API.
 * iOS simulator reaches the Mac via localhost; physical devices and the
 * Android emulator need the machine's LAN IP or 10.0.2.2 — set
 * EXPO_PUBLIC_API_URL in apps/mobile/.env (see .env.example).
 * Requests time out; network failures map to status 0 with readable text.
 *
 * Demo sessions (entered via "Explore the seeded demo") are served by the
 * mobile-only offline demo router and never touch the network.
 */
import { demoHandle, type DemoResult } from './demo/router';
import { isDemoSession } from './demo/store';

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';

const TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  // Auth endpoints always hit the network: switching from a demo visit back
  // to a real account (login/register) must not be swallowed by the router.
  if (isDemoSession() && !path.startsWith('/api/v1/auth/')) return demoRequest<T>(path, options);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    // RN and undici lib types disagree on AbortSignal; the runtime shapes match.
    const init = {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    } as Parameters<typeof fetch>[1];
    res = await fetch(`${API_URL}${path}`, init);
  } catch {
    clearTimeout(timer);
    throw new ApiError(0, 'Network unavailable — check your connection and try again.');
  }
  clearTimeout(timer);
  if (res.status === 204) return undefined as T;
  const body = (await res.json().catch(() => ({}))) as { detail?: unknown };
  if (!res.ok) {
    const detail = typeof body?.detail === 'string' ? body.detail : `Request failed (${res.status})`;
    throw new ApiError(res.status, detail);
  }
  return body as T;
}

/** Offline demo path: route to the local demo store, never to the network. */
function demoRequest<T>(path: string, options: RequestInit): T {
  const method = (options.method ?? 'GET').toUpperCase();
  let payload: unknown = {};
  if (typeof options.body === 'string' && options.body.length > 0) {
    try {
      payload = JSON.parse(options.body) as unknown;
    } catch {
      payload = {};
    }
  }
  let result: DemoResult;
  try {
    result = demoHandle(method, path, payload);
  } catch (e) {
    throw new ApiError(0, e instanceof Error ? e.message : 'Demo data unavailable.');
  }
  if (result.status === 204) return undefined as T;
  if (result.status >= 400) {
    const body = result.body as { detail?: unknown };
    throw new ApiError(result.status, typeof body?.detail === 'string' ? body.detail : `Request failed (${result.status})`);
  }
  return result.body as T;
}

export const api = {
  get: <T,>(path: string, token?: string | null) => request<T>(path, {}, token),
  post: <T,>(path: string, payload: unknown, token?: string | null) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(payload) }, token),
  patch: <T,>(path: string, payload: unknown, token?: string | null) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(payload) }, token),
  delete: <T,>(path: string, token?: string | null) =>
    request<T>(path, { method: 'DELETE' }, token),
};
