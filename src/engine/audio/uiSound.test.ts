import { describe, expect, it } from 'vitest';
import { soundForClick } from './uiSound';

const BASE = 'https://twirlab.example/sim/lorenz';

describe('soundForClick', () => {
  it('uses tap for buttons and roles that act like buttons', () => {
    expect(soundForClick({ tagName: 'BUTTON', baseUrl: BASE })).toBe('tap');
    expect(soundForClick({ tagName: 'DIV', role: 'button', baseUrl: BASE })).toBe('tap');
    expect(soundForClick({ tagName: 'DIV', role: 'menuitem', baseUrl: BASE })).toBe('tap');
  });

  it('uses toggle for switches and controls marked as toggles', () => {
    expect(soundForClick({ tagName: 'BUTTON', role: 'switch', baseUrl: BASE })).toBe('toggle');
    expect(soundForClick({ tagName: 'BUTTON', dataSfx: 'toggle', baseUrl: BASE })).toBe('toggle');
  });

  it('uses reset when a control asks for it', () => {
    expect(soundForClick({ tagName: 'BUTTON', dataSfx: 'reset', baseUrl: BASE })).toBe('reset');
  });

  it('uses nav for internal links', () => {
    expect(soundForClick({ tagName: 'A', href: '/explore', baseUrl: BASE })).toBe('nav');
    expect(soundForClick({ tagName: 'A', href: '#main', baseUrl: BASE })).toBe('nav');
    expect(soundForClick({ tagName: 'A', href: BASE, baseUrl: BASE })).toBe('nav');
  });

  it('stays silent for links that leave the site', () => {
    expect(
      soundForClick({ tagName: 'A', href: 'https://github.com/mcchukwu/twirlab', baseUrl: BASE }),
    ).toBeNull();
    expect(
      soundForClick({
        tagName: 'A',
        href: 'https://github.com/mcchukwu/twirlab/blob/main/CONTRIBUTING.md',
        target: '_blank',
        baseUrl: BASE,
      }),
    ).toBeNull();
    expect(
      soundForClick({ tagName: 'A', href: 'mailto:hello@twirlab.example', baseUrl: BASE }),
    ).toBeNull();
  });

  it('stays silent for controls with no sound or no mapped element', () => {
    expect(soundForClick({ tagName: 'BUTTON', dataSfx: 'none', baseUrl: BASE })).toBeNull();
    expect(soundForClick({ tagName: 'DIV', baseUrl: BASE })).toBeNull();
    expect(soundForClick({ tagName: 'INPUT', baseUrl: BASE })).toBeNull();
  });
});
