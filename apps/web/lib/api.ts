/**
 * Typed HTTP client for the DigiTwin API.
 * The base URL is resolved at runtime (server-injected `API_URL`) so the
 * same container image can be promoted across environments without a
 * rebuild. `NEXT_PUBLIC_API_URL` remains the build-time fallback.
 * Every request carries a timeout; network failures map to status 0 with
 * human-readable messages so UI states can distinguish offline/timeout.
 */

declare global {
  interface Window {
    __DIGITWIN_API_URL__?: string;
  }
}

function resolveApiUrl(): string {
  if (typeof window !== 'undefined' && window.__DIGITWIN_API_URL__) {
    return window.__DIGITWIN_API_URL__.replace(/\/+$/, '');
  }
  return (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/+$/, '');
}

export const API_URL = resolveApiUrl();

const TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch (e) {
    clearTimeout(timer);
    if (e instanceof DOMException && e.name === 'AbortError') {
      throw new ApiError(0, 'Request timed out — check your connection and try again.');
    }
    throw new ApiError(0, 'Network unavailable — check your connection and try again.');
  }
  clearTimeout(timer);
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = typeof body?.detail === 'string' ? body.detail : `Request failed (${res.status})`;
    throw new ApiError(res.status, detail);
  }
  return body as T;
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
