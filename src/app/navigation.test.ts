import { describe, expect, it } from 'vitest';
import { navigationSection } from './navigation';

describe('navigationSection', () => {
  it('marks the home route', () => {
    expect(navigationSection('/')).toBe('home');
  });

  it('marks the catalogue and category routes as explore', () => {
    expect(navigationSection('/explore')).toBe('explore');
    expect(navigationSection('/category/chaos')).toBe('explore');
  });

  it('leaves stage, reference and unknown routes unmarked', () => {
    expect(navigationSection('/sim/lorenz')).toBeNull();
    expect(navigationSection('/styleguide')).toBeNull();
    expect(navigationSection('/missing')).toBeNull();
  });
});
