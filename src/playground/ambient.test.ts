import { describe, expect, it } from 'vitest';
import { ambientAction } from './ambient';

describe('ambientAction', () => {
  it('starts when the stage is ready, playing and the simulation has a voiced profile', () => {
    expect(ambientAction('space', true, true)).toBe('start');
    expect(ambientAction('swarm', true, true)).toBe('start');
  });

  it('stops when the simulation is paused', () => {
    expect(ambientAction('space', true, false)).toBe('stop');
  });

  it('stops before the stage is ready', () => {
    expect(ambientAction('space', false, true)).toBe('stop');
    expect(ambientAction('space', false, false)).toBe('stop');
  });

  it('stops for none, null and undefined profiles', () => {
    expect(ambientAction('none', true, true)).toBe('stop');
    expect(ambientAction(null, true, true)).toBe('stop');
    expect(ambientAction(undefined, true, true)).toBe('stop');
  });

  it('starts again after a pause', () => {
    expect(ambientAction('water', true, false)).toBe('stop');
    expect(ambientAction('water', true, true)).toBe('start');
  });
});
