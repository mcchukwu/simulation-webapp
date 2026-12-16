# Notes for coding agents

For any agent working on this repo. Read it before changing code.

## Stack

Vite, React 19, TypeScript, plain three.js (never React Three Fiber), Tailwind CSS v4, shadcn/ui, pnpm.
Tests: Vitest for logic, Playwright for the browser. Lint: oxlint.

## Layout

```
src/categories/<category-slug>.ts                  one file per category
src/simulations/<category-slug>/<simulation-slug>/ meta.ts, index.ts, model.ts, index.test.ts, optional ui.tsx
src/engine/, src/playground/                       loop, quality, view insets, stage HUD and overlays
src/index.css, src/components/ui/                  theme tokens and shadcn components
```

The registry finds simulations with `import.meta.glob`. Adding one must never edit a shared file.

## Commands

```bash
pnpm dev            # local server
pnpm check          # format, lint, typecheck, test, build
pnpm test:e2e       # browser tests; set PW_CHROMIUM or run playwright install
pnpm lint
pnpm build
pnpm test
```

## Rules

- Colour, spacing, radii and motion come from tokens in `src/index.css`. No raw colour under `src`, including inside arbitrary values or inline styles: only `var(--token)` and `color-mix()` over tokens. A test enforces this. Use the shared controls, nav links, stage bar, edge keys and page theme everywhere; the style guide is the source. The simulation route is the whole viewport: no site header or footer.
- Any logic that can be pure lives in `model.ts`, with tests first. Never weaken or delete a test to get green. Simulation pages share the stage frame (title, sound, theme, previous/next) and tokens, not one fixed layout: direct manipulation, bespoke controls, callouts, speech bubbles, graphs and readouts are allowed when they serve the experiment and stay mobile responsive.
- Commit small and focused, in the `type(scope): message` style (`feat(engine):`, `fix(hud):`, `docs:`).
- Import only what you use from `three` and `three/addons`. Stay inside the performance budget.
- No backend, no accounts, no tracking. Do not add a dependency without asking.
- `pnpm check` passes before you claim work is done.
- Architecture, layout rules and the performance budget: `docs/architecture.md`. Contributor guides: `CONTRIBUTING.md`, `docs/adding-a-simulation.md`, `docs/adding-a-category.md`.
