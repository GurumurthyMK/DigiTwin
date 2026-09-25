'use client';

import { create } from 'zustand';
import { api, type ApiError } from '@/lib/api';
import type { AuthResponse, UserPublic } from '@/lib/twin-types';

const STORAGE_KEY = 'digitwin-token';

interface AuthState {
  token: string | null;
  user: UserPublic | null;
  initialized: boolean;
  error: string | null;
  initialize: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  loginDemo: () => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

function readStoredToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export const useAuth = create<AuthState>()((set, get) => ({
  token: null,
  user: null,
  initialized: false,
  error: null,

  initialize: async () => {
    const token = readStoredToken();
    if (!token) {
      set({ initialized: true });
      return;
    }
    try {
      const user = await api.get<UserPublic>('/api/v1/auth/me', token);
      set({ token, user, initialized: true });
    } catch {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* offline */
      }
      set({ token: null, user: null, initialized: true });
    }
  },

  login: async (email, password) => {
    set({ error: null });
    try {
      const res = await api.post<AuthResponse>('/api/v1/auth/login', { email, password });
      localStorage.setItem(STORAGE_KEY, res.access_token);
      set({ token: res.access_token, user: res.user });
    } catch (e) {
      set({ error: (e as ApiError).message });
      throw e;
    }
  },

  register: async (email, password, name) => {
    set({ error: null });
    try {
      const res = await api.post<AuthResponse>('/api/v1/auth/register', { email, password, name });
      localStorage.setItem(STORAGE_KEY, res.access_token);
      set({ token: res.access_token, user: res.user });
    } catch (e) {
      set({ error: (e as ApiError).message });
      throw e;
    }
  },

  loginDemo: async () => {
    await get().login('demo@digitwin.app', 'digitwin-demo-2026');
  },

  logout: async () => {
    const { token } = get();
    try {
      if (token) await api.post('/api/v1/auth/logout', {}, token);
    } catch {
      /* logout is best-effort; the token is discarded regardless */
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* offline */
    }
    set({ token: null, user: null });
  },

  clearError: () => set({ error: null }),
}));
