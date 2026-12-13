import { describe, expect, it } from 'vitest';
import indexCss from '../index.css?raw';
import { COLOUR_TOKENS, COLOUR_TONES } from './colours';

function readBlock(source: string, selector: string): string {
  const start = source.indexOf(`${selector} {`);
  if (start === -1) {
    throw new Error(`index.css is missing the ${selector} block`);
  }
  const open = source.indexOf('{', start);
  const close = source.indexOf('}', open);
  return source.slice(open + 1, close);
}

function coloursIn(block: string): Map<string, string> {
  const colours = new Map<string, string>();
  for (const match of block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    colours.set(match[1], match[2].toLowerCase());
  }
  return colours;
}

function channels(hex: string): [number, number, number] {
  return [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16)) as [
    number,
    number,
    number,
  ];
}

/** WCAG 2.x relative luminance. */
function luminance(hex: string): number {
  const [red, green, blue] = channels(hex).map((value) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(foreground: string, background: string): number {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

const themes = {
  dark: coloursIn(readBlock(indexCss, '.dark')),
  light: coloursIn(readBlock(indexCss, ':root')),
};

describe('colour roles', () => {
  it.each(COLOUR_TOKENS)('--%s is defined in both themes', (role) => {
    expect(themes.dark.get(role), `dark --${role}`).toMatch(/^#[0-9a-f]{6}$/);
    expect(themes.light.get(role), `light --${role}`).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('colour tones', () => {
  it('are all colour roles', () => {
    expect(COLOUR_TONES.filter((tone) => !COLOUR_TOKENS.includes(tone))).toEqual([]);
  });
});

describe('text contrast', () => {
  const pairs = [
    ['text', 'bg'],
    ['text-dim', 'surface'],
    ['accent-ink', 'accent'],
  ] as const;

  for (const theme of ['dark', 'light'] as const) {
    it.each(pairs)(`%s on %s meets 4.5:1 in the ${theme} theme`, (foreground, background) => {
      const foregroundValue = themes[theme].get(foreground);
      const backgroundValue = themes[theme].get(background);
      expect(foregroundValue).toBeDefined();
      expect(backgroundValue).toBeDefined();
      expect(contrast(foregroundValue!, backgroundValue!)).toBeGreaterThanOrEqual(4.5);
    });
  }
});

describe('non-text contrast', () => {
  const pairs = [
    ['focus', 'bg'],
    ['focus', 'surface'],
    ['focus', 'glass'],
    ['control-border', 'bg'],
    ['control-border', 'surface'],
    ['control-border', 'glass'],
  ] as const;

  for (const theme of ['dark', 'light'] as const) {
    it.each(pairs)(`%s against %s meets 3:1 in the ${theme} theme`, (foreground, background) => {
      const foregroundValue = themes[theme].get(foreground);
      const backgroundValue = themes[theme].get(background);
      expect(foregroundValue).toBeDefined();
      expect(backgroundValue).toBeDefined();
      expect(contrast(foregroundValue!, backgroundValue!)).toBeGreaterThanOrEqual(3);
    });
  }
});

describe('stage overlay contrast', () => {
  const stagePairs = [
    ['stage-text', 'stage-glass'],
    ['stage-text-dim', 'stage-glass'],
    ['stage-accent', 'stage-glass'],
  ] as const;

  it.each(stagePairs)('%s on %s meets 4.5:1', (foreground, background) => {
    const foregroundValue = themes.light.get(foreground);
    const backgroundValue = themes.light.get(background);
    expect(foregroundValue).toBeDefined();
    expect(backgroundValue).toBeDefined();
    expect(contrast(foregroundValue!, backgroundValue!)).toBeGreaterThanOrEqual(4.5);
  });

  it('defines the stage tokens once, outside the dark theme', () => {
    const stageRoles = [...themes.light.keys()].filter((role) => role.startsWith('stage-'));
    expect(stageRoles.sort()).toEqual([
      'stage-accent',
      'stage-border',
      'stage-glass',
      'stage-text',
      'stage-text-dim',
    ]);
    for (const role of stageRoles) {
      expect(themes.dark.has(role), `dark --${role}`).toBe(false);
    }
  });

  for (const theme of ['dark', 'light'] as const) {
    it(`keeps the stage hint readable over the ${theme} shadow`, () => {
      const hint = themes.light.get('stage-text-dim');
      const shadow = themes[theme].get('shadow');
      expect(hint).toBeDefined();
      expect(shadow).toBeDefined();
      expect(contrast(hint!, shadow!)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
