import { describe, expect, it } from 'vitest';
import { shortcutFor } from './shortcuts';

const idle = { blocked: false, modifier: false, repeat: false };

describe('shortcutFor', () => {
  it.each([
    [' ', 'toggle-play'],
    ['r', 'reset'],
    ['R', 'reset'],
    ['i', 'info'],
    ['I', 'info'],
    ['m', 'mute'],
    ['h', 'toggle-hud'],
    ['H', 'toggle-hud'],
    ['ArrowLeft', 'previous'],
    ['ArrowRight', 'next'],
  ])('maps %s to %s', (key, action) => {
    expect(shortcutFor({ key, ...idle })).toBe(action);
  });

  it('does nothing when the focused control owns the key', () => {
    expect(shortcutFor({ key: ' ', blocked: true, modifier: false, repeat: false })).toBeNull();
  });

  it('ignores modified and repeated presses', () => {
    expect(shortcutFor({ key: 'r', blocked: false, modifier: true, repeat: false })).toBeNull();
    expect(shortcutFor({ key: 'r', blocked: false, modifier: false, repeat: true })).toBeNull();
  });

  it('ignores keys with no action', () => {
    expect(shortcutFor({ key: 'Enter', ...idle })).toBeNull();
    expect(shortcutFor({ key: 'Escape', ...idle })).toBeNull();
  });
});
