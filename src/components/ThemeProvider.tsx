import { useCallback, useEffect, useMemo, useState } from 'react';
import { ThemeContext } from '@/components/theme-context';
import {
  THEME_STORAGE_KEY,
  getSystemTheme,
  readStoredTheme,
  resolveTheme,
  writeStoredTheme,
  type ResolvedTheme,
  type Theme,
} from '@/lib/theme';

type ThemeProviderProps = {
  children: React.ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
};

export function ThemeProvider({
  children,
  defaultTheme = 'system',
  storageKey = THEME_STORAGE_KEY,
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(
    () => readStoredTheme(storageKey) ?? defaultTheme,
  );
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() => getSystemTheme());
  const [persistenceFailed, setPersistenceFailed] = useState(false);
  const resolvedTheme = resolveTheme(theme, systemTheme);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? 'dark' : 'light');
    };

    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', resolvedTheme === 'dark');
    root.style.colorScheme = resolvedTheme;
  }, [resolvedTheme]);

  const setTheme = useCallback(
    (nextTheme: Theme) => {
      setThemeState(nextTheme);
      setPersistenceFailed(!writeStoredTheme(nextTheme, storageKey));
    },
    [storageKey],
  );

  const toggleTheme = useCallback(() => {
    const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
    setThemeState(nextTheme);
    setPersistenceFailed(!writeStoredTheme(nextTheme, storageKey));
  }, [resolvedTheme, storageKey]);

  const value = useMemo(
    () => ({ theme, resolvedTheme, setTheme, toggleTheme, persistenceFailed }),
    [theme, resolvedTheme, setTheme, toggleTheme, persistenceFailed],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
