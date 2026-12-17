import { describe, expect, it } from 'vitest';
import {
  EVENT_CUTOFF,
  EVENT_THANKS,
  EVENT_WAITING,
  createMergeState,
  type MergeParams,
} from './model';
import {
  BUBBLE_CAR_COOLDOWN,
  BUBBLE_COOLDOWN,
  BUBBLE_LIFE,
  CUTOFF_PHRASES,
  HORN_COOLDOWN,
  THANKS_PHRASES,
  WAITING_PHRASES,
  createMergeReactions,
  type ReactionEvent,
} from './reactions';

const PARAMS: MergeParams = { flow: 48, mergeAt: 100, takeTurns: true };
const DT = 1 / 60;

function emit(state: ReturnType<typeof createMergeState>, kind: number, car: number): void {
  state.eventCount = 1;
  state.eventKind[0] = kind;
  state.eventCar[0] = car;
  state.eventOther[0] = 0;
}

function clear(state: ReturnType<typeof createMergeState>): void {
  state.eventCount = 0;
}

describe('zipper merge reactions', () => {
  it('thanks the driver who let a merging car in', () => {
    const state = createMergeState(PARAMS);
    const reactions = createMergeReactions();
    emit(state, EVENT_THANKS, 7);
    const events = reactions.observe(state, DT, 2);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: 'bubble', carId: 7, kind: 'thanks' });
    expect(THANKS_PHRASES).toContain(events[0]!.text);
    expect(reactions.bubbles()).toHaveLength(1);
  });

  it('complains and honks when cut off in a scramble', () => {
    const state = createMergeState({ ...PARAMS, takeTurns: false });
    const reactions = createMergeReactions();
    emit(state, EVENT_CUTOFF, 12);
    const events = reactions.observe(state, DT, 2);
    const bubble = events.find((event) => event.type === 'bubble');
    const horn = events.find((event) => event.type === 'horn');
    expect(bubble).toMatchObject({ carId: 12, kind: 'cutoff' });
    expect(CUTOFF_PHRASES).toContain(bubble!.text);
    expect(horn).toMatchObject({ carId: 12, kind: 'cutoff' });
  });

  it('asks to be let in from a waiting car', () => {
    const state = createMergeState(PARAMS);
    const reactions = createMergeReactions();
    emit(state, EVENT_WAITING, 3);
    const events = reactions.observe(state, DT, 2);
    expect(events[0]).toMatchObject({ type: 'bubble', carId: 3, kind: 'waiting' });
    expect(WAITING_PHRASES).toContain(events[0]!.text);
  });

  it('keeps phrases short and varied', () => {
    const all = [...THANKS_PHRASES, ...CUTOFF_PHRASES, ...WAITING_PHRASES];
    for (const phrase of all) {
      expect(phrase.length).toBeLessThanOrEqual(16);
    }
    expect(new Set(THANKS_PHRASES).size).toBeGreaterThan(1);
    expect(new Set(CUTOFF_PHRASES).size).toBeGreaterThan(1);
    expect(new Set(WAITING_PHRASES).size).toBeGreaterThan(1);
  });

  it('caps concurrent bubbles and rate limits bubbles and horns', () => {
    const state = createMergeState(PARAMS);
    const reactions = createMergeReactions();
    const log: { time: number; event: ReactionEvent }[] = [];
    let mostActive = 0;
    for (let frame = 0; frame < 60 * 8; frame += 1) {
      clear(state);
      state.eventCount = 3;
      state.eventKind[0] = EVENT_CUTOFF;
      state.eventCar[0] = frame % 5;
      state.eventKind[1] = EVENT_THANKS;
      state.eventCar[1] = (frame + 2) % 5;
      state.eventKind[2] = EVENT_WAITING;
      state.eventCar[2] = (frame + 4) % 5;
      const events = reactions.observe(state, DT, 2);
      for (const event of events) log.push({ time: frame * DT, event });
      mostActive = Math.max(mostActive, reactions.bubbles().length);
    }
    expect(mostActive).toBe(2);
    const bubbles = log.filter((item) => item.event.type === 'bubble');
    const horns = log.filter((item) => item.event.type === 'horn');
    expect(bubbles.length).toBeGreaterThan(1);
    expect(horns.length).toBeGreaterThan(0);
    for (let index = 1; index < bubbles.length; index += 1) {
      expect(bubbles[index]!.time - bubbles[index - 1]!.time).toBeGreaterThanOrEqual(
        BUBBLE_COOLDOWN - 1e-6,
      );
    }
    for (let index = 1; index < horns.length; index += 1) {
      expect(horns[index]!.time - horns[index - 1]!.time).toBeGreaterThanOrEqual(
        HORN_COOLDOWN - 1e-6,
      );
    }
    const lastBubbleByCar = new Map<number, number>();
    for (const item of bubbles) {
      const previous = lastBubbleByCar.get(item.event.carId);
      if (previous !== undefined) {
        expect(item.time - previous).toBeGreaterThanOrEqual(BUBBLE_CAR_COOLDOWN - 1e-6);
      }
      lastBubbleByCar.set(item.event.carId, item.time);
    }
  });

  it('honours the phone bubble cap of one', () => {
    const state = createMergeState(PARAMS);
    const reactions = createMergeReactions();
    let mostActive = 0;
    for (let frame = 0; frame < 300; frame += 1) {
      clear(state);
      state.eventCount = 2;
      state.eventKind[0] = EVENT_WAITING;
      state.eventCar[0] = frame % 3;
      state.eventKind[1] = EVENT_THANKS;
      state.eventCar[1] = (frame + 1) % 3;
      reactions.observe(state, DT, 1);
      mostActive = Math.max(mostActive, reactions.bubbles().length);
    }
    expect(mostActive).toBe(1);
  });

  it('expires bubbles after their life and clears on reset', () => {
    const state = createMergeState(PARAMS);
    const reactions = createMergeReactions();
    emit(state, EVENT_THANKS, 1);
    reactions.observe(state, DT, 2);
    clear(state);
    const frames = Math.ceil((BUBBLE_LIFE + 0.1) / DT);
    for (let frame = 0; frame < frames; frame += 1) reactions.observe(state, DT, 2);
    expect(reactions.bubbles()).toEqual([]);

    emit(state, EVENT_CUTOFF, 2);
    reactions.observe(state, DT, 2);
    expect(reactions.bubbles().length).toBeGreaterThan(0);
    reactions.reset();
    clear(state);
    expect(reactions.bubbles()).toEqual([]);
    expect(reactions.observe(state, DT, 2)).toEqual([]);
  });

  it('repeats the same reactions for the same events', () => {
    function scenario(): ReactionEvent[] {
      const state = createMergeState(PARAMS);
      const reactions = createMergeReactions();
      const out: ReactionEvent[] = [];
      for (let frame = 0; frame < 300; frame += 1) {
        clear(state);
        emit(state, EVENT_THANKS, frame % 4);
        out.push(...reactions.observe(state, DT, 2));
      }
      return out;
    }
    expect(scenario()).toEqual(scenario());
  });
});
