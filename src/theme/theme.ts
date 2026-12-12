export type Theme = 'dark' | 'light';

/** Must match the inline theme script in index.html. */
export const THEME_STORAGE_KEY = 'sim-lab-theme';

/** The subset of Storage the theme needs, so tests can pass a fake. */
export interface ThemeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** The subset of DOMTokenList the theme needs, so tests can pass a fake. */
export interface ThemeClassList {
  toggle(token: string, force?: boolean): void;
}

/** shadcn switches themes with the dark class on the root element. */
export function applyThemeClass(root: { classList: ThemeClassList }, theme: Theme): void {
  root.classList.toggle('dark', theme === 'dark');
}

export function isTheme(value: unknown): value is Theme {
  return value === 'dark' || value === 'light';
}

/** Dark by default; light only when the system asks for it. */
export function systemTheme(prefersLight: boolean): Theme {
  return prefersLight ? 'light' : 'dark';
}

/** An explicit stored choice wins; otherwise follow the system. */
export function resolveTheme(stored: unknown, prefersLight: boolean): Theme {
  return isTheme(stored) ? stored : systemTheme(prefersLight);
}

export function otherTheme(theme: Theme): Theme {
  return theme === 'dark' ? 'light' : 'dark';
}

export function readStoredTheme(storage: ThemeStorage): Theme | null {
  try {
    const stored = storage.getItem(THEME_STORAGE_KEY);
    return isTheme(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function storeTheme(storage: ThemeStorage, theme: Theme): void {
  try {
    storage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Private browsing and blocked storage are not worth breaking the page over.
  }
}
