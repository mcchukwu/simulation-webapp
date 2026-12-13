/** Colour roles in src/index.css, in the order the style guide shows them. */
export const COLOUR_TOKENS = [
  'bg',
  'surface',
  'glass',
  'text',
  'text-dim',
  'border',
  'control-border',
  'accent',
  'accent-ink',
  'success',
  'warning',
  'danger',
  'info',
  'focus',
  'glow',
  'glow-warm',
  'shadow',
] as const;

/** Roles a category accent may use; each one reads as a tone, not a surface. */
export const COLOUR_TONES = ['accent', 'success', 'warning', 'danger', 'info'] as const;

export type ToneToken = (typeof COLOUR_TONES)[number];
