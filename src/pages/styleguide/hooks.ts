import { useEffect, useState } from 'react';
import { COLOUR_TOKENS } from '../../design/colours';

export function useColourValues(theme: string): Record<string, string> {
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    const next: Record<string, string> = {};
    for (const token of COLOUR_TOKENS) {
      next[token] = styles.getPropertyValue(`--${token}`).trim();
    }
    // The computed values live in the DOM, so this effect is the sync point.
    // oxlint-disable-next-line react/set-state-in-effect
    setValues(next);
  }, [theme]);

  return values;
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return reduced;
}
