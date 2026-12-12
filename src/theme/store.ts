import {
  isTheme,
  otherTheme,
  readStoredTheme,
  resolveTheme,
  storeTheme,
  type Theme,
} from './theme';

let current: Theme | null = null;
const listeners = new Set<() => void>();

function systemPrefersLight(): boolean {
  return window.matchMedia('(prefers-color-scheme: light)').matches;
}

/** The inline script in index.html has already chosen a theme before React runs. */
function readAppliedTheme(): Theme {
  const applied = document.documentElement.dataset.theme;
  if (isTheme(applied)) {
    return applied;
  }

  return resolveTheme(readStoredTheme(window.localStorage), systemPrefersLight());
}

export function getTheme(): Theme {
  current ??= readAppliedTheme();
  return current;
}

export function subscribeToTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Apply and remember a theme. One store keeps the header and the page in step. */
function applyTheme(theme: Theme): void {
  current = theme;
  document.documentElement.dataset.theme = theme;
  storeTheme(window.localStorage, theme);
  for (const listener of listeners) {
    listener();
  }
}

export function toggleTheme(): void {
  applyTheme(otherTheme(getTheme()));
}
