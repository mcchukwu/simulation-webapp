import type { QualityTier } from '../../../engine/quality';

/**
 * The simulation grid per tier. Odd sizes put a cell at the tank centre, and
 * every step down is a smaller grid, so a low tier saves CPU as well as pixels.
 */
const GRID_BY_TIER: Record<QualityTier['id'], number> = {
  high: 161,
  medium: 145,
  low: 129,
  minimal: 113,
  'minimal-detail': 97,
  'minimal-detail-2': 81,
  'no-effects': 73,
};

export function gridSizeFor(tier: QualityTier): number {
  return GRID_BY_TIER[tier.id];
}
