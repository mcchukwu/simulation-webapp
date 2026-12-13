import { describe, expect, it } from 'vitest';
import indexCss from '../index.css?raw';
import { COLOUR_TOKENS, COLOUR_TONES } from './colours';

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
];

/** CSS named colours. Color keywords such as transparent are not raw values. */
const CSS_COLOUR_NAMES = new Set(
  `aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue
  blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk
  crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki
  darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen
  darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue
  dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite
  gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki
  lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan
  lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen
  lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen
  magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen
  mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream
  mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid
  palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum
  powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown
  seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen
  steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow
  yellowgreen`
    .trim()
    .split(/\s+/),
);

const COLOUR_FUNCTION = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i;

/**
 * Tokens and color-mix over tokens are the only allowed colour syntax. A named
 * colour or a colour function with raw arguments is a raw value, including when
 * it hides inside an arbitrary class or an inline style.
 */
function hasRawColour(value: string): boolean {
  const withoutTokens = value.replace(/var\(--[\w-]+\)/g, '');
  if (COLOUR_FUNCTION.test(withoutTokens)) {
    return true;
  }
  return (withoutTokens.match(/[a-z]+/gi) ?? []).some((word) =>
    CSS_COLOUR_NAMES.has(word.toLowerCase()),
  );
}

function rawColour(source: string): string | null {
  const values = [
    ...[...source.matchAll(/-\[([^\]]*)\]/g)].map((match) => match[1]),
    ...[...source.matchAll(/style=\{\{([\s\S]*?)\}\}/g)].flatMap((block) =>
      [...block[1].matchAll(/'([^']*)'|"([^"]*)"|`([^`]*)`/g)].map(
        (match) => match[1] ?? match[2] ?? match[3] ?? '',
      ),
    ),
  ];
  return values.find(hasRawColour) ?? null;
}

function isForbidden(source: string): boolean {
  return forbidden.some(({ pattern }) => pattern.test(source)) || rawColour(source) !== null;
}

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
    const rejected = [
      'className="bg-[red]"',
      "style={{ color: 'red' }}",
      'className="bg-[color-mix(in_oklch,red,blue)]"',
      "style={{ boxShadow: '0 0 12px red' }}",
    ];
    for (const sample of rejected) {
      expect(isForbidden(sample), `no rule matched ${sample}`).toBe(true);
    }

    const allowed = [
      'className="bg-[color-mix(in_oklch,var(--glass),var(--text)_5%)]"',
      'className="shadow-[0_0_12px_var(--accent)]"',
      "style={{ background: 'var(--text)' }}",
      "style={{ background: 'color-mix(in srgb, var(--border) 50%, transparent)' }}",
    ];
    for (const sample of allowed) {
      expect(isForbidden(sample), `rejected ${sample}`).toBe(false);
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
      const raw = rawColour(source);
      if (raw !== null) {
        offenders.push(`${path} contains the raw colour "${raw}"`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
