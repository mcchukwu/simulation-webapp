import type { ToneToken } from '../../design/colours';

type BadgeTone = 'accent' | 'success' | 'warning' | 'destructive' | 'info';

export const TONE_BADGE: Record<ToneToken, BadgeTone> = {
  accent: 'accent',
  success: 'success',
  warning: 'warning',
  danger: 'destructive',
  info: 'info',
};

/** Static classes so Tailwind keeps the per-tone custom property. */
export const TONE_CLASS: Record<ToneToken, string> = {
  accent: 'tone-accent',
  success: 'tone-success',
  warning: 'tone-warning',
  danger: 'tone-danger',
  info: 'tone-info',
};
