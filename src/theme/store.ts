import { applyThemeClass, otherTheme, storeTheme, type Theme } from './theme';

let current: Theme | null = null;
const listeners = new Set<() => void>();

/** The inline script in index.html has already applied the class before React runs. */
function readAppliedTheme(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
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
  applyThemeClass(document.documentElement, theme);
  storeTheme(window.localStorage, theme);
  for (const listener of listeners) {
    listener();
  }
}

export function toggleTheme(): void {
  applyTheme(otherTheme(getTheme()));
}
