import { describe, expect, it } from 'vitest';
import { readTrafficSnapshot } from './readout';

describe('traffic readout snapshot', () => {
  it('reads numeric speed, slow-car count and car count from the simulation snapshot', () => {
    const reading = readTrafficSnapshot(() => ({ averageSpeed: 35.4, slowCars: 3, cars: 24 }));
    expect(reading).toEqual({ speed: 35.4, slow: 3, cars: 24 });
  });

  it('falls back to zero for missing or non-numeric fields', () => {
    const reading = readTrafficSnapshot(() => ({
      averageSpeed: 'fast',
      slowCars: true,
      cars: 'many',
    }));
    expect(reading).toEqual({ speed: 0, slow: 0, cars: 0 });
  });
});
