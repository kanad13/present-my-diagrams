/**
 * Dual-theme preference storage and OS `prefers-color-scheme` synchronization.
 *
 * Wraps `localStorage` access in `try/catch` so strict `file://` browser
 * origins fall back to the operating system appearance without errors.
 */
import { useCallback, useEffect, useState } from 'react';
import { useMediaQuery } from './useMediaQuery';

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'pmd-theme';

/**
 * Reads the persisted theme preference from `localStorage`.
 *
 * Returns `'system'` when unset, invalid, or blocked on restricted `file://` origins.
 *
 * @returns The stored or fallback `ThemePreference`.
 */
function readStoredTheme(): ThemePreference {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // Ignore storage access errors on restricted file:// origins.
  }
  return 'system';
}

/**
 * Persists the user's selected theme preference in `localStorage`.
 *
 * Silently ignores storage write errors on restricted `file://` origins.
 *
 * @param pref - Theme preference (`'system'`, `'light'`, or `'dark'`) to save.
 */
function writeStoredTheme(pref: ThemePreference): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, pref);
  } catch {
    // Ignore storage write errors on restricted file:// origins.
  }
}

/**
 * Resolves an explicit or system theme preference into a concrete palette mode.
 *
 * @param pref - User preference (`'system'`, `'light'`, or `'dark'`).
 * @param systemDark - Whether the OS matches `(prefers-color-scheme: dark)`.
 * @returns `'light'` or `'dark'`.
 */
function resolveTheme(pref: ThemePreference, systemDark: boolean): ResolvedTheme {
  if (pref === 'system') return systemDark ? 'dark' : 'light';
  return pref;
}

/**
 * Applies the resolved theme to `<html>` through the `.dark` class.
 *
 * The class switches the Tailwind `dark:` styles and the `--pmd-*` colors. React Flow
 * gets the same theme through its `forceColorMode` property in `App.tsx`.
 *
 * @param resolved - Active concrete theme (`'light'` or `'dark'`).
 */
function applyThemeToDocument(resolved: ResolvedTheme): void {
  document.documentElement.classList.toggle('dark', resolved === 'dark');
}

/**
 * Manages theme preference state and live OS `prefers-color-scheme` changes.
 *
 * @returns Current preference, resolved theme, and a function that selects the next preference.
 */
export function useTheme(): {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  cyclePreference: () => void;
} {
  const [preference, setPreference] = useState<ThemePreference>(() => readStoredTheme());
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');

  const resolvedTheme = resolveTheme(preference, systemDark);

  useEffect(() => {
    applyThemeToDocument(resolvedTheme);
  }, [resolvedTheme]);

  const cyclePreference = useCallback(() => {
    setPreference((prev) => {
      const next: ThemePreference =
        prev === 'system' ? 'light' : prev === 'light' ? 'dark' : 'system';
      writeStoredTheme(next);
      return next;
    });
  }, []);

  return { preference, resolvedTheme, cyclePreference };
}
