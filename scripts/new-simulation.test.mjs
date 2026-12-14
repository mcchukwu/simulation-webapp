import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';
import { afterEach, describe, expect, it } from 'vitest';
import { simulationProblems } from '../src/content/validate.ts';
import {
  filesFor,
  metadataFor,
  parseArgs,
  scaffold,
  slugProblem,
  titleProblem,
} from './new-simulation.mjs';

const repository = fileURLToPath(new URL('..', import.meta.url));
const category = {
  slug: 'chaos',
  title: 'Chaos',
  tagline: 'Tiny causes, enormous effects.',
  description: 'Systems that look steady until you look closely.',
  accent: 'warning',
  ambient: 'space',
};

const roots = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

async function makeRoot() {
  const root = await mkdtemp(path.join(tmpdir(), 'sim-scaffold-'));
  roots.push(root);
  await mkdir(path.join(root, 'src', 'categories'), { recursive: true });
  await writeFile(
    path.join(root, 'src', 'categories', 'chaos.ts'),
    'export const category = {};\n',
  );
  return root;
}

describe('arguments', () => {
  it('accepts two slugs and a title', () => {
    expect(parseArgs(['chaos', 'double-pendulum', 'Double pendulum'])).toEqual({
      category: 'chaos',
      slug: 'double-pendulum',
      title: 'Double pendulum',
    });
  });

  it('rejects a missing argument', () => {
    expect(() => parseArgs(['chaos', 'double-pendulum'])).toThrow(/title/i);
  });

  it('rejects extra arguments', () => {
    expect(() => parseArgs(['chaos', 'a', 'Title', 'extra'])).toThrow(/arguments/i);
  });
});

describe('slugProblem', () => {
  it('accepts lowercase kebab-case', () => {
    expect(slugProblem('double-pendulum')).toBeUndefined();
  });

  it.each(['Double-Pendulum', 'double_pendulum', 'double pendulum', '-pendulum', 'pendulum-', ''])(
    'rejects %j',
    (slug) => {
      expect(slugProblem(slug)).toMatch(/kebab-case/i);
    },
  );
});

describe('titleProblem', () => {
  it('accepts ordinary titles', () => {
    expect(titleProblem('Double pendulum')).toBeUndefined();
  });

  it('rejects blank titles', () => {
    expect(titleProblem('   ')).toMatch(/title/i);
  });
});

describe('filesFor', () => {
  it('renders the four files a simulation folder needs', () => {
    expect(
      Object.keys(filesFor({ category: 'chaos', slug: 'double-pendulum', title: 'Pendulum' })),
    ).toEqual(['meta.ts', 'model.ts', 'index.ts', 'index.test.ts']);
  });

  it('declares the metadata the registry and validator expect', () => {
    const meta = filesFor({
      category: 'chaos',
      slug: 'double-pendulum',
      title: 'Double pendulum',
    })['meta.ts'];

    expect(meta).toContain("import type { SimulationDefinition } from '../../../engine/contract';");
    expect(meta).toContain('export const definition = {');
    expect(meta).toContain("satisfies Omit<SimulationDefinition, 'create'>;");
    expect(meta).toContain("slug: 'double-pendulum',");
    expect(meta).toContain("category: 'chaos',");
  });

  it('default-exports a definition that spreads the metadata and adds create', () => {
    const index = filesFor({ category: 'chaos', slug: 'double-pendulum', title: 'Pendulum' })[
      'index.ts'
    ];

    expect(index).toContain("import { definition } from './meta';");
    expect(index).toContain(
      'export default { ...definition, create } satisfies SimulationDefinition;',
    );
  });

  it('keeps the raw-colour rule: the placeholder uses the shared token reader', () => {
    const index = filesFor({ category: 'chaos', slug: 'double-pendulum', title: 'Pendulum' })[
      'index.ts'
    ];

    expect(index).toContain("import { readToken } from '../../../design/readToken';");
    expect(index).toContain("readToken('accent')");
    expect(index).not.toContain('getPropertyValue');
    expect(index).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });

  it('wires orbit drag, the theme clear colour and theme updates the way the guide promises', () => {
    const files = filesFor({ category: 'chaos', slug: 'double-pendulum', title: 'Pendulum' });

    expect(files['meta.ts']).toContain('Drag to orbit.');
    expect(files['meta.ts']).toContain('Click, then scroll to zoom.');
    expect(files['index.ts']).toContain(
      "import { OrbitControls } from 'three/addons/controls/OrbitControls.js';",
    );
    expect(files['index.ts']).toContain(
      "ctx.renderer.setClearColor(new Color(readToken('bg')), 1);",
    );
    expect(files['index.ts']).toContain('controls.update();');
    expect(files['index.ts']).toContain('controls.dispose();');
    expect(files['index.ts']).toContain('setTheme() {');
    expect(files['index.ts']).toContain("material.color.set(readToken('accent'));");
  });

  it('steps the model in place so update allocates nothing', () => {
    const files = filesFor({ category: 'chaos', slug: 'double-pendulum', title: 'Pendulum' });

    expect(files['model.ts']).toContain(
      'export function step(state: ModelState, dt: number, frequency: number): void',
    );
    expect(files['model.ts']).not.toContain('return { x, v };');
    expect(files['index.ts']).toContain('step(state, dt, speed);');
  });

  it('formats every file the way the repository formats source', async () => {
    const options = await prettier.resolveConfig(path.join(repository, 'src', 'main.tsx'));
    const files = filesFor({
      category: 'chaos',
      slug: 'double-pendulum',
      title: "Newton's cradle",
    });

    for (const [name, source] of Object.entries(files)) {
      const formatted = await prettier.format(source, { ...options, filepath: name });
      expect(formatted, name).toBe(source);
    }
  });
});

describe('metadataFor', () => {
  it('produces metadata the real validator accepts', () => {
    const definition = metadataFor({
      category: 'chaos',
      slug: 'double-pendulum',
      title: 'Double pendulum',
    });

    expect(
      simulationProblems([{ category: 'chaos', slug: 'double-pendulum', definition }], [category]),
    ).toEqual([]);
  });

  it('keeps the title exactly as given', () => {
    const definition = metadataFor({
      category: 'chaos',
      slug: 'double-pendulum',
      title: "Newton's cradle",
    });

    expect(definition.meta.title).toBe("Newton's cradle");
  });
});

describe('scaffold', () => {
  it('writes the folder and reports the paths it created', async () => {
    const root = await makeRoot();

    const written = await scaffold({
      root,
      category: 'chaos',
      slug: 'double-pendulum',
      title: 'Double pendulum',
    });

    expect(written).toEqual([
      'src/simulations/chaos/double-pendulum/meta.ts',
      'src/simulations/chaos/double-pendulum/model.ts',
      'src/simulations/chaos/double-pendulum/index.ts',
      'src/simulations/chaos/double-pendulum/index.test.ts',
    ]);
    expect(await readFile(path.join(root, written[0]), 'utf8')).toContain('double-pendulum');
  });

  it('refuses to overwrite an existing simulation', async () => {
    const root = await makeRoot();
    await mkdir(path.join(root, 'src', 'simulations', 'chaos', 'double-pendulum'), {
      recursive: true,
    });

    await expect(
      scaffold({ root, category: 'chaos', slug: 'double-pendulum', title: 'Double pendulum' }),
    ).rejects.toThrow(/already exists/i);
  });

  it('refuses a category that has no file in src/categories', async () => {
    const root = await makeRoot();

    await expect(
      scaffold({ root, category: 'chaos-lite', slug: 'double-pendulum', title: 'Double pendulum' }),
    ).rejects.toThrow(/chaos-lite/);
  });

  it('checks the slug and title before touching the disk', async () => {
    const root = await makeRoot();

    await expect(
      scaffold({ root, category: 'chaos', slug: 'Double', title: 'Double pendulum' }),
    ).rejects.toThrow(/kebab-case/i);
    await expect(scaffold({ root, category: 'chaos', slug: 'double', title: ' ' })).rejects.toThrow(
      /title/i,
    );
  });
});
