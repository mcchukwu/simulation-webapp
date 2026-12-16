import { describe, expect, it } from 'vitest';
import { makeRng } from '../../../engine/rng';
import {
  brakeCar,
  createTraffic,
  stepTraffic,
  type TrafficParams,
  type TrafficState,
} from './model';
import { TIME_SCALE } from './params';
import {
  BUBBLE_CAR_COOLDOWN,
  BUBBLE_COOLDOWN,
  BUBBLE_LIFE,
  FORCED_PHRASES,
  HORN_COOLDOWN,
  JAM_PHRASES,
  createTrafficReactions,
  type ReactionEvent,
} from './reactions';

const REAL_DT = 1 / 120;
const DEFAULT: TrafficParams = { density: 24, followingGap: 10, reactionTime: 0.8 };

function settled(params: TrafficParams, seed = 1): TrafficState {
  const state = createTraffic(params, makeRng(seed));
  for (let step = 0; step < 240; step += 1) stepTraffic(state, REAL_DT, params);
  return state;
}

interface Sample {
  time: number;
  events: ReactionEvent[];
  active: number;
}

function run(
  state: TrafficState,
  params: TrafficParams,
  seconds: number,
  maxBubbles: number,
  tracker = createTrafficReactions(state),
): Sample[] {
  const samples: Sample[] = [];
  const frames = Math.round(seconds / REAL_DT);
  for (let frame = 0; frame < frames; frame += 1) {
    for (let step = 0; step < TIME_SCALE; step += 1) {
      stepTraffic(state, REAL_DT, params);
    }
    const events = tracker
      .step(state, params, REAL_DT, REAL_DT * TIME_SCALE, maxBubbles)
      .map((event) => ({ ...event }));
    samples.push({
      time: (frame + 1) * REAL_DT,
      events,
      active: tracker.bubbles().length,
    });
  }
  return samples;
}

function allEvents(samples: Sample[]): ReactionEvent[] {
  return samples.flatMap((sample) => sample.events);
}

describe('causal traffic reactions', () => {
  it('stays quiet while the traffic is smooth', () => {
    const state = settled(DEFAULT);
    const tracker = createTrafficReactions(state);
    const samples = run(state, DEFAULT, 3, 2, tracker);
    expect(allEvents(samples)).toEqual([]);
    expect(tracker.bubbles()).toEqual([]);
  });

  it('makes the following driver complain and honk after a brake tap', () => {
    const state = settled(DEFAULT);
    const tracker = createTrafficReactions(state);
    const follower = (0 - 1 + state.count) % state.count;
    brakeCar(state, 0);
    const samples = run(state, DEFAULT, 1.2, 2, tracker);
    const events = allEvents(samples);
    const bubble = events.find((event) => event.type === 'bubble');
    const horn = events.find((event) => event.type === 'horn');
    expect(bubble).toMatchObject({ car: follower, reason: 'forced-brake' });
    expect(horn).toMatchObject({ car: follower, reason: 'forced-brake' });
    const first = samples.find((sample) => sample.events.length > 0);
    expect(first?.time).toBeLessThan(0.6);
  });

  it('spreads jam complaints with short varied phrases and a bubble cap', () => {
    const state = settled(DEFAULT);
    const tracker = createTrafficReactions(state);
    brakeCar(state, 0);
    const samples = run(state, DEFAULT, 5, 2, tracker);
    const bubbles = allEvents(samples).filter((event) => event.type === 'bubble');
    const jam = bubbles.filter((event) => event.reason === 'jam');
    expect(jam.length).toBeGreaterThan(0);
    expect(new Set(bubbles.map((event) => event.text)).size).toBeGreaterThan(1);
    for (const bubble of bubbles) {
      expect([...FORCED_PHRASES, ...JAM_PHRASES]).toContain(bubble.text);
      expect(bubble.text!.length).toBeLessThanOrEqual(16);
    }
    expect(Math.max(...samples.map((sample) => sample.active))).toBeLessThanOrEqual(2);
    expect(samples.every((sample) => sample.active >= 0)).toBe(true);
  });

  it('shows at most one bubble when the stage asks for one', () => {
    const state = settled(DEFAULT);
    const tracker = createTrafficReactions(state);
    brakeCar(state, 0);
    const samples = run(state, DEFAULT, 5, 1, tracker);
    expect(Math.max(...samples.map((sample) => sample.active))).toBe(1);
    expect(allEvents(samples).some((event) => event.type === 'bubble')).toBe(true);
  });

  it('rate limits bubbles and horns', () => {
    const state = settled({ density: 30, followingGap: 10, reactionTime: 1 });
    const tracker = createTrafficReactions(state);
    brakeCar(state, 0);
    const samples = run(state, { density: 30, followingGap: 10, reactionTime: 1 }, 7, 2, tracker);
    const events = samples.flatMap((sample) =>
      sample.events.map((event) => ({ time: sample.time, event })),
    );
    const bubbleTimes = events
      .filter(({ event }) => event.type === 'bubble')
      .map(({ time }) => time);
    const hornTimes = events.filter(({ event }) => event.type === 'horn').map(({ time }) => time);
    expect(bubbleTimes.length).toBeGreaterThan(1);
    expect(hornTimes.length).toBeGreaterThan(0);
    for (let index = 1; index < bubbleTimes.length; index += 1) {
      expect(bubbleTimes[index]! - bubbleTimes[index - 1]!).toBeGreaterThanOrEqual(
        BUBBLE_COOLDOWN - 1e-6,
      );
    }
    for (let index = 1; index < hornTimes.length; index += 1) {
      expect(hornTimes[index]! - hornTimes[index - 1]!).toBeGreaterThanOrEqual(
        HORN_COOLDOWN - 1e-6,
      );
    }
    const lastBubbleByCar = new Map<number, number>();
    const bubbleEvents = events.filter(({ event }) => event.type === 'bubble');
    for (const { time, event } of bubbleEvents) {
      const previous = lastBubbleByCar.get(event.car);
      if (previous !== undefined) {
        expect(time - previous).toBeGreaterThanOrEqual(BUBBLE_CAR_COOLDOWN - 1e-6);
      }
      lastBubbleByCar.set(event.car, time);
    }
  });

  it('expires bubbles and clears them on reset', () => {
    const state = settled(DEFAULT);
    const tracker = createTrafficReactions(state);
    brakeCar(state, 0);
    let appeared = false;
    for (let frame = 0; frame < 120 && !appeared; frame += 1) {
      for (let step = 0; step < TIME_SCALE; step += 1) stepTraffic(state, REAL_DT, DEFAULT);
      tracker.step(state, DEFAULT, REAL_DT, REAL_DT * TIME_SCALE, 2);
      appeared = tracker.bubbles().length > 0;
    }
    expect(appeared).toBe(true);
    for (let frame = 0; frame < Math.ceil((BUBBLE_LIFE + 0.1) / REAL_DT); frame += 1) {
      tracker.step(state, DEFAULT, REAL_DT, REAL_DT * TIME_SCALE, 2);
    }
    expect(tracker.bubbles()).toEqual([]);

    brakeCar(state, 1);
    for (let frame = 0; frame < 20; frame += 1) {
      for (let step = 0; step < TIME_SCALE; step += 1) stepTraffic(state, REAL_DT, DEFAULT);
      tracker.step(state, DEFAULT, REAL_DT, REAL_DT * TIME_SCALE, 2);
    }
    tracker.reset(state);
    expect(tracker.bubbles()).toEqual([]);
    expect(tracker.step(state, DEFAULT, REAL_DT, REAL_DT * TIME_SCALE, 2)).toEqual([]);
  });

  it('repeats the same reactions for the same seeded traffic', () => {
    function scenario() {
      const state = settled(DEFAULT, 7);
      const tracker = createTrafficReactions(state);
      brakeCar(state, 0);
      return allEvents(run(state, DEFAULT, 3, 2, tracker));
    }
    expect(scenario()).toEqual(scenario());
  });
});
