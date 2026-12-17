import { expect, test, type Locator, type Page } from '@playwright/test';
import { stageDebug, waitForStageReady } from './support/stage';

test.describe.configure({ timeout: 120_000 });

interface RippleSnapshot {
  drops: number;
  energy: number;
  grid: number;
  box: { left: number; top: number; right: number; bottom: number };
}

type RippleWindow = Window & { __rippleTank?: { snapshot(): RippleSnapshot } };

async function snapshot(page: Page): Promise<RippleSnapshot> {
  return page.evaluate(() => (window as unknown as RippleWindow).__rippleTank!.snapshot());
}

async function revealHud(page: Page): Promise<void> {
  const hud = page.locator('[data-hud-visible]');
  await page.mouse.move(1100, 400);
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');
  await page.mouse.move(1104, 404);
}

function presetGroup(page: Page) {
  return page.getByRole('group', { name: 'Presets' });
}

function barrierGroup(scope: Locator) {
  return scope.getByRole('group', { name: 'Barrier' });
}

async function applyPreset(page: Page, name: RegExp): Promise<void> {
  await revealHud(page);
  await presetGroup(page).getByRole('button', { name }).click();
}

test('mounts the ripple tank without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/sim/ripple-tank');
  await expect(page.getByRole('heading', { name: 'Ripple tank' })).toBeVisible();
  await expect(page.locator('[data-slot="stage"]')).toHaveAttribute('data-status', 'ready');

  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  await expect(page.getByText('Loading the simulation...')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('shows a bottom bench, a side gauge and applies the three presets', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/ripple-tank');
  await waitForStageReady(page);
  await revealHud(page);

  const bench = page.locator('[data-slot="tank-bench"]');
  const gauge = page.locator('[data-slot="tank-gauge"]');
  await expect(bench).toBeVisible();
  await expect(gauge).toBeVisible();
  await expect(page.locator('[data-slot="parameter-dock"]')).toHaveCount(0);
  await expect(page.locator('[data-slot="tank-telemetry"]')).toHaveCount(0);
  await expect(page.locator('[data-slot="tank-transport"]')).toHaveCount(0);
  await expect(gauge.getByText('Live tank')).toBeVisible();
  await expect(gauge).toContainText('Hz');
  await expect(gauge).toContainText('%');
  await expect(
    gauge.getByRole('img', { name: /Wave energy over the last six seconds/ }),
  ).toBeVisible();
  await expect(gauge.getByText(/Click the water to drop a stone/)).toBeVisible();

  const speed = bench.getByLabel('Wave speed value');
  const wavelength = bench.getByLabel('Wavelength value');
  const damping = bench.getByLabel('Damping value');
  const source = bench.getByRole('switch', { name: 'Source' });
  const barrier = barrierGroup(bench);
  await expect(speed).toHaveValue('1.5');
  await expect(wavelength).toHaveValue('1.4');
  await expect(damping).toHaveValue('0.1');
  await expect(source).toBeChecked();
  await expect(barrier.getByRole('button', { name: 'Open water' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(barrier.getByRole('button', { name: 'Double slit' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(bench.getByRole('button', { name: 'Drop stone' })).toBeVisible();

  const benchBox = await bench.boundingBox();
  const gaugeBox = await gauge.boundingBox();
  if (!benchBox || !gaugeBox) throw new Error('panel boxes not found');
  expect(gaugeBox.y + gaugeBox.height).toBeLessThan(benchBox.y);
  expect(Math.abs(benchBox.x + benchBox.width / 2 - 640)).toBeLessThanOrEqual(1);
  expect(benchBox.y + benchBox.height).toBeLessThanOrEqual(800 - 12);

  const debug = await stageDebug(page);
  expect(debug.insets.right).toBeGreaterThanOrEqual(gaugeBox.width);
  expect(debug.insets.bottom).toBeGreaterThanOrEqual(benchBox.height);
  const framed = await snapshot(page);
  expect(framed.box.left).toBeGreaterThanOrEqual(debug.insets.left - 0.5);
  expect(framed.box.right).toBeLessThanOrEqual(1280 - debug.insets.right + 0.5);
  expect(framed.box.top).toBeGreaterThanOrEqual(debug.insets.top - 0.5);
  expect(framed.box.bottom).toBeLessThanOrEqual(800 - debug.insets.bottom + 0.5);

  await bench.getByRole('button', { name: 'Drop stone' }).click();
  await expect.poll(async () => (await snapshot(page)).drops).toBe(1);
  await expect(gauge).toContainText(/Frequency/);

  await applyPreset(page, /Double slit/);
  await expect(wavelength).toHaveValue('1.3');
  await expect(damping).toHaveValue('0.08');
  await expect(source).toBeChecked();
  await expect(barrier.getByRole('button', { name: 'Double slit' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect.poll(async () => (await snapshot(page)).drops).toBe(0);

  await applyPreset(page, /Still water/);
  await expect(damping).toHaveValue('0.25');
  await expect(source).not.toBeChecked();
  await expect(barrier.getByRole('button', { name: 'Open water' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await applyPreset(page, /Open water/);
  await expect(damping).toHaveValue('0.12');
  await expect(source).toBeChecked();
  await expect(barrier.getByRole('button', { name: 'Open water' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('follows the theme switch', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/sim/ripple-tank');
  await waitForStageReady(page);
  await expect(page.locator('html')).toHaveClass(/dark/);

  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();

  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
});
