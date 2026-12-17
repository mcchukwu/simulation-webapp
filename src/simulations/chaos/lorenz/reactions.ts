import type { Vec3 } from './model';

export const WING_COOLDOWN = 0.45;
export const WING_HYSTERESIS = 0.5;

export interface WingReactions {
  /** Returns true when a trajectory has crossed to the other wing and the cooldown allows a cue. */
  step(points: readonly Vec3[], dtReal: number): boolean;
  reset(points: readonly Vec3[]): void;
  readonly wings: number;
}

/** Observes wing switches without touching the flow. */
export function createWingReactions(points: readonly Vec3[]): WingReactions {
  let sides: number[] = [];
  let cooldown = 0;
  let wings = 0;

  function sign(x: number): number {
    if (x > WING_HYSTERESIS) return 1;
    if (x < -WING_HYSTERESIS) return -1;
    return 0;
  }

  function reset(next: readonly Vec3[]): void {
    sides = next.map((point) => sign(point.x));
    cooldown = 0;
    wings = 0;
  }

  reset(points);

  return {
    step(next, dtReal) {
      cooldown = Math.max(0, cooldown - Math.max(0, dtReal));
      let crossed = false;
      for (let index = 0; index < next.length; index += 1) {
        const side = sign(next[index]!.x);
        const previous = sides[index] ?? 0;
        if (side === 0) continue;
        if (previous !== 0 && side !== previous) crossed = true;
        sides[index] = side;
      }
      if (!crossed || cooldown > 0) return false;
      cooldown = WING_COOLDOWN;
      wings += 1;
      return true;
    },
    reset,
    get wings() {
      return wings;
    },
  };
}
