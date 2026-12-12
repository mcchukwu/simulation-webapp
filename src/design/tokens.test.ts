import { describe, expect, it } from 'vitest';
import tokensCss from './tokens.css?raw';

/** Colour roles that base styles and components are allowed to rely on. */
const COLOUR_ROLES = [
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
];

type Theme = 'dark' | 'light';

function readBlock(source: string, selector: string): string {
  const start = source.indexOf(`${selector} {`);
  if (start === -1) {
    throw new Error(`tokens.css is missing the ${selector} block`);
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

const themes: Record<Theme, Map<string, string>> = {
  dark: coloursIn(readBlock(tokensCss, ':root')),
  light: coloursIn(readBlock(tokensCss, "[data-theme='light']")),
};

describe('colour roles', () => {
  it.each(COLOUR_ROLES)('--%s is defined in both themes', (role) => {
    expect(themes.dark.get(role), `dark --${role}`).toMatch(/^#[0-9a-f]{6}$/);
    expect(themes.light.get(role), `light --${role}`).toMatch(/^#[0-9a-f]{6}$/);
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

describe('raw colour literals', () => {
  const sources = import.meta.glob('../**/*.{css,ts,tsx}', {
    query: '?raw',
    import: 'default',
    eager: true,
  }) as Record<string, string>;

  // The token file is where colours belong; this test names the patterns it forbids.
  const checked = Object.entries(sources).filter(([path]) => {
    const file = path.split('/').pop();
    return file !== 'tokens.css' && file !== 'tokens.test.ts';
  });

  const forbidden = [
    { label: 'hex', pattern: /#[0-9a-f]{3,8}\b/i },
    { label: 'rgb()', pattern: /\brgba?\(/i },
    { label: 'hsl()', pattern: /\bhsla?\(/i },
  ];

  it('scans the source tree', () => {
    const files = checked.map(([path]) => path.split('/').pop());
    expect(files).toEqual(expect.arrayContaining(['App.css', 'App.tsx', 'base.css', 'main.tsx']));
  });

  it('keeps every raw colour inside tokens.css', () => {
    const offenders: string[] = [];
    for (const [path, source] of checked) {
      for (const { label, pattern } of forbidden) {
        if (pattern.test(source)) {
          offenders.push(`${path} contains a raw ${label} colour`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
