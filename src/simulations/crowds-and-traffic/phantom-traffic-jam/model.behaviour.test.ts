import { describe, expect, it } from 'vitest';
import { makeRng } from '../../../engine/rng';
import {
  LOOP_LENGTH,
  MAX_SPEED,
  MIN_GAP,
  brakeCar,
  createTraffic,
  stepTraffic,
  type TrafficParams,
} from './model';
import { DT, advance, centroidOfSlow, circularPosition, minGap } from './model.fixtures';

describe('traffic flow behaviour', () => {
  it('turns one brake tap into a slow cluster that travels backwards', () => {
    const params: TrafficParams = { density: 26, followingGap: 10, reactionTime: 0.8 };
    const state = createTraffic(params, makeRng(5));
    advance(state, params, 2);
    brakeCar(state, 0);

    let slowSamples = 0;
    let previousAngle: number | null = null;
    let unwrapped = 0;
    let slowPeak = 0;
    let carTravel = 0;
    let previousCar = circularPosition(state, 0);
    const steps = Math.round(20 / DT);
    for (let step = 0; step < steps; step += 1) {
      stepTraffic(state, DT, params);
      const currentCar = circularPosition(state, 0);
      let delta = currentCar - previousCar;
      if (delta < -LOOP_LENGTH / 2) delta += LOOP_LENGTH;
      if (delta > LOOP_LENGTH / 2) delta -= LOOP_LENGTH;
      carTravel += delta;
      previousCar = currentCar;

      if (step >= 2 / DT) {
        const slow = centroidOfSlow(state, 0.3 * MAX_SPEED);
        slowPeak = Math.max(slowPeak, slow.count);
        if (slow.count > 0) {
          slowSamples += 1;
          if (previousAngle !== null) {
            let turn = slow.angle - previousAngle;
            while (turn > Math.PI) turn -= Math.PI * 2;
            while (turn < -Math.PI) turn += Math.PI * 2;
            unwrapped += turn;
          }
          previousAngle = slow.angle;
        } else {
          previousAngle = null;
        }
      }
    }

    const waveTravel = (unwrapped / (Math.PI * 2)) * LOOP_LENGTH;
    expect(slowPeak).toBeGreaterThanOrEqual(3);
    expect(slowSamples).toBeGreaterThan(steps * 0.5);
    expect(waveTravel).toBeLessThan(-20);
    expect(carTravel).toBeGreaterThan(50);
    expect(minGap(state)).toBeGreaterThan(0);
  });

  it('keeps gaps open and speeds finite at every extreme', () => {
    const densities = [12, 26, 30];
    const gaps = [6, 10, 18];
    const reactions = [0.2, 0.8, 1.4];
    for (const density of densities) {
      for (const followingGap of gaps) {
        for (const reactionTime of reactions) {
          const params: TrafficParams = { density, followingGap, reactionTime };
          const state = createTraffic(params, makeRng(7));
          brakeCar(state, 0);
          advance(state, params, 20);
          expect(minGap(state)).toBeGreaterThanOrEqual(MIN_GAP - 1e-3);
          for (let index = 0; index < state.count; index += 1) {
            expect(Number.isFinite(state.positions[index]!)).toBe(true);
            expect(Number.isFinite(state.speeds[index]!)).toBe(true);
            expect(state.speeds[index]!).toBeGreaterThanOrEqual(0);
            expect(state.speeds[index]!).toBeLessThanOrEqual(MAX_SPEED + 1e-6);
          }
        }
      }
    }
  });
});
