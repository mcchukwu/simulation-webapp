import { existsSync } from 'node:fs';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const USAGE = 'Usage: pnpm new:simulation <category-slug> <simulation-slug> "Readable title"';
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Matches .prettierrc.json; the scaffold test fails if the two drift apart.
const PRINT_WIDTH = 100;

export function slugProblem(slug) {
  if (SLUG.test(slug)) {
    return undefined;
  }
  return `"${slug}" is not lowercase kebab-case. Use words joined by hyphens, for example double-pendulum.`;
}

export function titleProblem(title) {
  if (title.trim().length === 0) {
    return 'The title must not be empty.';
  }
  const characters = [...title];
  if (
    characters.some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)
  ) {
    return 'The title must be a single line of printable characters.';
  }
  return undefined;
}

export function parseArgs(argv) {
  if (argv.length < 3) {
    throw new Error(USAGE);
  }
  if (argv.length > 3) {
    throw new Error(`Expected three arguments: category, slug and title.\n${USAGE}`);
  }
  const [category, slug, title] = argv;
  const problem = slugProblem(category) ?? slugProblem(slug) ?? titleProblem(title);
  if (problem) {
    throw new Error(problem);
  }
  return { category, slug, title };
}

export function metadataFor({ category, slug, title }) {
  return {
    meta: {
      slug,
      title,
      summary: 'Replace this line with one sentence that says what the visitor sees.',
      category,
      difficulty: 'beginner',
      about: 'Replace this with what the visitor is looking at and why it matters.',
      howToPlay: 'Drag to orbit. Click, then scroll to zoom. The speed control changes the pace.',
      assumptions: ['Replace this with what the simulation leaves out or only illustrates.'],
    },
    controls: [
      { kind: 'range', id: 'speed', label: 'Speed', min: 0.2, max: 3, step: 0.1, default: 1 },
    ],
    ambient: 'none',
  };
}

function quote(value) {
  const singles = value.split("'").length - 1;
  const doubles = value.split('"').length - 1;
  const useDouble = singles > doubles;
  const quoteCharacter = useDouble ? '"' : "'";
  const escaped = value.replace(/\\/g, '\\\\').split(quoteCharacter).join(`\\${quoteCharacter}`);
  return `${quoteCharacter}${escaped}${quoteCharacter}`;
}

function keyFor(name) {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name) ? name : quote(name);
}

/** A TypeScript literal in the layout Prettier produces, so generated files need no formatting. */
function toTs(value, indent = 0, column = indent * 2) {
  const pad = '  '.repeat(indent);
  const inner = '  '.repeat(indent + 1);

  if (typeof value === 'string') {
    return quote(value);
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return '[]';
    }
    const inline = `[${value.map((item) => toTs(item)).join(', ')}]`;
    const simple = value.every((item) => typeof item !== 'object' || item === null);
    if (simple && column + inline.length <= PRINT_WIDTH) {
      return inline;
    }
    const items = value.map((item) => `${inner}${toTs(item, indent + 1)},`);
    return `[\n${items.join('\n')}\n${pad}]`;
  }

  const entries = Object.entries(value).filter(([, item]) => item !== undefined);
  const lines = entries.map(
    ([name, item]) =>
      `${inner}${keyFor(name)}: ${toTs(item, indent + 1, inner.length + name.length + 2)},`,
  );
  return `{\n${lines.join('\n')}\n${pad}}`;
}

function metaFile(input) {
  return `import type { SimulationDefinition } from '../../../engine/contract';

export const definition = ${toTs(metadataFor(input))} satisfies Omit<SimulationDefinition, 'create'>;
`;
}

const MODEL = `/** A unit-mass harmonic oscillator: x'' = -frequency^2 x. */
export interface ModelState {
  /** Displacement, in scene units. */
  x: number;
  /** Velocity, in scene units per second. */
  v: number;
}

export function createModel(amplitude = 1): ModelState {
  return { x: amplitude, v: 0 };
}

/** Velocity Verlet keeps an undamped oscillator's energy bounded. */
export function step(state: ModelState, dt: number, frequency: number): void {
  const stiffness = frequency * frequency;
  const acceleration = -stiffness * state.x;
  const x = state.x + state.v * dt + 0.5 * acceleration * dt * dt;
  state.v += 0.5 * (acceleration - stiffness * x) * dt;
  state.x = x;
}

export function energy(state: ModelState, frequency: number): number {
  return 0.5 * (state.v * state.v + frequency * frequency * state.x * state.x);
}
`;

const INDEX = `import { Color, IcosahedronGeometry, Mesh, MeshBasicMaterial } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { readToken } from '../../../design/readToken';
import type {
  ParamValue,
  SimContext,
  SimInstance,
  SimulationDefinition,
} from '../../../engine/contract';
import { definition } from './meta';
import { createModel, step } from './model';

function create(ctx: SimContext): SimInstance {
  ctx.renderer.setClearColor(new Color(readToken('bg')), 1);
  const geometry = new IcosahedronGeometry(1, 1);
  const material = new MeshBasicMaterial({ color: readToken('accent'), wireframe: true });
  const mesh = new Mesh(geometry, material);
  ctx.scene.add(mesh);
  ctx.camera.position.set(0, 0, 4);
  const controls = new OrbitControls(ctx.camera, ctx.renderer.domElement);
  controls.enableDamping = true;
  controls.update();

  const speedControl = definition.controls.find((control) => control.id === 'speed');
  let speed = speedControl?.kind === 'range' ? speedControl.default : 1;
  let state = createModel();

  return {
    update(dt: number) {
      step(state, dt, speed);
      mesh.scale.setScalar(1 + 0.2 * state.x);
      mesh.rotation.y += dt * 0.6;
      mesh.rotation.x += dt * 0.2;
      controls.update();
    },
    setParam(id: string, value: ParamValue) {
      if (id === 'speed' && typeof value === 'number') {
        speed = value;
      }
    },
    reset() {
      state = createModel();
    },
    setTheme() {
      ctx.renderer.setClearColor(new Color(readToken('bg')), 1);
      material.color.set(readToken('accent'));
    },
    dispose() {
      controls.dispose();
      ctx.scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}

export default { ...definition, create } satisfies SimulationDefinition;
`;

const TEST = `import { describe, expect, it } from 'vitest';
import { createModel, energy, step } from './model';

describe('model', () => {
  it('reaches its fastest a quarter period after the release', () => {
    const frequency = 2;
    const amplitude = 1;
    const quarter = Math.PI / (2 * frequency);
    const state = createModel(amplitude);
    for (let i = 0; i < 500; i += 1) {
      step(state, quarter / 500, frequency);
    }
    expect(Math.abs(state.v)).toBeCloseTo(amplitude * frequency, 3);
  });

  it('returns to its starting point after one period', () => {
    const frequency = 2;
    const period = (2 * Math.PI) / frequency;
    const state = createModel(1);
    for (let i = 0; i < 2000; i += 1) {
      step(state, period / 2000, frequency);
    }
    expect(state.x).toBeCloseTo(1, 3);
    expect(state.v).toBeCloseTo(0, 3);
  });

  it('keeps the energy of an undamped oscillator steady', () => {
    const frequency = 2;
    const state = createModel(1);
    const before = energy(state, frequency);
    for (let i = 0; i < 2000; i += 1) {
      step(state, 0.001, frequency);
    }
    expect(energy(state, frequency)).toBeCloseTo(before, 3);
  });
});
`;

export function filesFor(input) {
  return {
    'meta.ts': metaFile(input),
    'model.ts': MODEL,
    'index.ts': INDEX,
    'index.test.ts': TEST,
  };
}

export async function scaffold({ root, category, slug, title }) {
  const problem = slugProblem(category) ?? slugProblem(slug) ?? titleProblem(title);
  if (problem) {
    throw new Error(problem);
  }

  const categoryFile = path.join(root, 'src', 'categories', `${category}.ts`);
  if (!existsSync(categoryFile)) {
    const known = (await readdir(path.join(root, 'src', 'categories')))
      .filter((name) => name.endsWith('.ts'))
      .map((name) => name.replace(/\.ts$/, ''))
      .sort();
    throw new Error(
      `Unknown category "${category}". Add src/categories/${category}.ts first. Known categories: ${known.join(', ')}`,
    );
  }

  const folder = path.join(root, 'src', 'simulations', category, slug);
  if (existsSync(folder)) {
    throw new Error(`src/simulations/${category}/${slug} already exists. Pick another slug.`);
  }

  await mkdir(folder, { recursive: true });

  const written = [];
  for (const [name, source] of Object.entries(filesFor({ category, slug, title }))) {
    await writeFile(path.join(folder, name), source, { flag: 'wx' });
    written.push(['src', 'simulations', category, slug, name].join('/'));
  }

  return written;
}

export async function main(argv, root = process.cwd()) {
  const { category, slug, title } = parseArgs(argv);
  const written = await scaffold({ root, category, slug, title });

  console.log(`Created "${title}" in ${category}:`);
  for (const file of written) {
    console.log(`  ${file}`);
  }
  console.log(`\nRun pnpm dev and open /sim/${slug}`);

  return written;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
