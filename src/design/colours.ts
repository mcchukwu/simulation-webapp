/**
 * Colour roles defined in tokens.css, in the order the style guide shows them.
 * The token test checks that every name here exists in both themes.
 */
export const COLOUR_TOKENS = [
  'bg',
  'surface',
  'glass',
  'text',
  'text-dim',
  'border',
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

export type ColourToken = (typeof COLOUR_TOKENS)[number];
