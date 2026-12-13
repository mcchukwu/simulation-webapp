import { describe, expect, it } from 'vitest';

/** Every colour lives in src/index.css; this test keeps it that way. */
const sources = import.meta.glob('../**/*.{css,ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const checked = Object.entries(sources).filter(([path]) => {
  const file = path.split('/').pop();
  return file !== 'index.css' && file !== 'colours.test.ts' && file !== 'source-colours.test.ts';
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

describe('colour sources', () => {
  it('scans the source tree', () => {
    const files = checked.map(([path]) => path.split('/').pop());
    expect(files).toEqual(
      expect.arrayContaining(['main.tsx', 'Layout.tsx', 'button.tsx', 'Styleguide.tsx']),
    );
  });

  it('keeps focus on the shared outline, not a Tailwind ring', () => {
    const controls = [
      'button.tsx',
      'input.tsx',
      'select.tsx',
      'switch.tsx',
      'slider.tsx',
      'badge.tsx',
    ];
    const offenders = checked
      .filter(([path]) => controls.some((file) => path.endsWith(`/${file}`)))
      .filter(([, source]) =>
        /focus-visible:ring|focus-visible:outline-none|focus-visible:outline-hidden/.test(source),
      );
    expect(offenders.map(([path]) => path)).toEqual([]);
  });

  it('keeps every button size on the control radius', () => {
    const button = checked.find(([path]) => path.endsWith('/button.tsx'))?.[1] ?? '';
    expect(button).not.toMatch(/rounded-(?:full|\[)/);
    expect(button).toContain('rounded-md');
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
