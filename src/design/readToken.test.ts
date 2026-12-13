import { afterEach, expect, it, vi } from 'vitest';
import { readToken } from './readToken';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('reads a trimmed custom property from the document root', () => {
  const getPropertyValue = vi.fn(() => '  accent  ');
  vi.stubGlobal('document', { documentElement: {} });
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue }));

  expect(readToken('accent')).toBe('accent');
  expect(getPropertyValue).toHaveBeenCalledWith('--accent');
});
