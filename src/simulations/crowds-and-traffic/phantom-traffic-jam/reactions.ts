import { MAX_CARS, MAX_SPEED, type TrafficParams, type TrafficState } from './model';

export type ReactionReason = 'forced-brake' | 'jam';

export interface ReactionEvent {
  type: 'bubble' | 'horn';
  car: number;
  reason: ReactionReason;
  text?: string;
}

export interface ActiveBubble {
  id: number;
  car: number;
  reason: ReactionReason;
  text: string;
  age: number;
  life: number;
}

export const FORCED_PHRASES = [
  'Whoa!',
  'Easy there!',
  'Braking hard!',
  'Too close!',
  'Watch it!',
  'Not today!',
] as const;

export const JAM_PHRASES = [
  'Stuck again.',
  'Not again...',
  'Ugh, traffic.',
  'Why now?',
  'Slow going.',
  'Here we go.',
] as const;

export const FORCED_DECEL = 3.5;
export const FORCED_RELEASE = 2;
export const HORN_DECEL = 4.5;
export const HORN_RELEASE = 2.5;
export const JAM_SPEED = MAX_SPEED * 0.3;
export const JAM_DWELL = 0.35;
export const BUBBLE_LIFE = 2.2;
export const BUBBLE_COOLDOWN = 1.6;
export const BUBBLE_CAR_COOLDOWN = 7;
export const HORN_COOLDOWN = 1.2;
export const HORN_CAR_COOLDOWN = 5;

export interface TrafficReactions {
  step(
    state: TrafficState,
    params: TrafficParams,
    realDt: number,
    modelDt: number,
    maxBubbles: number,
  ): ReactionEvent[];
  bubbles(): readonly ActiveBubble[];
  reset(state: TrafficState): void;
}

export function createTrafficReactions(state: TrafficState): TrafficReactions {
  const previousSpeeds = new Float64Array(MAX_CARS);
  const forcedActive = new Uint8Array(MAX_CARS);
  const hornActive = new Uint8Array(MAX_CARS);
  const slowTime = new Float64Array(MAX_CARS);
  const bubbleCooldownCar = new Float64Array(MAX_CARS);
  const hornCooldownCar = new Float64Array(MAX_CARS);
  const active: ActiveBubble[] = [];
  const events: ReactionEvent[] = [];
  let bubbleCooldown = 0;
  let hornCooldown = 0;
  let nextId = 0;
  let phraseCursor = 0;

  function reset(next: TrafficState): void {
    previousSpeeds.fill(0);
    for (let index = 0; index < next.count; index += 1) {
      previousSpeeds[index] = next.speeds[index]!;
    }
    forcedActive.fill(0);
    hornActive.fill(0);
    slowTime.fill(0);
    bubbleCooldownCar.fill(0);
    hornCooldownCar.fill(0);
    active.length = 0;
    events.length = 0;
    bubbleCooldown = 0;
    hornCooldown = 0;
    nextId = 0;
    phraseCursor = 0;
  }

  reset(state);

  function emitBubble(car: number, reason: ReactionReason, maxBubbles: number): boolean {
    if (bubbleCooldown > 0 || bubbleCooldownCar[car]! > 0 || active.length >= maxBubbles) {
      return false;
    }
    const pool = reason === 'forced-brake' ? FORCED_PHRASES : JAM_PHRASES;
    const text = pool[(phraseCursor * 5 + car * 3) % pool.length]!;
    phraseCursor += 1;
    nextId += 1;
    active.push({ id: nextId, car, reason, text, age: 0, life: BUBBLE_LIFE });
    events.push({ type: 'bubble', car, reason, text });
    bubbleCooldown = BUBBLE_COOLDOWN;
    bubbleCooldownCar[car] = BUBBLE_CAR_COOLDOWN;
    return true;
  }

  function emitHorn(car: number): boolean {
    if (hornCooldown > 0 || hornCooldownCar[car]! > 0) return false;
    events.push({ type: 'horn', car, reason: 'forced-brake' });
    hornCooldown = HORN_COOLDOWN;
    hornCooldownCar[car] = HORN_CAR_COOLDOWN;
    return true;
  }

  function ageBubbles(dt: number): void {
    let keep = 0;
    for (let index = 0; index < active.length; index += 1) {
      const bubble = active[index]!;
      bubble.age += dt;
      if (bubble.age < bubble.life) {
        active[keep] = bubble;
        keep += 1;
      }
    }
    active.length = keep;
  }

  return {
    step(state, params, realDt, modelDt, maxBubbles) {
      events.length = 0;
      if (!Number.isFinite(realDt) || realDt <= 0) return events;
      const dt = realDt;
      const count = Math.min(state.count, MAX_CARS);
      const cap = Math.max(0, Math.floor(Number.isFinite(maxBubbles) ? maxBubbles : 0));

      ageBubbles(dt);
      bubbleCooldown = Math.max(0, bubbleCooldown - dt);
      hornCooldown = Math.max(0, hornCooldown - dt);

      const safeModelDt = Number.isFinite(modelDt) && modelDt > 0 ? modelDt : dt;
      const gapLimit = Math.max(0, params.followingGap) * 1.05;

      for (let index = 0; index < count; index += 1) {
        bubbleCooldownCar[index] = Math.max(0, bubbleCooldownCar[index]! - dt);
        hornCooldownCar[index] = Math.max(0, hornCooldownCar[index]! - dt);

        const speed = state.speeds[index]!;
        const previous = previousSpeeds[index]!;
        const decel = (previous - speed) / safeModelDt;
        previousSpeeds[index] = speed;
        const braking = state.brakes[index]! > 0;

        if (!braking && decel >= FORCED_DECEL && forcedActive[index] === 0) {
          forcedActive[index] = 1;
          emitBubble(index, 'forced-brake', cap);
        }
        if (braking || decel <= FORCED_RELEASE) forcedActive[index] = 0;

        if (!braking && decel >= HORN_DECEL && hornActive[index] === 0) {
          hornActive[index] = 1;
          emitHorn(index);
        }
        if (braking || decel <= HORN_RELEASE) hornActive[index] = 0;

        if (!braking && speed < JAM_SPEED && state.gaps[index]! <= gapLimit) {
          slowTime[index] = slowTime[index]! + dt;
          if (slowTime[index]! >= JAM_DWELL && emitBubble(index, 'jam', cap)) {
            slowTime[index] = 0;
          }
        } else {
          slowTime[index] = 0;
        }
      }

      return events;
    },

    bubbles() {
      return active;
    },

    reset,
  };
}
