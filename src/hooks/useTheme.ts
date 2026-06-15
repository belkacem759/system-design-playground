import { useCallback, useEffect, useState } from 'react';

export type Theme = 'dark' | 'light';

const STORAGE_KEY = 'theme';

function initialTheme(): Theme {
  if (typeof document === 'undefined') return 'dark';
  // The inline script in index.html already applied the saved class pre-paint.
  return document.documentElement.classList.contains('light')
    ? 'light'
    : 'dark';
}

/** Light/dark theme state, persisted to localStorage and applied to <html>. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('light', theme === 'light');
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* storage may be unavailable (private mode) — non-fatal */
    }
  }, [theme]);

  const toggle = useCallback(
    () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    [],
  );

  return { theme, toggle };
}
