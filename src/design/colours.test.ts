import { describe, expect, it } from 'vitest';
import indexCss from '../index.css?raw';
import { COLOUR_TOKENS } from './colours';

/** Every colour lives in src/index.css; this test keeps it that way. */
const sources = import.meta.glob('../**/*.{css,ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const checked = Object.entries(sources).filter(([path]) => {
  const file = path.split('/').pop();
  return file !== 'index.css' && file !== 'colours.test.ts';
});

const forbidden = [
  { label: 'hex', pattern: /#[0-9a-f]{3,8}\b/i },
  { label: 'rgb()', pattern: /\brgba?\(/i },
  { label: 'hsl()', pattern: /\bhsla?\(/i },
  {
    label: 'palette class',
    pattern:
      /\b(?:bg|text|border|ring|fill|stroke|from|via|to|shadow|outline|decoration|divide|accent|caret|placeholder)-(?:white|black|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)(?:\/\d+)?\b/,
  },
  {
    label: 'named arbitrary colour',
    pattern:
      /(?:bg|text|border|ring|fill|stroke|from|via|to|shadow|outline|decoration|divide|accent|caret|placeholder)-\[(?!(?:var\(|color-mix|currentColor|transparent|inherit|none))[a-z]+\]/i,
  },
  {
    label: 'arbitrary colour class',
    pattern:
      /(?:bg|text|border|ring|fill|stroke|from|via|to|shadow|outline|decoration|divide|accent|caret|placeholder)-\[[^\]]*(?:#[0-9a-f]{3,8}|rgba?\(|hsla?\(|oklch\(\s*[\d.])/i,
  },
  {
    label: 'literal inline style',
    pattern:
      /\b(?:color|background|backgroundColor|borderColor|fill|stroke)\s*:\s*['"`](?![^'"`]*(?:var\(|color-mix|currentColor|transparent|inherit|none))[^'"`]+['"`]/i,
  },
];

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

describe('colour sources', () => {
  it('scans the source tree', () => {
    const files = checked.map(([path]) => path.split('/').pop());
    expect(files).toEqual(
      expect.arrayContaining(['main.tsx', 'Layout.tsx', 'button.tsx', 'Styleguide.tsx']),
    );
  });

  it('keeps the focus ring at full opacity', () => {
    const faded = checked.filter(([, source]) => /(?:ring|outline)-ring\/\d/.test(source));
    expect(faded.map(([path]) => path)).toEqual([]);
    expect(indexCss).not.toMatch(/outline-ring\/\d/);
  });

  it('rejects the cases the earlier test missed', () => {
    const samples = ['className="bg-[red]"', "style={{ color: 'red' }}"];
    for (const sample of samples) {
      expect(
        forbidden.some(({ pattern }) => pattern.test(sample)),
        `no rule matched ${sample}`,
      ).toBe(true);
    }
  });

  it('keeps every raw colour inside index.css', () => {
    const offenders: string[] = [];
    for (const [path, source] of checked) {
      for (const { label, pattern } of forbidden) {
        if (pattern.test(source)) {
          offenders.push(`${path} contains a raw ${label}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
