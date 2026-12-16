# Contributing

Thanks for wanting to help. This project is a free library of interactive 3D simulations that should feel like a small game: you open one and it is already moving, you touch it and it answers.

## Status

The catalogue, registry, validation, scaffold and full stage are in place. `/sim/<slug>` mounts the simulation with its generated dock, presets, keyboard support and ambient sound, or with its own optional `ui.tsx` interface inside the shared stage frame. The quality bar below is the contract your simulation must meet.

## What we would love

- New simulations. This is the best way to help, and the guide is short: [adding a simulation](docs/adding-a-simulation.md).
- New categories, when a simulation does not fit any existing one: [adding a category](docs/adding-a-category.md).
- Bug reports, especially a phone or browser where something looks wrong or runs slowly.
- Clearer explanations, fixes to the science, better wording.

## What we will probably say no to

- Anything that needs a server, an account or a payment to work.
- Large downloads. Simulations are small on purpose; the budgets are below.
- Simulations that present invented physics as fact. Illustrative units are fine if the info text says so.
- Assets with unclear licenses.

## Set up

```bash
git clone <your fork>
cd twirlab
pnpm install
pnpm dev          # prints the local URL, usually http://localhost:5173
pnpm check        # format, lint, typecheck, tests, build and budgets; run this before every pull request
```

You need Node 22.12 or newer and pnpm. New files are not formatted automatically; run
`pnpm format` before `pnpm check` (or whenever `check` stops at formatting).

Browser tests are a separate command, because they need a browser:

```bash
pnpm exec playwright install chromium   # once
pnpm test:e2e
```

On a machine with a system Chromium, skip the install and point at it:

```bash
PW_CHROMIUM=/usr/bin/chromium pnpm test:e2e
```

New simulations come from a scaffold, so you rarely create files by hand:

```bash
pnpm new:simulation <category-slug> <simulation-slug> "Readable Title"
```

The full walkthrough is in [adding a simulation](docs/adding-a-simulation.md).

## The quality bar

A simulation is ready for review when:

- it is already moving when the page opens (unless the visitor prefers reduced motion) and responds to touch or mouse;
- it aims for 60 frames per second on a mid-range phone, and the quality tiers let weaker devices drop gracefully without breaking;
- its logic is separate from the drawing and has tests based on known physics or maths, not on the code's own output;
- every control has a label, limits and a sensible default, and works by keyboard; bespoke interfaces keep 44 px touch targets, reflow on phones and stay reachable by keyboard and screen reader;
- the info text says what it shows and what it assumes;
- it stays within the budgets: at most 60 KB gzipped for the simulation chunk, under 100 draw calls, under 150,000 triangles, no shadows unless there is a good reason;
- any sound file or texture is CC0 or CC-BY and listed in `ATTRIBUTION.md`. Synthesized ambient sound needs no files.

## Pull requests

- One simulation, or one category together with its first simulation, per pull request, so review stays easy.
- Fill in the template. Add a short screen recording or screenshots at phone and desktop width.
- `pnpm check` must pass. Run the browser tests too if your change touches layout or the simulation page. GitHub Actions runs both on every pull request.
- Use clear commit messages in the form `feat(sim): add double pendulum`.
- By contributing you agree your work is released under the MIT license.

Be kind in issues and reviews. We are all learning, and a good simulation can come from a first-time contributor.
