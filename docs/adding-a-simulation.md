# Adding a simulation

You add one folder. You do not edit any shared file: the registry finds your simulation by itself.

## What is wired today

The registry and the validation tests discover the folder as soon as it exists, and `/sim/<slug>` mounts the scene on the full stage. The parameter dock, presets, keyboard support, ambient sound and the info dialog are wired.

The generated dock is the default interface for simple parameter scenes, not a fixed template for every simulation. A scene can be played by tapping, dragging, drawing, opening gates, breaking things or following guided prompts, and it can show callouts, speech bubbles, live readouts and small data panels. The shared frame stays: stage bar (title, sound, theme, quality, fullscreen, info), previous and next keys, theme tokens, mobile responsiveness, 44 px targets, keyboard and screen reader access, reduced motion and the about text. Add an optional `ui.tsx` in the simulation folder for a bespoke interface; section 5 shows how. Before designing it, read [the simulation console layout rules](interface-layout.md). Without a `ui.tsx`, the generated controls run the scene.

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

Add `ui.tsx` in the same folder when the scene needs its own interface instead of the generated dock; see section 5.

The scaffold already follows the rules in this guide: it reads colours from the tokens, clears the canvas to `--bg`, follows light and dark themes, wires drag-to-orbit camera controls, and looks up the speed default from `meta.ts`.

Fill in `meta.ts` before going further: replace every `Replace this...` placeholder, set `difficulty` to `beginner`, `intermediate` or `advanced`, and pick an ambient profile in section 6. `summary` should be one sentence about what the visitor sees.

The registry discovers `meta.ts` with an eager `import.meta.glob` and `index.ts` with a lazy one, so the folder names and the two export names matter:

- `meta.ts` exports `definition`, typed with `satisfies Omit<SimulationDefinition, 'create'>`.
- `index.ts` default-exports `{ ...definition, create }`, typed `satisfies SimulationDefinition`.

Both files import the contract from `../../../engine/contract`, three folders up. `meta.slug` must match the simulation folder and `meta.category` must match the category folder; `pnpm check` verifies that, plus non-empty titles and summaries.

Run `pnpm dev` and open `/sim/<simulation-slug>`: the scene mounts and runs. The simulation also appears on the home page and `/explore` automatically; no shared file changes.

## 3. Write the model first

Put the behaviour in `model.ts` as plain functions on plain data. Take the time step as an argument instead of reading the clock, and use the seeded random function from `ctx.rng`, so the same seed always gives the same result. Then test it against something true: a conserved quantity, a known period, a stability condition, a limiting case. Tests that only compare the code with itself do not count.

Tests live beside your files as `*.test.ts`; `pnpm test` picks up any `*.test.ts` under `src` and runs on its own, without a build.

`reset(seed)` receives a seed. A model with no randomness can ignore it.

## 4. Draw it in `index.ts`

The contract your `create` function receives is a `SimContext`:

```ts
interface SimContext {
  scene: Scene;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer;
  rng: () => number;
  quality: QualityTier; // { id, label, shortLabel, pixelRatio, detail, effects }
  theme: 'light' | 'dark';
  width: number;
  height: number;
}
```

Return a `SimInstance`:

```ts
interface SimInstance {
  update(dt: number): void;
  setParam(id: string, value: ParamValue): void; // number | string | boolean
  reset(seed: number): void;
  pointer?(event: PointerInfo): void;
  resize?(width: number, height: number): void;
  setQuality?(tier: QualityTier): void;
  setTheme?(theme: 'light' | 'dark'): void;
  energy?(): number; // 0 to 1
  action?(id: string, payload?: unknown): void; // commands from ui.tsx
  read?(): SimulationRead; // latest snapshot for ui.tsx readouts
  dispose(): void;
}
```

The full types, including `PointerInfo` and `setInsets`, are in `src/engine/contract.ts`. The optional `fixedStep` field on the definition sets seconds per update (default `1 / 60`); use `fixedStep: 1 / 120` for a stiff model.

- `update(dt)` runs with the fixed step and never reads the clock itself.
- `setParam` is called only when the visitor moves a control or applies a preset. The host does not send the default values at mount, so initialise your model from the control defaults, as the scaffold does.
- `reset(seed)` is the reset button. It leaves the current control values alone.
- `pointer(event)` receives `{ type, x, y, width, height, ndcX, ndcY }`: `type` is `'down' | 'move' | 'up' | 'leave' | 'cancel'`, `x` and `y` are CSS pixels from the canvas top left, and `ndcX`/`ndcY` run from -1 to 1. The host attaches the listeners; do not add your own. Wheel events are not passed to `pointer`.
- `resize(width, height)` runs after create and on every resize, with CSS pixels; `ctx.width` and `ctx.height` are updated first. The host updates the camera aspect and the HUD view offset itself.
- `setQuality(tier)` is called when the governor changes tier, after `ctx.quality` is updated. Scale counts and detail with `tier.detail` and gate optional effects on `tier.effects`. The host applies `tier.pixelRatio` to the renderer.
- `setTheme(theme)` is called when the page theme changes after mount; `ctx.theme` has the initial theme. Re-read the token colours and update materials and the clear colour there.
- `setInsets(insets)` is an advanced hook: the host calls it with top, right, bottom and left HUD sizes in CSS pixels if your camera has to frame around the HUD. Ripple tank, Orbit sandbox, Lorenz, Flocking and Zipper merge have examples.
- The host starts paused under `prefers-reduced-motion` but still renders one frame, so build the complete initial scene before returning from `create()`.
- `energy()` drives ambient sound intensity and should stay in 0 to 1.
- `action(id, payload)` receives commands from a custom `ui.tsx`, such as `'brake'`, `'add'` or `'break'`. `read()` returns the latest numbers, flags or short strings for that interface. Neither is called by the default dock.

Rules that keep it fast and reviewable:

- Create geometry, materials and arrays once. Never allocate inside `update`.
- Use instancing for many similar objects, and points or shader work for particles.
- Import only what you use from `three` and `three/addons`. For orbit controls:

  ```ts
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

  // in create():
  const controls = new OrbitControls(ctx.camera, ctx.renderer.domElement);

  // in update():
  controls.update();

  // in dispose():
  controls.dispose();
  ```

  The stage already waits for a canvas click or focus before wheel zoom reaches the scene, so drag orbits and click-then-scroll zooms.

- Read colours with `readToken()` from `src/design/readToken.ts`. It takes the bare token name without `--` (`readToken('bg')`, `readToken('accent')`) and reads the theme currently on the page. Call it in `create()` for each colour you need, and call it again in `setTheme()` after the theme changes. Never hard-code hex, rgb, hsl or named colours: a source test rejects them anywhere under `src`.
- Clear the canvas to the page background in `create()` and `setTheme()`:
  `ctx.renderer.setClearColor(new Color(readToken('bg')), 1)`. Follow `ctx.theme` for materials too; never hard-code a dark canvas.
- Dispose every geometry, material, texture and control in `dispose()`. The page may open and close your simulation many times.
- It must be moving when it opens, unless the visitor prefers reduced motion. A still scene feels broken.

## 5. Controls and words

Write the title, summary, difficulty and info text inside `definition.meta`. `about`, `howToPlay` and `assumptions` are optional in the type but are what the info dialog shows; write them. `assumptions` is a list of strings. `definition.meta.about` says what you are looking at, `howToPlay` says how to play, and `assumptions` says what the simulation assumes or leaves out.

`controls`, `presets` and `ambient` are top-level fields on `definition`, next to `meta`. List your controls in `meta.ts`. There are three kinds. From them, the playground builds the dock, the bottom sheet, keyboard support and touch layout:

```ts
// range: min must be below max, step must be positive, default inside the range
// optional unit is shown after the value, for example unit: 's'
{ kind: 'range', id: 'speed', label: 'Speed', min: 0.2, max: 3, step: 0.1, default: 1 }

// choice: default must be one of the option values
{
  kind: 'choice',
  id: 'mode',
  label: 'Mode',
  options: [
    { value: 'predator', label: 'Predator' },
    { value: 'food', label: 'Food' },
  ],
  default: 'predator',
}

// toggle: default is true or false
{ kind: 'toggle', id: 'trails', label: 'Trails', default: true }
```

Ids must be unique and labels non-blank. `pnpm check` checks all of that, plus the difficulty and ambient profile.

Optional `presets` go at the top level of `definition`: a list of `{ id, label, params }`. Each preset needs a unique id, a non-blank label and at least one param. A param key must be a control id, and its value must be valid for that control (in range, one of the options, or true/false). `pnpm check` checks all of that. A preset calls `setParam` for each value it lists and leaves the other controls alone. It does not call `reset`, so if a parameter changes the initial conditions, update or reset the model inside `setParam`.

```ts
presets: [
  {
    id: 'slow',
    label: 'Slow',
    params: { speed: 0.4, trails: true },
  },
],
```

If two presets set different subsets of controls, TypeScript may infer optional keys and reject the spread in `index.ts`. Give the list an explicit type (`const presets: Preset[] = [...]`) or list the same keys in each preset.

These generated controls are the default, not the ceiling. When a scene is better played directly (tap to add a wedge, drag a gate open, click to destroy or release something) or explained with speech bubbles, live readouts and compact data panels, add a `ui.tsx` to the simulation folder. Follow [interface-layout.md](interface-layout.md): group secondary controls in one collapsible panel, keep the canvas clear and do not add a history chart unless it answers a question the live values cannot.

`ui.tsx` default-exports a React component typed `SimUiComponent`. The registry finds it lazily; no shared file changes. It replaces the generated dock, phone tray, transport, presets dialog and hint. The stage bar, previous/next keys, info dialog, theme and loading states stay shared. The component receives `SimUiProps`:

```tsx
import type { SimUiProps } from '../../../engine/contract';
import { useSimulationReadout } from '../../../playground/useSimulationReadout';

export default function Interface({
  playing,
  togglePlay,
  reset,
  action,
  read,
  reportInsets,
}: SimUiProps) {
  const data = useSimulationReadout(read, { hz: 5 });
  // Render your own buttons, direct-manipulation panel, readout or callout.
  // Call action('add', payload) or setParam(id, value) as needed.
  // reportInsets({ bottom: 160 }) keeps the camera clear of a fixed panel.
  return null;
}
```

- Keep the shared frame: do not recreate the top bar, sound, theme, info or previous/next controls.
- Under reduced motion the scene starts paused, so include a visible Play/Pause control using `playing` and `play`/`pause`/`togglePlay`.
- Interactive parts need `pointer-events-auto`; the wrapper is pointer-pass-through so the canvas still receives drags elsewhere. Use `instance.pointer` in `index.ts` for direct manipulation on the scene itself.
- Use tokens and shared shadcn primitives, make it reflow on phones with 44 px targets, keep it usable by keyboard and screen reader, and follow light and dark. A fixed panel needs `reportInsets` so the camera keeps the subject visible.
- `index.ts` and `ui.tsx` count together under the 60 KB simulation budget. `pnpm check` runs the source guards; add a Playwright spec for custom interactions like you would for pointer behaviour.

The default scaffold does not create `ui.tsx`. The six live simulations (Lorenz, Flocking, Ripple tank, Phantom traffic jam, Orbit sandbox and Zipper merge) ship different custom interfaces as worked examples; new simple parameter scenes can still use the generated controls. Lorenz uses a bottom flight strip, Flocking a rules rail and order compass, Ripple tank a lab bench and side gauge, Phantom traffic jam a compact dashboard and road rules panel, Orbit sandbox a mission tape and launch rail, and Zipper merge a collapsible road-report ticker with grouped road controls. Pick the worked example that matches the shape your scene needs instead of copying the side cards, and check it against the console layout rules.

## 6. Sound

Set `ambient` at the top level of `definition` in `meta.ts`: `space`, `water`, `wind`, `electric`, `swarm` or `none`. The stage starts that profile after the visitor's first gesture and maps `energy()` to a brighter, fuller sound as it rises. Do not add audio files unless they are CC0 or CC-BY and listed in `ATTRIBUTION.md`.

## 7. Check and open the pull request

Run `pnpm format` once after writing your files, then:

```bash
pnpm check
```

`pnpm check` runs formatting checks, lint, typechecking, unit tests, the build and the size budgets. If it fails on formatting, `pnpm format` fixes it.

Run the browser tests too when you touch the simulation page: install Chromium once with `pnpm exec playwright install chromium`, or point at a system browser with `PW_CHROMIUM=/usr/bin/chromium pnpm test:e2e`. Existing simulations keep their interaction specs in `tests/`; add one if your scene has pointer behaviour worth locking down.

Test by hand at a phone width (about 390 px) and on a wide screen. Then fill in the pull request template. A screen recording helps reviewers a lot.
