import { EVENT_CUTOFF, EVENT_THANKS, EVENT_WAITING, type MergeState } from './model';

export type ReactionKind = 'thanks' | 'cutoff' | 'waiting';

export interface ReactionEvent {
  type: 'bubble' | 'horn';
  carId: number;
  kind: ReactionKind;
  text?: string;
}

export interface ActiveBubble {
  id: number;
  carId: number;
  kind: ReactionKind;
  text: string;
  age: number;
  life: number;
}

export const THANKS_PHRASES = ['Thanks!', 'Cheers!', 'Appreciate it!', 'Thank you!'] as const;
export const CUTOFF_PHRASES = [
  'Hey!',
  'Cut in?',
  'Seriously?',
  'Watch it!',
  'No fair!',
  'Too close!',
] as const;
export const WAITING_PHRASES = [
  'Let me in!',
  'Please?',
  'Any day now',
  'Come on...',
  'My turn?',
] as const;

export const BUBBLE_LIFE = 2.2;
export const BUBBLE_COOLDOWN = 1.8;
export const BUBBLE_CAR_COOLDOWN = 6;
export const HORN_COOLDOWN = 1.5;
export const HORN_CAR_COOLDOWN = 5;

export interface MergeReactions {
  observe(state: MergeState, realDt: number, maxBubbles: number): ReactionEvent[];
  bubbles(): readonly ActiveBubble[];
  reset(): void;
}

const KIND_BY_EVENT: Record<number, ReactionKind | undefined> = {
  [EVENT_THANKS]: 'thanks',
  [EVENT_CUTOFF]: 'cutoff',
  [EVENT_WAITING]: 'waiting',
};

const POOL_BY_KIND: Record<ReactionKind, readonly string[]> = {
  thanks: THANKS_PHRASES,
  cutoff: CUTOFF_PHRASES,
  waiting: WAITING_PHRASES,
};

export function createMergeReactions(): MergeReactions {
  const active: ActiveBubble[] = [];
  const events: ReactionEvent[] = [];
  const bubbleCooldownCar = new Map<number, number>();
  const hornCooldownCar = new Map<number, number>();
  let bubbleCooldown = 0;
  let hornCooldown = 0;
  let nextId = 0;
  let phraseCursor = 0;

  function reset(): void {
    active.length = 0;
    events.length = 0;
    bubbleCooldownCar.clear();
    hornCooldownCar.clear();
    bubbleCooldown = 0;
    hornCooldown = 0;
    nextId = 0;
    phraseCursor = 0;
  }

  function emitBubble(carId: number, kind: ReactionKind, maxBubbles: number): void {
    if (bubbleCooldown > 0 || (bubbleCooldownCar.get(carId) ?? 0) > 0) return;
    if (active.length >= maxBubbles) return;
    const pool = POOL_BY_KIND[kind];
    const text = pool[(phraseCursor * 5 + carId * 3) % pool.length]!;
    phraseCursor += 1;
    nextId += 1;
    active.push({ id: nextId, carId, kind, text, age: 0, life: BUBBLE_LIFE });
    events.push({ type: 'bubble', carId, kind, text });
    bubbleCooldown = BUBBLE_COOLDOWN;
    bubbleCooldownCar.set(carId, BUBBLE_CAR_COOLDOWN);
  }

  function emitHorn(carId: number, kind: ReactionKind): void {
    if (hornCooldown > 0 || (hornCooldownCar.get(carId) ?? 0) > 0) return;
    events.push({ type: 'horn', carId, kind });
    hornCooldown = HORN_COOLDOWN;
    hornCooldownCar.set(carId, HORN_CAR_COOLDOWN);
  }

  return {
    observe(state, realDt, maxBubbles) {
      events.length = 0;
      if (!Number.isFinite(realDt) || realDt <= 0) return events;
      const cap = Math.max(0, Math.floor(Number.isFinite(maxBubbles) ? maxBubbles : 0));

      let keep = 0;
      for (let index = 0; index < active.length; index += 1) {
        const bubble = active[index]!;
        bubble.age += realDt;
        if (bubble.age < bubble.life) {
          active[keep] = bubble;
          keep += 1;
        }
      }
      active.length = keep;
      bubbleCooldown = Math.max(0, bubbleCooldown - realDt);
      hornCooldown = Math.max(0, hornCooldown - realDt);
      for (const [carId, time] of bubbleCooldownCar) {
        const next = time - realDt;
        if (next <= 0) bubbleCooldownCar.delete(carId);
        else bubbleCooldownCar.set(carId, next);
      }
      for (const [carId, time] of hornCooldownCar) {
        const next = time - realDt;
        if (next <= 0) hornCooldownCar.delete(carId);
        else hornCooldownCar.set(carId, next);
      }

      for (let index = 0; index < state.eventCount; index += 1) {
        const kind = KIND_BY_EVENT[state.eventKind[index]!];
        if (!kind) continue;
        const carId = state.eventCar[index]!;
        emitBubble(carId, kind, cap);
        if (kind === 'cutoff') emitHorn(carId, kind);
      }
      return events;
    },
    bubbles() {
      return active;
    },
    reset,
  };
}
