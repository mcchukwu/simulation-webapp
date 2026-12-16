import { describe, expect, it } from 'vitest';
import { makeRng } from '../../../engine/rng';
import {
  BRAKE_TIME,
  CAR_LENGTH,
  LOOP_LENGTH,
  MAX_SPEED,
  averageSpeed,
  brakeCar,
  countSlowCars,
  createTraffic,
  optimalSpeed,
  type TrafficParams,
} from './model';
import { OPTIMAL_WIDTH, advance, flatRng, gapSpread } from './model.fixtures';

describe('phantom traffic jam model', () => {
  it('follows the optimal velocity curve from zero to top speed', () => {
    expect(optimalSpeed(0, 10)).toBeCloseTo(0, 9);
    expect(optimalSpeed(100, 10)).toBeGreaterThan(0.999 * MAX_SPEED);
    const expected =
      (MAX_SPEED * Math.tanh(10 / OPTIMAL_WIDTH)) / (1 + Math.tanh(10 / OPTIMAL_WIDTH));
    expect(optimalSpeed(10, 10)).toBeCloseTo(expected, 9);

    let previous = -1;
    for (let gap = 0; gap <= 40; gap += 1) {
      const speed = optimalSpeed(gap, 10);
      expect(speed).toBeGreaterThan(previous);
      previous = speed;
    }
  });

  it('settles at the equilibrium speed from rest and stays there', () => {
    const params: TrafficParams = { density: 24, followingGap: 10, reactionTime: 0.8 };
    const spacing = LOOP_LENGTH / params.density;
    const equilibrium = optimalSpeed(spacing - CAR_LENGTH, params.followingGap);
    const state = createTraffic(params, makeRng(1));
    state.speeds.fill(0);
    advance(state, params, 20);
    expect(averageSpeed(state)).toBeCloseTo(equilibrium, 2);
    expect(averageSpeed(state)).toBeLessThan(MAX_SPEED);
  });

  it('runs near top speed at low density', () => {
    const params: TrafficParams = { density: 12, followingGap: 10, reactionTime: 0.8 };
    const state = createTraffic(params, makeRng(2));
    advance(state, params, 5);
    expect(averageSpeed(state)).toBeGreaterThan(0.9 * MAX_SPEED);
  });

  it('obeys the linear stability threshold of the optimal velocity model', () => {
    const followingGap = 10;
    const density = 26;
    const gap = LOOP_LENGTH / density - CAR_LENGTH;
    const width = OPTIMAL_WIDTH;
    const peakSlope = MAX_SPEED / (width * (1 + Math.tanh(followingGap / width)));
    const slope = peakSlope / Math.cosh((gap - followingGap) / width) ** 2;
    const criticalReaction = 1 / (2 * slope);

    const stableParams: TrafficParams = {
      density,
      followingGap,
      reactionTime: criticalReaction * 0.4,
    };
    const unstableParams: TrafficParams = {
      density,
      followingGap,
      reactionTime: criticalReaction * 2.8,
    };
    const stable = createTraffic(stableParams, flatRng());
    const unstable = createTraffic(unstableParams, flatRng());
    for (const state of [stable, unstable]) {
      for (let index = 0; index < state.count; index += 1) {
        state.positions[index] += 0.25 * Math.sin((Math.PI * 2 * index) / state.count);
      }
    }
    const initialStable = gapSpread(stable);
    const initialUnstable = gapSpread(unstable);
    advance(stable, stableParams, 35);
    advance(unstable, unstableParams, 35);

    expect(gapSpread(stable)).toBeLessThan(initialStable * 0.8);
    expect(gapSpread(unstable)).toBeGreaterThan(initialUnstable * 4);
  });

  it('repeats from the same seed and releases the brake after its hold', () => {
    const params: TrafficParams = { density: 24, followingGap: 10, reactionTime: 0.8 };
    const first = createTraffic(params, makeRng(42));
    const second = createTraffic(params, makeRng(42));
    advance(first, params, 5);
    advance(second, params, 5);
    expect(Array.from(first.positions)).toEqual(Array.from(second.positions));
    expect(Array.from(first.speeds)).toEqual(Array.from(second.speeds));

    const braked = createTraffic(params, makeRng(3));
    brakeCar(braked, 0);
    expect(braked.speeds[0]).toBe(0);
    advance(braked, params, BRAKE_TIME + 2);
    expect(braked.speeds[0]).toBeGreaterThan(0);
  });

  it('counts slow cars against the fastest car on the loop', () => {
    const params: TrafficParams = { density: 24, followingGap: 10, reactionTime: 0.8 };
    const free = createTraffic(params, flatRng());
    advance(free, params, 1);
    expect(countSlowCars(free)).toBe(0);

    const jammed = createTraffic(params, makeRng(5));
    brakeCar(jammed, 0);
    advance(jammed, params, 3);
    expect(countSlowCars(jammed)).toBeGreaterThan(0);
  });
});
