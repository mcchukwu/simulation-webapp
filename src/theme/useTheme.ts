import { useSyncExternalStore } from 'react';
import { getTheme, subscribeToTheme, toggleTheme } from './store';

/** The theme is shared, so the header and any page control cannot disagree. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribeToTheme, getTheme);
  return { theme, toggleTheme };
}
