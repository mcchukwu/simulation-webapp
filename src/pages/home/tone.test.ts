import { describe, expect, it } from 'vitest';
import { COLOUR_TONES } from '../../design/colours';
import { TONE_BADGE, TONE_CLASS } from './tone';

describe('category tones', () => {
  it('gives every tone a badge variant', () => {
    expect(Object.keys(TONE_BADGE).sort()).toEqual([...COLOUR_TONES].sort());
    expect(new Set(Object.values(TONE_BADGE)).size).toBe(COLOUR_TONES.length);
  });

  it('gives every tone a class for its glow', () => {
    expect(Object.keys(TONE_CLASS).sort()).toEqual([...COLOUR_TONES].sort());
    expect(new Set(Object.values(TONE_CLASS)).size).toBe(COLOUR_TONES.length);
  });
});
