export const THEMES = ['light', 'dark', 'system'] as const;
export type Theme = (typeof THEMES)[number];
export type ResolvedTheme = Exclude<Theme, 'system'>;

export const THEME_STORAGE_KEY = 'vrc:theme';
export const LEGACY_THEME_STORAGE_KEY = 'vite-ui-theme';

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && THEMES.includes(value as Theme);
}

export function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function resolveTheme(theme: Theme, systemTheme: ResolvedTheme): ResolvedTheme {
  return theme === 'system' ? systemTheme : theme;
}

export function readStoredTheme(storageKey = THEME_STORAGE_KEY): Theme | null {
  if (typeof window === 'undefined') return null;

  try {
    const stored = window.localStorage.getItem(storageKey);
    const legacy = window.localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    const value = stored ?? legacy;
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
}

export function writeStoredTheme(theme: Theme, storageKey = THEME_STORAGE_KEY): boolean {
  if (typeof window === 'undefined') return false;

  try {
    window.localStorage.setItem(storageKey, theme);
    return true;
  } catch {
    return false;
  }
}
