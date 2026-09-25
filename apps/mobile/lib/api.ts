/**
 * Typed HTTP client for the DigiTwin API.
 * iOS simulator reaches the Mac via localhost; physical devices and the
 * Android emulator need the machine's LAN IP or 10.0.2.2 — set
 * EXPO_PUBLIC_API_URL in apps/mobile/.env (see .env.example).
 */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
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
