import { useEffect, useState } from 'react';
import {
  isTheme,
  otherTheme,
  readStoredTheme,
  resolveTheme,
  storeTheme,
  type Theme,
} from './theme';

function systemPrefersLight(): boolean {
  return window.matchMedia('(prefers-color-scheme: light)').matches;
}

/** The inline script in index.html has already chosen a theme before React runs. */
function initialTheme(): Theme {
  const applied = document.documentElement.dataset.theme;
  if (isTheme(applied)) {
    return applied;
  }

  return resolveTheme(readStoredTheme(window.localStorage), systemPrefersLight());
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function toggleTheme() {
    const next = otherTheme(theme);
    setTheme(next);
    storeTheme(window.localStorage, next);
  }

  return { theme, toggleTheme };
}
