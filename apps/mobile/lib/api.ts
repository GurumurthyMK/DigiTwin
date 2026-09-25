/**
 * Typed HTTP client for the DigiTwin API.
 * iOS simulator reaches the Mac via localhost; physical devices and the
 * Android emulator need the machine's LAN IP or 10.0.2.2 — set
 * EXPO_PUBLIC_API_URL in apps/mobile/.env (see .env.example).
 * Requests time out; network failures map to status 0 with readable text.
 */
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
  } catch {
    clearTimeout(timer);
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
