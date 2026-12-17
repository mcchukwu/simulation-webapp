import { describe, expect, it } from 'vitest';
import { readOrbitSnapshot } from './readout';

describe('orbit sandbox readout', () => {
  it('reads altitude, speed, period and status', () => {
    const reading = readOrbitSnapshot(() => ({
      altitude: 2230,
      speed: 6.8,
      period: 132,
      status: 'orbit',
    }));
    expect(reading).toEqual({ altitude: 2230, speed: 6.8, period: 132, status: 'orbit' });
  });

  it('falls back to safe values for bad fields', () => {
    const reading = readOrbitSnapshot(() => ({
      altitude: 'high',
      speed: Number.NaN,
      period: -4,
      status: 'lost',
    }));
    expect(reading).toEqual({ altitude: 0, speed: 0, period: 0, status: 'orbit' });
  });

  it('clamps negative numbers and keeps known statuses', () => {
    const reading = readOrbitSnapshot(() => ({
      altitude: -100,
      speed: -2,
      period: 0,
      status: 'escape',
    }));
    expect(reading).toEqual({ altitude: 0, speed: 0, period: 0, status: 'escape' });
    expect(readOrbitSnapshot(() => ({ status: 'impact' })).status).toBe('impact');
  });
});
