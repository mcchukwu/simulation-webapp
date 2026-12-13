# Adding a simulation

You add one folder. You do not edit any shared file: the registry finds your simulation by itself.

## What is wired today

The registry and the validation tests discover the folder as soon as it exists, and `/sim/<slug>` mounts the scene on the full stage. The parameter dock, presets, keyboard support and the info dialog are wired; sound arrives in a later step, so `energy()` is not read yet.

## 1. Pick a category

Categories live in `src/categories/`, one file per category. The current slugs are:

- `chaos`
- `crowds-and-traffic`
- `electricity-and-magnetism`
- `fluids-and-particles`
- `gravity-and-space`
- `life-and-swarms`
- `math-and-probability`
- `waves-and-light`

If none fits, read [adding a category](adding-a-category.md) first.

## 2. Create the folder

```bash
pnpm new:simulation <category-slug> <simulation-slug> "Readable Title"
```

The command takes exactly three arguments. The category must already exist, the category and simulation slugs are lowercase words joined by hyphens, and the title must be a non-blank single line. It refuses to overwrite an existing folder. Example:

```bash
pnpm new:simulation chaos double-pendulum "Double pendulum"
```

This creates four files:

```
src/simulations/<category-slug>/<simulation-slug>/
  meta.ts        title, summary, difficulty, info text, controls, presets, ambient sound
  model.ts       the maths and physics, plain TypeScript, no three.js
  index.ts       the three.js scene
  index.test.ts  tests for the model
```

The registry discovers `meta.ts` with an eager `import.meta.glob` and `index.ts` with a lazy one, so the folder names and the two export names matter:

- `meta.ts` exports `definition`, typed with `satisfies Omit<SimulationDefinition, 'create'>`.
- `index.ts` default-exports `{ ...definition, create }`, typed `satisfies SimulationDefinition`.

Both files import the contract from `../../../engine/contract`, three folders up. `meta.slug` must match the simulation folder and `meta.category` must match the category folder; `pnpm check` verifies that.

Run `pnpm dev` and open `/sim/<simulation-slug>`: the scene mounts and runs. The registry and the validation tests see every folder without a shared edit.

## 3. Write the model first

Put the behaviour in `model.ts` as plain functions on plain data. Take the time step as an argument instead of reading the clock, and use the seeded random function from `ctx.rng`, so the same seed always gives the same result. Then test it against something true: a conserved quantity, a known period, a stability condition, a limiting case. Tests that only compare the code with itself do not count.

`reset(seed)` receives a new seed, but a model with no randomness can ignore it.

## 4. Draw it in `index.ts`

The contract your `create` function receives is a `SimContext`:

```ts
interface SimContext {
  scene: Scene;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer;
  rng: () => number;
  quality: QualityTier;
  theme: 'light' | 'dark';
  width: number;
  height: number;
}
```

Return a `SimInstance`: `update(dt)`, `setParam(id, value)`, `reset(seed)` and `dispose()` are required; `pointer(event)`, `resize(width, height)`, `setQuality(tier)`, `setTheme(theme)` and `energy()` are optional. The engine calls `update` with a fixed step and the playground builds the page around the rest.

Rules that keep it fast and reviewable:

- Create geometry, materials and arrays once. Never allocate inside `update`.
- Use instancing for many similar objects, and points or shader work for particles.
- Read colours from the design tokens with the shared `readToken()` helper in `src/design/readToken.ts`. Call it once in `create()` for a variable such as `--accent`; that is the only DOM read a simulation may do. Never query the DOM inside `update` or the pointer handlers, and never hard-code a colour.
- Scale counts and detail by `ctx.quality`: `detail` is a fraction of your detail budget, `pixelRatio` caps resolution and `effects` says whether optional effects may run.
- Dispose every geometry, material and texture in `dispose()`. The page may open and close your simulation many times.
- It must be moving when it opens, unless the visitor prefers reduced motion. A still scene feels broken.
- Follow `ctx.theme`. Clear the canvas to `--bg` and read the material colours from the tokens. If the look needs it, change blending in `setTheme`: additive trails on the dark field, normal blending on the light one, as Lorenz does. Never hard-code a dark canvas. The engine calls `setTheme` when the page theme changes, and reading tokens inside it is allowed.

## 5. Controls and words

List your controls in `meta.ts`. There are three kinds. From them, the playground builds the dock, the bottom sheet, keyboard support and touch layout:

```ts
// range: min must be below max, step must be positive, default inside the range
{ kind: 'range', id: 'speed', label: 'Speed', min: 0.2, max: 3, step: 0.1, default: 1 }

// choice: default must be one of the option values
{ kind: 'choice', id: 'mode', label: 'Mode', options: [
  { value: 'predator', label: 'Predator' },
  { value: 'food', label: 'Food' },
], default: 'predator' }

// toggle: default is true or false
{ kind: 'toggle', id: 'trails', label: 'Trails', default: true }
```

Ids must be unique and labels non-blank. `pnpm check` checks all of that, plus the difficulty (`beginner`, `intermediate` or `advanced`) and the ambient profile. Optional `presets` are a list of `{ id, label, params }` that the transport bar will offer.

Write the info text in `meta.about`, `meta.howToPlay` and `meta.assumptions`: what you are looking at, how to play, and what the simulation assumes or leaves out.

## 6. Sound

Pick an ambient profile in `meta.ts`: `space`, `water`, `wind`, `electric`, `swarm` or `none`. When sound is wired, a simulation that reports `energy()` between 0 and 1 will sound busier as that value rises. Do not add audio files unless they are CC0 or CC-BY and listed in `ATTRIBUTION.md`.

## 7. Check and open the pull request

```bash
pnpm check
```

Test by hand at a phone width (about 390 px) and on a wide screen. Then fill in the pull request template. A screen recording helps reviewers a lot.
