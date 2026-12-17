# Twirlab

A free, open source library of interactive 3D simulations that feel like toys you can play with.
Pick a category, open a scene, move the pointer, drag the sliders, and watch the system respond.
Every simulation explains what it shows and how it works underneath.

Made for phones as much as for desktops, and built in the open.

## What is planned

Eight categories, one or two simulations each:

- **Chaos**: Lorenz attractor, double pendulum
- **Life and swarms**: 3D flocking, slime mold
- **Waves and light**: ripple tank, double slit
- **Gravity and space**: orbit sandbox, black hole lensing
- **Fluids and particles**: curl-noise smoke, sand pour
- **Electricity and magnetism**: charged particles, field lines
- **Crowds and traffic**: phantom traffic jam, zipper merge, evacuation
- **Math and probability**: Galton board, 3D random walks

Six are live: the Lorenz attractor, 3D flocking, the ripple tank, Phantom traffic jam,
Orbit sandbox and Zipper merge. More are on the way. Each live scene has its own interface
and direct manipulation rather than one shared panel template, and each is a small,
self-contained folder, so adding another is easy.

## Run it locally

```bash
pnpm install
pnpm dev      # http://localhost:5173
pnpm format   # write Prettier formatting
pnpm check    # format check, lint, typecheck, unit tests, build and bundle budgets
```

`pnpm check` is the full gate; run it before opening a pull request.

Browser tests use Playwright and are a separate command:

```bash
pnpm exec playwright install chromium   # once
pnpm test:e2e
```

On a machine with a system Chromium, skip the install and point at it:

```bash
PW_CHROMIUM=/usr/bin/chromium pnpm test:e2e
```

GitHub Actions runs `pnpm check` and the browser tests on every pull request.

How the app is put together, the layout rules, the performance budget and the simulation
contract: [docs/architecture.md](docs/architecture.md).

## Contributing

Contributions are very welcome, and the structure is designed for them: one folder per
simulation, no shared file to edit, no conflicts.

- [CONTRIBUTING.md](CONTRIBUTING.md): set up, the quality bar and how pull requests work.
- [docs/adding-a-simulation.md](docs/adding-a-simulation.md): the whole path from one
  `pnpm new:simulation` command to a merged scene.
- [docs/adding-a-category.md](docs/adding-a-category.md): what a new category file needs.

To suggest something first, open an issue with the "Propose a simulation" or "Propose a
category" template.

## License

MIT. See [LICENSE](LICENSE).
