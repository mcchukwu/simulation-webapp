import { describe, expect, it } from 'vitest';
import { mergePointLabel, mergePointPhrase, readMergeSnapshot } from './readout';

describe('merge readout', () => {
  it('reads typed fields from the simulation snapshot', () => {
    const reading = readMergeSnapshot(() => ({
      flow: 46.5,
      delay: 1.25,
      conflicts: 3,
      merged: 20,
      passed: 18,
      mergeAt: 65,
      takeTurns: false,
    }));
    expect(reading).toEqual({
      flow: 46.5,
      delay: 1.25,
      conflicts: 3,
      merged: 20,
      passed: 18,
      mergeAt: 65,
      takeTurns: false,
    });
  });

  it('falls back to safe values for missing or bad fields', () => {
    const reading = readMergeSnapshot(() => ({
      flow: Number.NaN,
      delay: 'soon',
      conflicts: 2,
      mergeAt: 100,
      takeTurns: 'yes',
    }));
    expect(reading).toEqual({
      flow: 0,
      delay: 0,
      conflicts: 2,
      merged: 0,
      passed: 0,
      mergeAt: 100,
      takeTurns: false,
    });
  });

  it('names the three merge zones', () => {
    expect(mergePointLabel(0)).toBe('Early');
    expect(mergePointLabel(35)).toBe('Early');
    expect(mergePointLabel(36)).toBe('Mid-way');
    expect(mergePointLabel(74)).toBe('Mid-way');
    expect(mergePointLabel(75)).toBe('At the cones');
    expect(mergePointLabel(100)).toBe('At the cones');
  });

  it('reads as a phrase on the road sign', () => {
    expect(mergePointPhrase(0)).toBe('Early merge');
    expect(mergePointPhrase(50)).toBe('Mid-way merge');
    expect(mergePointPhrase(100)).toBe('Merge at the cones');
  });
});
