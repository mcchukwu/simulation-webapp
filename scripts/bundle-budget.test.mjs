import { describe, expect, it } from 'vitest';
import {
  SHELL_BUDGET_KB,
  SIMULATION_BUDGET_KB,
  budgetReport,
  classifyManifest,
  gzipFileSizes,
} from './bundle-budget.mjs';

const manifest = {
  'index.html': {
    file: 'assets/index.js',
    isEntry: true,
    imports: ['_vendor.js'],
    dynamicImports: ['src/simulations/chaos/lorenz/index.ts', 'src/pages/Simulation.tsx'],
  },
  '_vendor.js': { file: 'assets/vendor.js', imports: ['_shared.js'] },
  '_shared.js': { file: 'assets/shared.js' },
  'src/pages/Simulation.tsx': { file: 'assets/simulation.js', isDynamicEntry: true },
  'src/simulations/chaos/lorenz/index.ts': {
    file: 'assets/lorenz.js',
    isDynamicEntry: true,
  },
  'src/simulations/chaos/lorenz/ui.tsx': {
    file: 'assets/lorenz-ui.js',
    isDynamicEntry: true,
  },
  'src/simulations/waves-and-light/ripple-tank/index.ts': {
    file: 'assets/ripple-tank.js',
    isDynamicEntry: true,
  },
};

function sizes(entries) {
  const map = new Map(Object.entries(entries));
  return (file) => {
    const value = map.get(file);
    if (value === undefined) throw new Error(`no size for ${file}`);
    return value;
  };
}

describe('bundle budgets', () => {
  it('adds the entry and its static imports to the shell, not dynamic imports', () => {
    const classified = classifyManifest(manifest);
    expect(classified.shellFiles).toEqual([
      'assets/index.js',
      'assets/vendor.js',
      'assets/shared.js',
    ]);
    expect(classified.simulations).toEqual([
      {
        source: 'src/simulations/chaos/lorenz/index.ts',
        files: [
          { source: 'src/simulations/chaos/lorenz/index.ts', file: 'assets/lorenz.js' },
          { source: 'src/simulations/chaos/lorenz/ui.tsx', file: 'assets/lorenz-ui.js' },
        ],
      },
      {
        source: 'src/simulations/waves-and-light/ripple-tank/index.ts',
        files: [
          {
            source: 'src/simulations/waves-and-light/ripple-tank/index.ts',
            file: 'assets/ripple-tank.js',
          },
        ],
      },
    ]);
  });

  it('passes when the shell and every simulation are inside the budgets', () => {
    const report = budgetReport(
      manifest,
      sizes({
        'assets/index.js': 50_000,
        'assets/vendor.js': 40_000,
        'assets/shared.js': 10_000,
        'assets/lorenz.js': 2_000,
        'assets/lorenz-ui.js': 3_000,
        'assets/ripple-tank.js': 5_000,
      }),
    );

    expect(report.shell).toMatchObject({ bytes: 100_000, budgetKb: SHELL_BUDGET_KB, ok: true });
    expect(report.simulations).toHaveLength(2);
    expect(report.simulations[0]).toMatchObject({ bytes: 5_000, ok: true });
    expect(report.simulations.every((simulation) => simulation.ok)).toBe(true);
    expect(report.violations).toEqual([]);
  });

  it('accepts a shell exactly on the budget and rejects one byte over', () => {
    const atLimit = budgetReport(
      manifest,
      sizes({
        'assets/index.js': SHELL_BUDGET_KB * 1000,
        'assets/vendor.js': 0,
        'assets/shared.js': 0,
        'assets/lorenz.js': 1,
        'assets/lorenz-ui.js': 0,
        'assets/ripple-tank.js': 1,
      }),
    );
    expect(atLimit.violations).toEqual([]);

    const over = budgetReport(
      manifest,
      sizes({
        'assets/index.js': SHELL_BUDGET_KB * 1000 + 1,
        'assets/vendor.js': 0,
        'assets/shared.js': 0,
        'assets/lorenz.js': 1,
        'assets/lorenz-ui.js': 0,
        'assets/ripple-tank.js': 1,
      }),
    );
    expect(over.shell.ok).toBe(false);
    expect(over.violations).toEqual([expect.stringContaining('app shell')]);
  });

  it('rejects a simulation chunk over 60 KB gzipped and names its source', () => {
    const report = budgetReport(
      manifest,
      sizes({
        'assets/index.js': 100_000,
        'assets/vendor.js': 0,
        'assets/shared.js': 0,
        'assets/lorenz.js': 1,
        'assets/lorenz-ui.js': 0,
        'assets/ripple-tank.js': SIMULATION_BUDGET_KB * 1000 + 1,
      }),
    );

    expect(report.shell.ok).toBe(true);
    expect(report.simulations.map((simulation) => simulation.ok)).toEqual([true, false]);
    expect(report.violations).toEqual([
      expect.stringContaining('src/simulations/waves-and-light/ripple-tank/index.ts'),
    ]);
  });

  it('counts a simulation UI chunk together with its scene chunk', () => {
    const report = budgetReport(
      manifest,
      sizes({
        'assets/index.js': 1,
        'assets/vendor.js': 1,
        'assets/shared.js': 1,
        'assets/lorenz.js': 40_000,
        'assets/lorenz-ui.js': 30_000,
        'assets/ripple-tank.js': 1,
      }),
    );

    expect(report.simulations[0]).toMatchObject({ bytes: 70_000, ok: false });
    expect(report.violations).toEqual([
      expect.stringContaining('src/simulations/chaos/lorenz/index.ts'),
    ]);
  });

  it('does not count a shared lazy route against the simulation budget', () => {
    const report = budgetReport(
      manifest,
      sizes({
        'assets/index.js': 1,
        'assets/vendor.js': 1,
        'assets/shared.js': 1,
        'assets/lorenz.js': 1,
        'assets/lorenz-ui.js': 0,
        'assets/ripple-tank.js': 1,
      }),
    );
    expect(report.simulations.map((simulation) => simulation.source)).not.toContain(
      'src/pages/Simulation.tsx',
    );
  });

  it('fails clearly when the manifest has no entry chunk', () => {
    expect(() => classifyManifest({ '_shared.js': { file: 'assets/shared.js' } })).toThrow(/entry/);
  });

  it('measures real files with gzip', () => {
    const sizesForFiles = gzipFileSizes({
      readFile: () => Buffer.from('a'.repeat(200)),
    });
    expect(sizesForFiles('any.js')).toBeLessThan(200);
    expect(sizesForFiles('any.js')).toBeGreaterThan(0);
  });
});
