import { describe, expect, it } from 'vitest';
import {
  THEME_STORAGE_KEY,
  applyThemeClass,
  isTheme,
  otherTheme,
  readStoredTheme,
  resolveTheme,
  storeTheme,
  systemTheme,
  type ThemeStorage,
} from './theme';

function fakeStorage(initial: string | null = null) {
  const state = { value: initial };
  const storage: ThemeStorage = {
    getItem(key) {
      return key === THEME_STORAGE_KEY ? state.value : null;
    },
    setItem(key, value) {
      if (key === THEME_STORAGE_KEY) {
        state.value = value;
      }
    },
  };

  return { storage, state };
}

const brokenStorage: ThemeStorage = {
  getItem() {
    throw new Error('storage is blocked');
  },
  setItem() {
    throw new Error('storage is blocked');
  },
};

describe('systemTheme', () => {
  it('uses light when the system prefers light', () => {
    expect(systemTheme(true)).toBe('light');
  });

  it('uses dark when the system does not prefer light', () => {
    expect(systemTheme(false)).toBe('dark');
  });
});

describe('resolveTheme', () => {
  it('keeps a stored light choice even when the system prefers dark', () => {
    expect(resolveTheme('light', false)).toBe('light');
  });

  it('keeps a stored dark choice even when the system prefers light', () => {
    expect(resolveTheme('dark', true)).toBe('dark');
  });

  it('follows the system when nothing is stored', () => {
    expect(resolveTheme(null, true)).toBe('light');
    expect(resolveTheme(null, false)).toBe('dark');
  });

  it('follows the system when the stored value is not a theme', () => {
    expect(resolveTheme('sepia', true)).toBe('light');
    expect(resolveTheme(42, false)).toBe('dark');
  });
});

describe('otherTheme', () => {
  it('flips dark and light', () => {
    expect(otherTheme('dark')).toBe('light');
    expect(otherTheme('light')).toBe('dark');
  });
});

describe('isTheme', () => {
  it('accepts only dark and light', () => {
    expect(isTheme('dark')).toBe(true);
    expect(isTheme('light')).toBe(true);
    expect(isTheme('system')).toBe(false);
    expect(isTheme(null)).toBe(false);
  });
});

describe('applyThemeClass', () => {
  function fakeRoot() {
    const classes = new Set<string>();
    const root = {
      classList: {
        toggle(token: string, force?: boolean) {
          if (force) {
            classes.add(token);
          } else {
            classes.delete(token);
          }
        },
      },
    };
    return { root, classes };
  }

  it('adds the dark class for the dark theme', () => {
    const { root, classes } = fakeRoot();
    applyThemeClass(root, 'dark');
    expect(classes.has('dark')).toBe(true);
  });

  it('removes the dark class for the light theme', () => {
    const { root, classes } = fakeRoot();
    classes.add('dark');
    applyThemeClass(root, 'light');
    expect(classes.has('dark')).toBe(false);
  });
});

describe('stored theme', () => {
  it('reads back a valid stored theme', () => {
    const { storage } = fakeStorage('light');
    expect(readStoredTheme(storage)).toBe('light');
  });

  it('ignores an invalid stored value', () => {
    const { storage } = fakeStorage('sepia');
    expect(readStoredTheme(storage)).toBeNull();
  });

  it('returns null when storage throws', () => {
    expect(readStoredTheme(brokenStorage)).toBeNull();
  });

  it('writes the chosen theme', () => {
    const { storage, state } = fakeStorage();
    storeTheme(storage, 'light');
    expect(state.value).toBe('light');
  });

  it('does not throw when storage is blocked', () => {
    expect(() => storeTheme(brokenStorage, 'dark')).not.toThrow();
  });
});
