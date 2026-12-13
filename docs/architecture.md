# Architecture

This document explains how the app fits together, why the simulation page is laid out as it is, and the limits a new simulation must respect. The app shell, content pipeline, engine and stage HUD are in place. Sound is still being built; where it appears below, this document describes the agreed design.

- App shell: React, Tailwind CSS v4 and shadcn/ui. Routes, pages, top bar, footer, style guide.
- Engine: plain three.js. Renderer, render loop, quality governor, camera, input, sound. It loads only when a 3D view mounts.
- Simulations: one folder each. Pure logic in `model.ts`, the scene in `index.ts`, metadata in `meta.ts`. The playground builds the controls, HUD and page around what a simulation declares.

## The stage and the HUD

Browsing and reading pages sit in a 1200 px column. The simulation page does not: it is a full-bleed stage whose canvas fills the viewport below the top bar.

There is no fixed side rail and no canvas width cap. A rail takes a slice of the scene; a cap leaves black bars on wide monitors. The scene fills the edge, and controls float over it as small glass docks. What is capped is cost: rendered resolution follows the pixel budget below, and the camera adapts to any aspect ratio.

The stage is `100dvh` minus the top bar, plus safe-area insets. `dvh` follows phone browser bars; `vh` does not, and the bottom of the scene gets cut off.

HUD, all glass and all from the page theme:

- One top bar: title and category crumb on the left; quality tier, fullscreen and info on the right. The sound control stays in the site header until the audio engine exists; there is no second sound placeholder.
- Parameter dock, right, max 320 px, collapsible, built from the simulation's control specs. A simulation never writes HUD code. Below 1100 px it becomes a rounded bottom sheet.
- Transport bar, bottom centre: play and pause, reset, presets.
- Hint line, bottom left, desktop only. Small screens rely on the info sheet's "How to play".

On desktop the HUD fades four seconds after the last input and returns on pointer move; `H` toggles it. It never fades while something inside has keyboard focus and stays visible under `prefers-reduced-motion`. Below 1100 px the dock becomes a bottom sheet that peeks 72 px and expands on tap.

Overlays must not cover the subject. The engine measures the free area between docks and shifts the camera with `camera.setViewOffset`, so the subject sits in visible space. On the bottom-sheet layout the subject is lifted by the measured sheet and transport height. The inset math is a pure function with unit tests.

The whole simulation page follows the light and dark choice. The canvas clears to `--bg`; the HUD uses the page glass, border and text roles. The engine passes the current theme to the simulation at mount and calls `setTheme` when it changes. The Lorenz attractor switches from additive trails on the dark field to normal blending and stronger opacity on the light one. There is no permanently dark stage.

Wheel zoom works only after the canvas is clicked or focused; before that the wheel scrolls the page, so the page never traps the visitor. The info button opens one scrollable dialog on wide screens or one rounded bottom sheet on small screens. That is the only about surface: there is no side drawer and no separate chevron or reading column. Sliders use a 180 to 300 px track; the editable number box sits on the same top line as the track and the min and max helper sits below it.

## Design rules

These are the decisions the interface is held to. The source tests and browser tests guard the sharp edges.

- Radius: 12 px for controls, 16 px for surfaces, 8 px for menu rows. A rectangular button never becomes a pill. Pills are reserved for shapes where the pill is the control, such as the switch and the slider thumb. The play button is a rectangular key, not a circle.
- Focus is a 2 px outline in the focus colour with a 3 px offset. No Tailwind `ring-*` focus and no `outline-none` on a control. The outline sits outside the button so it can never merge with the button's fill. A source test enforces this on Button, Input, Select, Switch, Slider and Badge.
- Borders are 1 px theme borders. No decorative corner brackets, no border plus a ring saying the same thing, and no extra panel around a panel. Controls use the shared Button, Input, Select, Switch and Slider in the header, the HUD and the style guide.
- One glass top bar holds the title and the system buttons. There is one transport and one parameter dock. The info is one dialog or bottom sheet. The old title card plus system strip, the side drawer and the about reading column are gone.
- The simulation page follows the light and dark choice end to end: canvas, HUD, menus, dialogs and transport. A simulation that needs different blending or colour treatment implements `setTheme` and reads the tokens again.
- Sliders align the number box with the slider track, with min and max helper text below and a 44 px target. Labels stay above the row.
- Tooltips are the shadcn Tooltip only, with a `kbd` shortcut when one exists. Icon-only buttons carry an `aria-label`; there are no native `title` attributes.
- Small screens show the top bar, the transport and the bottom sheet. The hint and the side dock are desktop only. Nothing except the wheel gate blocks the page scroll.
- The style guide is the source of truth. A control change lands in the shared component first, then the guide and the app use it.

## Styling and components

Tailwind CSS v4 and shadcn/ui do the ordinary UI. Tailwind generates only the classes the app uses, with no runtime. shadcn copies its accessible components into `src/components/ui`, built on Radix primitives, so we own and restyle them instead of importing a component kit. Use a shadcn component before writing one, and add a component only when a step needs it.

Colours, type, radii and easing live in `src/index.css` as CSS variables mapped to Tailwind's theme. Dark is the default, applied with the `dark` class on `<html>` before first paint. No raw colour value belongs anywhere else under `src`, including inside an arbitrary value or an inline style; only `var(--token)` and `color-mix()` over tokens are allowed. A test enforces that. The 3D canvas is separate: the engine reads tokens, not Tailwind classes.

## Performance budget

Hard limits, not goals, because the audience includes mid-range phones on slow networks.

- App shell JavaScript: at most 150 KB gzipped.
- three.js: at most 140 KB gzipped, loaded only when a 3D view mounts.
- Each simulation: at most 60 KB gzipped, loaded only when opened.
- Rendered pixels: at most 2.5 million on any screen; a 4K monitor renders lower and scales up.
- Frame rate: aim for 60, never accept under 30.
- Per scene: under 100 draw calls, under 150,000 triangles, no shadows by default, no image textures where a shader will do.

The quality governor watches average frame time over 30 frames. A slow average steps down to the next tier that actually changes the render: pixel ratio first (1.75, 1.25, 1.0, 0.75), then particle count, then optional effects such as bloom. A fast average steps up one nominal tier, even where the pixel budget makes two tiers render alike, so a capped screen still returns to high. Steps up wait at least ten seconds, so the scene does not oscillate.

Everything pauses when the tab is hidden or the canvas is off screen. Under `prefers-reduced-motion` a simulation starts paused with a visible play button. A lost WebGL context shows a calm message and a reload button, never a blank canvas.

The home page paints text and a CSS poster first; the 3D hero starts after first paint in `requestIdleCallback`, so it never delays reading. A bundle budget check fails the build when the shell or a simulation chunk goes over its limit.

## Folder structure

```
src/
  index.css     theme tokens, Tailwind base, shadcn variables
  components/   shadcn/ui components we own and restyle
  engine/       host, render loop, quality governor, camera insets, audio
  playground/   stage, HUD, parameter dock, overlays and about content
  ui/           shared React components such as NumberSlider and media hooks
  pages/        route components
  design/       colour role names used by the style guide
  content/      registry, which discovers simulations with import.meta.glob
  categories/   one small file per category
  simulations/<category>/<simulation>/
    meta.ts       slug, title, summary, difficulty, controls, ambient profile
    index.ts      the scene, created by the engine
    model.ts      pure logic, no three.js
    index.test.ts
```

Metadata is eager so listing pages render without loading three.js; the implementation is lazy and loads only when a simulation opens. Adding a simulation never edits a shared file, so contributors do not conflict.

A validation test checks everything discovered: folder slug matches declared slug, category exists, required fields are present, controls are well formed, presets name known controls with valid values, slugs are unique. It passes with zero simulations.

Rules that keep contributions reviewable:

- Anything pure lives in `model.ts`, with tests first.
- `index.ts` imports only what it uses from `three` and `three/addons`.
- Colour, spacing, radii and motion come from tokens; no raw colour outside `src/index.css`, including in arbitrary values or inline styles.
- A simulation owns no page, no layout and no HUD. It declares, the playground renders.

## Simulation contract

The engine will call a simulation through this interface. Exact types are finalised in engine code; this is the shape.

```ts
interface SimulationDefinition {
  meta: SimMeta; // slug, title, summary, category, difficulty
  controls: ControlSpec[]; // ranges, choices, toggles, limits, defaults
  presets?: Preset[]; // named values for the parameter dock
  ambient?: AmbientProfile; // 'space' | 'water' | 'wind' | 'electric' | 'swarm' | 'none'
  fixedStep?: number; // seconds per update, default 1/60
  create(ctx: SimContext): SimInstance | Promise<SimInstance>;
}

interface SimInstance {
  update(dt: number): void; // fixed dt from the engine
  setParam(id: string, value: number | string | boolean): void;
  reset(seed: number): void;
  pointer?(event: PointerInfo): void;
  resize?(width: number, height: number): void;
  setQuality?(tier: QualityTier): void;
  setTheme?(theme: ColorScheme): void;
  energy?(): number; // 0 to 1, drives the ambient intensity
  dispose(): void;
}
```

`SimContext` gives the scene, camera, renderer, a seeded random function, the current quality tier, the page theme and the canvas size. A simulation never creates a renderer or canvas and never reads the clock. Reading design tokens in `create()` and in `setTheme()` with `getComputedStyle` is the only DOM touch allowed; do not query the DOM in `update`, `pointer` or `resize`. `setTheme()` is how a scene follows the light and dark switch without a reload. Time arrives as fixed steps with seeded randomness, so tests and screenshots are repeatable. `dispose()` releases geometries, materials and textures; the engine does not guess.

`energy()` is optional. When present, the engine will read it every few frames and map it to ambient intensity: a faster simulation sounds busier.

## Sound

Sound is synthesized, not downloaded. One `AudioContext` is created on the first user gesture, because browsers block audio before one.

A category declares an ambient profile: space, water, wind, electric, swarm or none. Each is built from filtered noise, slow low-frequency modulation and a few oscillators. Space is a low drone, water is band-passed noise with a slow swell, electric is a hum with crackle.

The engine maps `energy()` to filter cutoff and volume with smooth ramps. Ambient is on by default at about minus 24 dB, with a visible mute button; the choice is remembered.

Interaction sounds (tap, toggle, reset) are small parameter objects rendered to samples by a pure function, so tests check duration, peak level, clicks and loudness without a browser. Third-party audio must be CC0 or CC-BY and is listed in `ATTRIBUTION.md`.

## Deliberately left out

This phase is a static site: no backend, accounts, payments, tracking or premium tier. Video export, side-by-side compare, embeds and internationalisation are also out for now.

None of that is blocked. Simulation code sits behind one interface, and the engine has a single place to swap in three's `WebGPURenderer` later. Embeds, when they come, will size from their container rather than the window.

Accessibility is not optional: visible focus, 44 px touch targets, real headings, and colour never as the only signal. The engine handles reduced motion, not each simulation.
