import { describe, expect, it } from 'vitest';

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
    label: 'arbitrary colour class',
    pattern:
      /(?:bg|text|border|ring|fill|stroke|from|via|to|shadow|outline|decoration|divide|accent|caret|placeholder)-\[[^\]]*(?:#[0-9a-f]{3,8}|rgba?\(|hsla?\(|oklch\(\s*[\d.])/i,
  },
];

describe('colour sources', () => {
  it('scans the source tree', () => {
    const files = checked.map(([path]) => path.split('/').pop());
    expect(files).toEqual(
      expect.arrayContaining(['main.tsx', 'Layout.tsx', 'button.tsx', 'Styleguide.tsx']),
    );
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
