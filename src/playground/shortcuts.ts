export type ShortcutAction =
  'toggle-play' | 'reset' | 'info' | 'mute' | 'toggle-hud' | 'previous' | 'next';

export interface ShortcutContext {
  key: string;
  /** True when the focused element already owns this key, such as an input or a button. */
  blocked: boolean;
  /** True when a platform modifier is held. */
  modifier: boolean;
  /** True for an auto-repeat keydown. */
  repeat: boolean;
}

const ACTIONS: Record<string, ShortcutAction> = {
  ' ': 'toggle-play',
  r: 'reset',
  R: 'reset',
  i: 'info',
  I: 'info',
  m: 'mute',
  M: 'mute',
  h: 'toggle-hud',
  H: 'toggle-hud',
  ArrowLeft: 'previous',
  ArrowRight: 'next',
};

/** Maps a keydown to the stage action it asks for. */
export function shortcutFor(context: ShortcutContext): ShortcutAction | null {
  if (context.blocked || context.modifier || context.repeat) {
    return null;
  }
  return ACTIONS[context.key] ?? null;
}
