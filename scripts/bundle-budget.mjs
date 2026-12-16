import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

export const SHELL_BUDGET_KB = 150;
export const SIMULATION_BUDGET_KB = 60;
const KB = 1000;

const SIMULATION_SOURCE = /^src\/simulations\/([^/]+\/[^/]+)\/(index\.ts|ui\.tsx)$/;

export function classifyManifest(manifest) {
  const entry = Object.keys(manifest).find((source) => manifest[source]?.isEntry === true);
  if (!entry) {
    throw new Error('manifest has no entry chunk');
  }

  const shellFiles = new Set();
  function addImports(source) {
    const chunk = manifest[source];
    if (!chunk?.file || shellFiles.has(chunk.file)) return;
    shellFiles.add(chunk.file);
    for (const imported of chunk.imports ?? []) addImports(imported);
  }
  addImports(entry);

  const groups = new Map();
  for (const [source, chunk] of Object.entries(manifest)) {
    if (chunk?.isDynamicEntry !== true) continue;
    const match = SIMULATION_SOURCE.exec(source);
    if (!match) continue;
    const folder = match[1];
    const group = groups.get(folder);
    if (group) {
      group.files.push({ source, file: chunk.file });
    } else {
      groups.set(folder, {
        source: `src/simulations/${folder}/index.ts`,
        files: [{ source, file: chunk.file }],
      });
    }
  }

  return { shellFiles: [...shellFiles], simulations: [...groups.values()] };
}

function budgetItem(bytes, budgetKb) {
  return { bytes, kb: bytes / KB, budgetKb, ok: bytes <= budgetKb * KB };
}

export function budgetReport(manifest, gzipSize) {
  const { shellFiles, simulations } = classifyManifest(manifest);
  const shellBytes = shellFiles.reduce((total, file) => total + gzipSize(file), 0);
  const shell = budgetItem(shellBytes, SHELL_BUDGET_KB);
  const simulationItems = simulations.map(({ source, files }) => ({
    source,
    files,
    ...budgetItem(
      files.reduce((total, file) => total + gzipSize(file.file), 0),
      SIMULATION_BUDGET_KB,
    ),
  }));

  const violations = [];
  if (!shell.ok) {
    violations.push(`app shell ${shell.kb.toFixed(2)} kB exceeds ${SHELL_BUDGET_KB} kB`);
  }
  for (const simulation of simulationItems) {
    if (!simulation.ok) {
      violations.push(
        `${simulation.source} ${simulation.kb.toFixed(2)} kB exceeds ${SIMULATION_BUDGET_KB} kB`,
      );
    }
  }

  return { shell, simulations: simulationItems, violations };
}

export function gzipFileSizes({ readFile }) {
  return (file) => gzipSync(readFile(file), { level: 9 }).length;
}

function main() {
  const distDir = resolve(process.argv[2] ?? 'dist');
  const manifestPath = join(distDir, '.vite', 'manifest.json');
  if (!existsSync(manifestPath)) {
    console.error('No build manifest found. Run the build with --manifest first.');
    process.exitCode = 1;
    return;
  }

  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const sizes = gzipFileSizes({
    readFile: (file) => readFileSync(join(distDir, file)),
  });
  const report = budgetReport(manifest, sizes);

  const status = (item) => `${item.kb.toFixed(2)} kB / ${item.budgetKb} kB`;
  console.log(`App shell: ${status(report.shell)}${report.shell.ok ? '' : ' over budget'}`);
  for (const simulation of report.simulations) {
    console.log(
      `${simulation.source}: ${status(simulation)}${simulation.ok ? '' : ' over budget'}`,
    );
  }

  if (report.violations.length > 0) {
    for (const violation of report.violations) console.error(`Bundle budget failed: ${violation}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
