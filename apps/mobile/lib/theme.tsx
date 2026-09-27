import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { darkColors, lightColors, type ThemeColors, type ThemeName } from '@/constants/tokens';

export type { ThemeColors, ThemeName };

const THEME_KEY = 'digitwin-theme';
const DEFAULT_THEME: ThemeName = 'dark';

interface ThemeContextValue {
  theme: ThemeName;
  colors: ThemeColors;
  setTheme: (t: ThemeName) => void;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: DEFAULT_THEME,
  colors: darkColors,
  setTheme: () => {},
  toggle: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>(DEFAULT_THEME);

  useEffect(() => {
    SecureStore.getItemAsync(THEME_KEY)
      .then((v) => {
        if (v === 'light' || v === 'dark') setThemeState(v);
      })
      .catch(() => {});
  }, []);

  const setTheme = useCallback((t: ThemeName) => {
    setThemeState(t);
    SecureStore.setItemAsync(THEME_KEY, t).catch(() => {});
  }, []);

  const toggle = useCallback(() => {
    setThemeState((prev) => {
      const next: ThemeName = prev === 'dark' ? 'light' : 'dark';
      SecureStore.setItemAsync(THEME_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, colors: theme === 'dark' ? darkColors : lightColors, setTheme, toggle }),
    [theme, setTheme, toggle],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

/** Active palette — use inside components so light/dark both apply. */
export function useColors(): ThemeColors {
  return useContext(ThemeContext).colors;
}
