import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { api } from './api';
import type { ApiError } from './api';
import { DEMO_TOKEN, demoUser } from './demo/seed';
import { useDemoStore } from './demo/store';
import { clearQueries } from './query-client';
import type { AuthResponse, UserPublic } from './twin-types';

const TOKEN_KEY = 'digitwin-token';
/** Persists an offline demo visit so it survives app restarts (no network needed to restore). */
const DEMO_KEY = 'digitwin-demo';

export type SessionMode = 'api' | 'demo';

interface AuthState {
  token: string | null;
  user: UserPublic | null;
  mode: SessionMode;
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
  mode: 'api',
  initialized: false,
  error: null,

  initialize: async () => {
    try {
      // Offline demo visits restore locally — never hit the network here.
      const demo = await SecureStore.getItemAsync(DEMO_KEY);
      if (demo === '1') {
        useDemoStore.getState().enter();
        set({ token: DEMO_TOKEN, user: demoUser(), mode: 'demo', initialized: true });
        return;
      }
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      if (!token) {
        set({ initialized: true });
        return;
      }
      const user = await api.get<UserPublic>('/api/v1/auth/me', token);
      set({ token, user, mode: 'api', initialized: true });
    } catch {
      await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
      await SecureStore.deleteItemAsync(DEMO_KEY).catch(() => {});
      useDemoStore.getState().exit();
      set({ token: null, user: null, mode: 'api', initialized: true });
    }
  },

  login: async (email, password) => {
    set({ error: null });
    try {
      const res = await api.post<AuthResponse>('/api/v1/auth/login', { email, password });
      await SecureStore.setItemAsync(TOKEN_KEY, res.access_token);
      await SecureStore.deleteItemAsync(DEMO_KEY).catch(() => {});
      useDemoStore.getState().exit();
      clearQueries();
      set({ token: res.access_token, user: res.user, mode: 'api' });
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
      await SecureStore.deleteItemAsync(DEMO_KEY).catch(() => {});
      useDemoStore.getState().exit();
      clearQueries();
      set({ token: res.access_token, user: res.user, mode: 'api' });
    } catch (e) {
      set({ error: (e as ApiError).message ?? 'Registration failed' });
      throw e;
    }
  },

  loginDemo: async () => {
    // Fully local: seed the offline demo session, no API involved.
    set({ error: null });
    useDemoStore.getState().enter();
    await SecureStore.setItemAsync(DEMO_KEY, '1');
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
    clearQueries();
    set({ token: DEMO_TOKEN, user: demoUser(), mode: 'demo' });
  },

  logout: async () => {
    const { token, mode } = get();
    if (mode === 'demo') {
      // Local-only sign-out: nothing to revoke server-side.
      await SecureStore.deleteItemAsync(DEMO_KEY).catch(() => {});
      useDemoStore.getState().exit();
      clearQueries();
      set({ token: null, user: null, mode: 'api' });
      return;
    }
    try {
      if (token) await api.post('/api/v1/auth/logout', {}, token);
    } catch {
      /* best-effort; the token is discarded regardless */
    }
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
    await SecureStore.deleteItemAsync(DEMO_KEY).catch(() => {});
    useDemoStore.getState().exit();
    clearQueries();
    set({ token: null, user: null, mode: 'api' });
  },

  clearError: () => set({ error: null }),
}));
