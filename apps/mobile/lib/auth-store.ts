import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { api } from './api';
import type { ApiError } from './api';
import type { AuthResponse, UserPublic } from './twin-types';

const TOKEN_KEY = 'digitwin-token';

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

export const useAuth = create<AuthState>()((set, get) => ({
  token: null,
  user: null,
  initialized: false,
  error: null,

  initialize: async () => {
    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      if (!token) {
        set({ initialized: true });
        return;
      }
      const user = await api.get<UserPublic>('/api/v1/auth/me', token);
      set({ token, user, initialized: true });
    } catch {
      await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
      set({ token: null, user: null, initialized: true });
    }
  },

  login: async (email, password) => {
    set({ error: null });
    try {
      const res = await api.post<AuthResponse>('/api/v1/auth/login', { email, password });
      await SecureStore.setItemAsync(TOKEN_KEY, res.access_token);
      set({ token: res.access_token, user: res.user });
    } catch (e) {
      set({ error: (e as ApiError).message ?? 'Sign-in failed' });
      throw e;
    }
  },

  register: async (email, password, name) => {
    set({ error: null });
    try {
      const res = await api.post<AuthResponse>('/api/v1/auth/register', { email, password, name });
      await SecureStore.setItemAsync(TOKEN_KEY, res.access_token);
      set({ token: res.access_token, user: res.user });
    } catch (e) {
      set({ error: (e as ApiError).message ?? 'Registration failed' });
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
      /* best-effort; the token is discarded regardless */
    }
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
    set({ token: null, user: null });
  },

  clearError: () => set({ error: null }),
}));
