# Architecture

This document explains how the app fits together, why the simulation page is laid out as it is, and the limits a new simulation must respect. The app shell, content pipeline, engine, stage HUD and synthesized sound are in place.

- App shell: React, Tailwind CSS v4 and shadcn/ui. Routes, pages, site header, stage chrome, footer, style guide.
- Engine: plain three.js. Renderer, render loop, quality governor, camera, input, sound. It loads only when a 3D view mounts.
- Simulations: one folder each. Pure logic in `model.ts`, the scene in `index.ts`, metadata in `meta.ts`. The playground builds the controls, HUD and page around what a simulation declares.

## The home hero

The home page opens with a full-bleed galaxy and no separate hero panel. The dark theme is a luminous particle galaxy on the night sky; the light theme is its inverse, an ink-and-copper galaxy on paper with pale dust lanes instead of dark ones. The canvas clears to the page background, so the hero has no visible edges, and the fixed header sits over it at the top, turning to glass once the page scrolls. The initial tilt is vertical only, so the disk reads as a ring with its halo above; dragging turns and tilts it.

The galaxy is a particle model, not a video: a warm bulge and bar, a thicker disk, two unequal log-spiral arms with clumps and spurs, a halo of old stars, a faint outskirts population with a stellar stream and a small companion, dust lanes, haze and star-forming knots. Stars orbit on a flat rotation curve, so inner stars lap outer ones and the arms shear slowly; a warp and a slightly lopsided disk keep it from reading as a flat oval. The pointer pulls nearby stars and carries a small aura, dragging turns and tilts the disk, and a click fires a nova ring, a flash, a particle burst, a ripple through the disk and a short camera shake.

The hero module is imported after first paint, so it never delays reading. It shares the engine's quality governor: three tiers scale stars, haze, knots, halo and sky stars, and the no-effects tier hides every billboard glow plane, leaving the particle field. It pauses when off screen or hidden, respects reduced motion with the CSS poster, and falls back to that poster when WebGL is missing or the context is lost. The canvas is decorative; the h1 stays real text. One word breathes between the text colour and the accent in a six-second loop, and the primary action carries a quiet six-second sheen; both hold still under reduced motion.

Below the hero, the home page renders the catalogue from the registry, so a new simulation or category appears without editing the page. "Play now" links every simulation card to its stage; "Categories" links one card per category and counts its simulations. The category accents tint the glow with one of the five tone roles, and the decoration is CSS only: no images and no second canvas. The hero's metrics line uses the same counts, and a closing strip links to `CONTRIBUTING.md` in the repository.

`/explore` keeps the same cards and filters them in the browser. The search field covers the title, summary and category title; the category chips narrow the list and show each field's count. On phones the chip row scrolls sideways instead of stacking into nine rows. `/category/:slug` reads the field from the same registry, shows its description and lists only its simulations. An unknown slug gets a plain not-found page, and a field with no simulations invites a contribution. Both pages set their own document title and announce their result count.

## The stage and the HUD

Browsing and reading pages sit in a 1200 px column with the site header and footer. The simulation page does not: the site header and footer are hidden, and the stage is the whole viewport. The stage bar overlays the top edge and the canvas runs behind it; the camera inset keeps the subject below the bar. There is no content section below it.

The site header holds the brand, Home and Explore, the sound and theme controls. Below 768 px Home and Explore move to one floating glass bar above the safe-area inset, the header keeps the brand, sound and theme, and the footer gets enough bottom padding that the bar never covers its last line. Both the site nav and the floating bar are hidden on `/sim/*`; the stage has its own chrome. The footer links only the real GitHub repository.

There is no fixed side rail and no canvas width cap. A rail takes a slice of the scene; a cap leaves black bars on wide monitors. The scene fills the edge, and controls float over it as small glass docks. What is capped is cost: rendered resolution follows the pixel budget below, and the camera adapts to any aspect ratio.

The stage is `100dvh`. `dvh` follows phone browser bars; `vh` does not, and the bottom of the scene gets cut off. The site header is removed on stage routes, so `--header-height` is 0 and the stage height is the viewport height.

HUD, all glass and all from the page theme:

- One flat stage bar, attached to the top edge: a back key to the category, the category crumb and title, a one-line summary on very wide screens, then the sound control and theme, quality, fullscreen and info on the right. It is a page bar, not a floating card. The sound key appears from 640 px up; below that it would clip the title at 320 px. Fullscreen appears from 640 px up too: iOS Safari does not expose element fullscreen, and the stage already fills the phone viewport.
- Previous and next simulation keys, one at each top corner below the bar, outside every card. They are category-scoped; the neighbour title replaces the short label on hover or focus. They become compact icon keys on small screens, keep a 44 px target, and stay disabled when the category has no other simulation, with no hover fill.
- Parameter dock, right, max 320 px, collapsible, built from the simulation's control specs. It starts below the edge keys. This is the default interface for simple parameter scenes; a simulation with a bespoke interface replaces the dock and tray with its own controls inside the stage. Below 1100 px the dock is replaced by the phone tray and its parameter sheet.
- Transport bar, bottom centre on desktop: play and pause, reset, presets.
- One bottom tray below 1100 px: transport, presets and a Parameters button that opens the same controls in a rounded bottom sheet. The tray is one card, not a transport card stacked on a peek card.
- Hint line, bottom left, desktop only. Small screens rely on the info sheet's "How to play".

On desktop the dock and transport fade four seconds after the last input and return on pointer move; `H` toggles them. After an `H` hide the pointer stays quiet until `H` or keyboard focus brings them back. The stage bar and edge keys stay visible. The controls never fade while something inside has keyboard focus and stay visible under `prefers-reduced-motion`. Below 1100 px the tray and sheet are the controls.

Overlays must not cover the subject. The engine measures the free area between the top bar, dock and bottom tray and shifts the camera with `camera.setViewOffset`, so the subject sits in visible space. The inset math is a pure function with unit tests.

The whole simulation page follows the light and dark choice. The canvas clears to `--bg`; the HUD uses the page glass, border and text roles. The engine passes the current theme to the simulation at mount and calls `setTheme` when it changes. The Lorenz attractor switches from additive trails on the dark field to normal blending and stronger opacity on the light one. There is no permanently dark stage.

Wheel zoom works only after the canvas is clicked or focused; before that the stage leaves the wheel alone, so the page never traps the visitor. The info button opens one scrollable dialog on wide screens or one rounded bottom sheet on small screens. That is the only about surface: there is no side drawer and no separate chevron. Sliders use a 220 to 300 px track in the dock and phone sheet, with a 180 px floor on the narrowest phones; the editable number box sits on the same top line as the track, the unit lives inside that box, and the min and max helper sits below it.

### Simulation page conventions

- Controls belong to the simulation. `meta.ts` declares ranges, choices, toggles and presets; the generated dock, phone sheet and keyboard shortcuts are the default built from that declaration. A simulation with a bespoke interface presents its own direct manipulation and controls inside the stage instead, under the shared frame and rules below.
- The page is a place to watch first and tune second. A simulation starts running and should stay interesting without input: ambient motion, a slow orbit, drifting particles or a small event that the model itself produces. Do not add a UI timer that fakes activity, and do not add pops or bounces where the model has no reason for them. Reduced motion starts paused.
- Living reactions such as Phantom traffic jam and Zipper merge speech bubbles and horns observe the model, never a decorative timer. Keep them short, anchored to the car or person, capped and rate limited, clear of the HUD and the subject, and silent until audio has started. They are flavour on top of the readout, never the only signal. The shared sprite and atlas renderer lives in `src/engine/bubbles/`.
- Live readouts and data displays belong to the simulation's story. A scene with a bespoke interface shows its own readouts and analog indicators through `instance.read()` and `useSimulationReadout`; every live simulation now does this. The default interface still has no readout slot. The console layout rules live in [interface-layout.md](interface-layout.md): keep the scene clear, group secondary controls in one collapsible panel, and add a trend chart only when it answers a question the live value cannot.
- Custom desktop data and control panels fold to compact show buttons; the camera insets follow the folded width or height. They stay inside the shared fading HUD layer, so the four-second auto-fade still hides them and keyboard focus keeps them visible. Each live scene now has its own interface shape instead of one copied telemetry/controls/transport skeleton. No live scene carries a default six-second sparkline any more.
- Scene events can speak through short synthesized world sounds: traffic horns, a water splash on ripple drops, and orbit launches and impacts. They are causal, rate limited where they repeat quickly, and stay silent until audio has started. Lorenz and Flocking stay quiet apart from their ambient beds; the busy wing and startle cues were removed because they read as unwanted buzz.
- Listing cards use a captured frame of the simulation, lazy-loaded, with a token-drawn fallback while it loads or when it is missing. The screenshot is part of the card, not a decorative image beside it. The card arrow is only the open action.
- Small screens are the same page, not a reduced copy: compact edge keys, a bottom action or readout strip, and a controls sheet or inline panel where the scene needs one, plus the same theme and info controls. The default interface keeps one bottom tray and its parameter sheet; bespoke interfaces own their phone layout. Every card keeps a 12 px gap from its neighbour and a 16 px page gutter; nothing touches the viewport edge.
- The stage bar h1 is the title that must stay whole at 320 px. The category crumb above it can truncate; the back key and the category page carry the full name.

### Simulation-specific interfaces

The page is not one fixed template. The shared frame stays consistent: the stage bar with back, category and title, sound, theme, quality, fullscreen and info, the previous and next keys, the theme tokens, accessibility, reduced motion, performance limits and the about/assumptions text. Inside that frame, each simulation decides how its experiment is played and explained:

The six live scenes each have their own layout signature:

- Lorenz attractor: one bottom flight strip holds transport, live spread, regime and flow speed; a Tune button opens a wide pull-up deck of sliders and presets.
- Flocking: a left rules rail holds weights, pointer mode, presets and transport; a right order compass shows a radial order dial, spread, birds and Startle. On a phone the dial sits top-left and the actions sit in a bottom strip.
- Ripple tank: a bottom lab bench exposes transport, source, barrier, presets and the three sliders in one surface; a right vertical energy gauge folds to its edge. On a phone a compact right-edge gauge sits beside the bottom strip.
- Phantom traffic jam: a compact bottom dashboard holds transport, Brake a car, the live speed, speed bar and slow/car counts with a data fold; a top-right Road rules panel opens only when asked. The phone shows a top-left speed board plus the bottom strip.
- Orbit sandbox: a left mission tape holds flight telemetry; a bottom launch rail holds transport, presets, Launch and the speed and direction sliders. The phone uses a top-left mission tape and the bottom launch strip.
- Zipper merge: a collapsible road-report ticker sits under the stage bar and expands to the full report; one bottom road console holds transport, Wave one in and Settings. Road controls groups scenarios, sliders and Take turns in a collapsible right panel; the phone folds the report into the bottom strip and opens Road settings in a sheet.

- Direct manipulation on the stage: tap to add a wedge, drag a gate open, click to break or release something, draw on the canvas, poke the model. Pointer events already reach the simulation through `instance.pointer`.
- Its own controls: in-world handles, context actions, custom panels, presets and story prompts, not only the generated sliders and switches.
- Explanatory UI inside the stage: speech bubbles and callouts, guided steps, live readouts, counters and small data panels arranged for the story and readable on a phone. Charts are optional and only stay when they answer a question the live values do not.
- Its own mobile layout: the interface reflows for small screens, keeps core actions reachable with 44 px targets and never covers the subject. The shared bar and edge keys stay; the content area is free.

Every bespoke piece still uses design tokens and shared shadcn primitives where they fit, follows light and dark, works by keyboard and screen reader, and stays inside the performance budget. The generated `ControlSpec` dock remains the default when a scene is mostly parameter tuning.

### Adding a bespoke interface

Add an optional `ui.tsx` to the simulation folder and default-export a React component typed `SimUiComponent`. The registry discovers it lazily like `index.ts`, so it loads only on that simulation route and never touches the app shell. When `ui.tsx` exists it replaces the generated dock, phone tray, transport, presets dialog and hint. The shared stage bar, previous/next keys, info dialog, theme and loading/error states stay.

`ui.tsx` receives `SimUiProps`:

- `meta`, `controls`, `presets`, `params`, `setParam` and `applyPreset` for the scene's own controls and preset handling.
- `playing`, `play`, `pause`, `togglePlay` and `reset` for playback. Under reduced motion the scene starts paused, so a bespoke interface must show a visible Play/Pause control.
- `action(id, payload?)` forwards to `instance.action?.(id, payload)` for direct commands such as add wedge, open gate, brake or break. `read()` returns the latest snapshot from `instance.read?.()`. `useSimulationReadout(read, { hz })` polls it for live numbers and speech bubbles without re-rendering every frame.
- `theme`, `tier` and `reportInsets(partial)`. The last replaces the extra space the custom UI reserves at the stage edges; the playground adds it to the measured shared bar so the camera inset keeps the subject clear.

The custom component lives inside the same fading HUD layer as the default controls, so pointer movement reveals it, `H` hides it and keyboard focus inside it keeps it visible. It is mounted on a pointer-pass-through layer; interactive parts set `pointer-events-auto`. It must reflow on phones with 44 px touch targets, use tokens and shared shadcn primitives where they fit, keep keyboard and screen reader access, and stay inside the 60 KB simulation budget together with `index.ts`.

`ui.tsx` is optional and folder-local. Adding or changing it still never edits a shared file.

## Design rules

These are the decisions the interface is held to. The source tests and browser tests guard the sharp edges.

- Radius: 12 px for controls, 16 px for surfaces, 8 px for menu rows. A rectangular button never becomes a pill. The edge navigation keys are the one exception: they are small canvas chips and read as a pill on purpose. Other pills are reserved for shapes where the pill is the control, such as the switch and the slider thumb. The play button is a rectangular key, not a circle.
- Focus is a 2 px outline in the violet focus colour, tight to the border. No Tailwind `ring-*` focus and no offset that can land on a neighbouring label. The compact number box replaces its border on focus instead of drawing outside it. A source test enforces the shared outline on Button, Input, Select, Switch, Slider and Badge.
- Borders are 1 px theme borders. No decorative corner brackets, no border plus a ring saying the same thing, and no extra panel around a panel. Controls use the shared Button, Input, Select, Switch and Slider in the header, the HUD and the style guide. Header nav items and footer links use the shared NavItem and TextLink; the current header item is a soft accent tint with a hairline border, not an inset underline.
- One flat stage bar holds the back key, title, summary and system keys; previous and next are edge chips below it. The default interface has one transport, one parameter dock and one phone tray; a bespoke interface replaces those with its own layout. The info is one dialog or bottom sheet. The old title card plus system strip, the side drawer and the stage footer are gone. Elements keep a 12 px minimum gap at the HUD edges; the side gutter is 16 px on small screens and 24 px above 640 px.
- The simulation page follows the light and dark choice end to end: canvas, HUD, menus, dialogs and transport. A simulation that needs different blending or colour treatment implements `setTheme` and reads the tokens again.
- Sliders align the number box with the slider track, with the unit inside the box, min and max helper text below and a 44 px target. Labels stay above the row. The compact box turns its own border violet on focus so the focus never overlays the track or the label.
- Tooltips are the shadcn Tooltip only, with a `kbd` shortcut when one exists. Icon-only buttons carry an `aria-label`; there are no native `title` attributes.
- Small screens show the stage bar, the compact edge keys and one bottom tray; the tray opens the parameter sheet. The hint and the side dock are desktop only. Nothing except the wheel gate blocks the page scroll.
- The primary navigation is one floating bar below 768 px: a 16 px glass surface with 44 px items, labels and a 12 px active indicator, not a pill. The indicator moves with a transform, and reduced motion removes the transition. The bar sits above the safe-area inset and the footer keeps clear of it.
- The style guide is the source of truth. A control, nav item, text link, status card, stage bar, edge key, tray or HUD piece changes in the shared component first, then the guide and every page use it. The card arrow is reserved for a card's open action; other buttons use text only.
- Loading, failure and empty states use the shared StatusCard. The card arrow, the status card and the navigation pieces are shown in the guide and used by the app.

## Styling and components

Tailwind CSS v4 and shadcn/ui do the ordinary UI. Tailwind generates only the classes the app uses, with no runtime. shadcn copies its accessible components into `src/components/ui`, built on Radix primitives, so we own and restyle them instead of importing a component kit. Use a shadcn component before writing one, and add a component only when a step needs it.

Colours, type, radii and easing live in `src/index.css` as CSS variables mapped to Tailwind's theme. Dark is the default, applied with the `dark` class on `<html>` before first paint. No raw colour value belongs anywhere else under `src`, including inside an arbitrary value or an inline style; only `var(--token)` and `color-mix()` over tokens are allowed. A test enforces that. The 3D canvas is separate: the engine reads tokens, not Tailwind classes.

## Performance budget

Hard limits, not goals, because the audience includes mid-range phones on slow networks.

- App shell JavaScript: at most 150 KB gzipped.
- three.js: at most 140 KB gzipped, loaded only when a 3D view mounts.
- Each simulation: at most 60 KB gzipped, loaded only when opened. The scene chunk (`index.ts`) and optional interface chunk (`ui.tsx`) count together.
- Rendered pixels: at most 2.5 million on any screen; a 4K monitor renders lower and scales up.
- Frame rate: aim for 60, never accept under 30.
- Per scene: under 100 draw calls, under 150,000 triangles, no shadows by default, no image textures where a shader will do.

The quality governor watches average frame time over 30 frames. A slow average steps down to the next tier that actually changes the render: pixel ratio first (1.75, 1.25, 1.0, 0.75), then particle count, then optional effects such as bloom. A fast average steps up one nominal tier, even where the pixel budget makes two tiers render alike, so a capped screen still returns to high. Steps up wait at least ten seconds, so the scene does not oscillate.

Everything pauses when the tab is hidden or the canvas is off screen. Under `prefers-reduced-motion` a simulation starts paused with a visible play button. A lost WebGL context shows a calm message and a reload button, never a blank canvas.

The home page paints text and a CSS poster first; the 3D hero starts after first paint in `requestIdleCallback`, so it never delays reading. A bundle budget check fails `pnpm check` when the shell or a simulation chunk goes over its limit. GitHub Actions runs the check and the browser tests on pull requests.

## Folder structure

```
src/
  index.css     theme tokens, Tailwind base, shadcn variables
  components/   shadcn/ui components we own and restyle
  engine/       host, render loop, quality governor, camera insets, audio
  playground/   stage, stage bar, edge keys, HUD, parameter dock, phone tray, overlays
  ui/           shared React components such as NumberSlider and media hooks
  pages/        route components
  catalogue/    shared cards, counts, tone mapping and the explore filter
  design/       colour role names used by the style guide
  content/      registry, which discovers simulations with import.meta.glob
  categories/   one small file per category
  simulations/<category>/<simulation>/
    meta.ts       slug, title, summary, difficulty, controls, ambient profile
    index.ts      the scene, created by the engine
    ui.tsx        optional bespoke interface, loaded lazily
    model.ts      pure logic, no three.js
    index.test.ts
```

Metadata is eager so listing pages render without loading three.js; the implementation is lazy and loads only when a simulation opens. Adding a simulation never edits a shared file, so contributors do not conflict.

A validation test checks everything discovered: folder slug matches declared slug, category exists, required fields are present, controls are well formed, presets name known controls with valid values, slugs are unique. It passes with zero simulations.

Rules that keep contributions reviewable:

- Anything pure lives in `model.ts`, with tests first.
- `index.ts` imports only what it uses from `three` and `three/addons`.
- Colour, spacing, radii and motion come from tokens; no raw colour outside `src/index.css`, including in arbitrary values or inline styles.
- A simulation shares the stage frame and tokens, but owns the experience inside it. Simple scenes declare controls and let the playground render; bespoke scenes ship their own interface through the optional `ui.tsx`.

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
  action?(id: string, payload?: unknown): void; // commands from ui.tsx
  read?(): SimulationRead; // latest numbers, flags or short strings for ui.tsx
  dispose(): void;
}
```

The full prop list for an optional `ui.tsx` is `SimUiProps` in `src/engine/contract.ts`.

`SimContext` gives the scene, camera, renderer, a seeded random function, the current quality tier, the page theme and the canvas size. A simulation never creates a renderer or canvas and never reads the clock. Reading design tokens in `create()` and in `setTheme()` with `getComputedStyle` is the only DOM touch allowed; do not query the DOM in `update`, `pointer` or `resize`. `setTheme()` is how a scene follows the light and dark switch without a reload. Time arrives as fixed steps with seeded randomness, so tests and screenshots are repeatable. `dispose()` releases geometries, materials and textures; the engine does not guess.

`energy()` is optional. When present, the engine reads it every few frames while the scene runs and maps it to ambient intensity: a faster simulation sounds busier.

## Sound

Sound is synthesized, not downloaded, so there are no audio files to license. One `AudioContext` is shared by the whole app and is created inside the first user gesture that asks for sound, because browsers block audio before one. The mute choice is stored under `twirlab-mute`; the sound control and the M key share it.

Every page has UI sound effects. One delegated listener maps internal buttons, cards, links, chips, switches and dialog triggers to short cues: tap for buttons, a rising nav chime for same-site links, toggle for theme and switch keys, and reset for the transport reset key. Links to another origin, such as the footer GitHub link and the contributor guide, are silent so leaving the site never gets game feedback. The sound control has its own toggle cue in both directions and is skipped by the delegated listener. The shell carries the shared audio context, effects bus and cue mapping; the ambient graph and voices stay behind the simulation route.

Only simulation pages have an ambient bed, and it is chosen to match the scene: space for the Lorenz attractor and Orbit sandbox, swarm for Flocking, water for Ripple tank and wind for Phantom traffic jam and Zipper merge (plus electric for later scenes). Each profile is built from filtered noise, slow modulation and a few oscillators. Space is a low drone with audible 220 Hz and 330 Hz overtones, swarm adds soft mid tones under the wing rustle, and water adds a low triangle under the swell. Every profile carries content above 200 Hz so laptop speakers reproduce it. The stage sets the profile when the simulation mounts; the first gesture on the stage starts it, and pausing or leaving the stage fades it out. The context stays alive for the next page.

The engine maps `energy()` to filter cutoff and level with smooth ramps. Ambient is on by default at about minus 14 dB, so it sits quietly under the scene without disappearing on laptop speakers.

Interaction sounds (tap, nav, toggle, reset) are small parameter objects rendered to samples by a pure function, so tests check duration, peak level, silent ends, DC offset and loudness without a browser. They play through a separate effect gain. Everything here is generated; third-party audio, if it is ever added, must be CC0 or CC-BY and listed in `ATTRIBUTION.md`.

Simulations can also emit causal world-event sounds through `playWorldSfx` from `src/engine/audio/context.ts`. The horn, splash, launch and impact voices are rendered the same pure way and play on the effect bus: Phantom traffic jam and Zipper merge horns, Ripple tank drops as a noise-led splash, and Orbit sandbox launches and impacts. Unlike interaction cues, a world sound never creates the AudioContext: it stays silent until a visitor gesture has started audio, so automatic events cannot break the autoplay rule. Lorenz and Flocking have no world sound events.

## Deliberately left out

This phase is a static site: no backend, accounts, payments, tracking or premium tier. There is no sign-in or profile yet. Video export, side-by-side compare, embeds and internationalisation are also out for now.

None of that is blocked. Simulation code sits behind one interface, and the engine has a single place to swap in three's `WebGPURenderer` later. Embeds, when they come, will size from their container rather than the window.

Accessibility is not optional: visible focus, 44 px touch targets, real headings, and colour never as the only signal. The engine handles reduced motion, not each simulation.
