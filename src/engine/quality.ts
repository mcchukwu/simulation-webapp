import { pixelRatioFor } from './budget';

export type QualityTierId =
  'high' | 'medium' | 'low' | 'minimal' | 'minimal-detail' | 'minimal-detail-2' | 'no-effects';

export interface QualityTier {
  id: QualityTierId;
  label: string;
  /** Cap on the device pixel ratio used for rendering. */
  pixelRatio: number;
  /** Fraction of the scene's detail budget, such as particle count. */
  detail: number;
  /** Whether optional effects such as bloom may run. */
  effects: boolean;
}

export const QUALITY_TIERS: readonly QualityTier[] = [
  { id: 'high', label: 'High', pixelRatio: 1.75, detail: 1, effects: true },
  { id: 'medium', label: 'Medium', pixelRatio: 1.25, detail: 1, effects: true },
  { id: 'low', label: 'Low', pixelRatio: 1, detail: 1, effects: true },
  { id: 'minimal', label: 'Minimal', pixelRatio: 0.75, detail: 1, effects: true },
  {
    id: 'minimal-detail',
    label: 'Minimal, fewer particles',
    pixelRatio: 0.75,
    detail: 0.6,
    effects: true,
  },
  {
    id: 'minimal-detail-2',
    label: 'Minimal, fewest particles',
    pixelRatio: 0.75,
    detail: 0.35,
    effects: true,
  },
  {
    id: 'no-effects',
    label: 'Minimal, no effects',
    pixelRatio: 0.75,
    detail: 0.35,
    effects: false,
  },
];

/** The ratio a tier actually renders at, after the device ratio and pixel budget win. */
export function effectiveRatioFor(
  tier: QualityTier,
  cssWidth: number,
  cssHeight: number,
  deviceRatio: number,
): number {
  return pixelRatioFor(cssWidth, cssHeight, Math.min(deviceRatio, tier.pixelRatio));
}

export interface GovernorOptions {
  initialTier?: QualityTierId;
  /** Frames in an average. */
  window?: number;
  /** Step down when the average frame time is above this, in ms. */
  downFrameMs?: number;
  /** Step up when the average frame time is below this, in ms. */
  upFrameMs?: number;
  /** Minimum delay before stepping up after any change, in ms. Down steps are immediate. */
  upCooldownMs?: number;
  /** Resolves the ratio a tier actually renders at. Defaults to the tier's own cap. */
  effectiveRatio?: (tier: QualityTier) => number;
}

const DEFAULT_WINDOW = 30;
const DEFAULT_DOWN_MS = 20;
const DEFAULT_UP_MS = 17;
const DEFAULT_UP_COOLDOWN_MS = 10_000;

function tierAt(index: number): QualityTier {
  const safe = Math.min(Math.max(index, 0), QUALITY_TIERS.length - 1);
  return QUALITY_TIERS[safe] as QualityTier;
}

/**
 * Watches frame times and moves the scene between quality steps.
 *
 * It averages the last 30 frames. A slow average drops one step immediately.
 * A fast average raises one step, but never sooner than ten seconds after the
 * last change, so the scene cannot oscillate. Steps that would not change the
 * rendered ratio, detail or effects are skipped, so a capped screen does not
 * spend several windows on invisible reductions.
 */
export class QualityGovernor {
  private index = 0;
  private readonly windowSize: number;
  private readonly downFrameMs: number;
  private readonly upFrameMs: number;
  private readonly upCooldownMs: number;
  private readonly effectiveRatio: (tier: QualityTier) => number;
  private samples: number[] = [];
  private lastChangeMs: number | null = null;

  constructor(options: GovernorOptions = {}) {
    const initial = QUALITY_TIERS.findIndex((tier) => tier.id === options.initialTier);
    this.index = initial >= 0 ? initial : 0;
    this.windowSize = Math.max(1, Math.floor(options.window ?? DEFAULT_WINDOW));
    this.downFrameMs = options.downFrameMs ?? DEFAULT_DOWN_MS;
    this.upFrameMs = options.upFrameMs ?? DEFAULT_UP_MS;
    this.upCooldownMs = Math.max(0, options.upCooldownMs ?? DEFAULT_UP_COOLDOWN_MS);
    this.effectiveRatio = options.effectiveRatio ?? ((tier) => tier.pixelRatio);
  }

  get tier(): QualityTier {
    return tierAt(this.index);
  }

  /** Records one frame and returns the tier that should be used now. */
  sample(frameMs: number, nowMs: number): QualityTier {
    if (!Number.isFinite(frameMs) || frameMs <= 0 || !Number.isFinite(nowMs)) {
      return this.tier;
    }
    if (this.lastChangeMs === null) {
      this.lastChangeMs = nowMs;
    }

    this.samples.push(frameMs);
    if (this.samples.length > this.windowSize) {
      this.samples.shift();
    }
    if (this.samples.length < this.windowSize) {
      return this.tier;
    }

    let total = 0;
    for (const sample of this.samples) {
      total += sample;
    }
    const average = total / this.windowSize;

    if (average > this.downFrameMs) {
      const next = this.nextStep(1);
      if (next !== null) {
        this.index = next;
        this.startWindow(nowMs);
        return this.tier;
      }
    }

    const cooledDown = nowMs - (this.lastChangeMs ?? nowMs) >= this.upCooldownMs;
    if (average < this.upFrameMs && cooledDown) {
      const next = this.nextStep(-1);
      if (next !== null) {
        this.index = next;
        this.startWindow(nowMs);
      }
    }

    return this.tier;
  }

  private nextStep(direction: 1 | -1): number | null {
    for (
      let index = this.index + direction;
      index >= 0 && index < QUALITY_TIERS.length;
      index += direction
    ) {
      if (!this.isEquivalent(QUALITY_TIERS[index] as QualityTier)) {
        return index;
      }
    }
    return null;
  }

  private isEquivalent(tier: QualityTier): boolean {
    const current = this.tier;
    return (
      tier.detail === current.detail &&
      tier.effects === current.effects &&
      this.effectiveRatio(tier) === this.effectiveRatio(current)
    );
  }

  private startWindow(nowMs: number): void {
    this.samples = [];
    this.lastChangeMs = nowMs;
  }
}
