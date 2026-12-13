import { useEffect, useState } from 'react';
import { COLOUR_TOKENS } from '../../design/colours';
import { readToken } from '../../design/readToken';

export { usePrefersReducedMotion } from '../../ui/usePrefersReducedMotion';

export function useColourValues(theme: string): Record<string, string> {
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const token of COLOUR_TOKENS) {
      next[token] = readToken(token);
    }
    // The computed values live in the DOM, so this effect is the sync point.
    // oxlint-disable-next-line react/set-state-in-effect
    setValues(next);
  }, [theme]);

  return values;
}
