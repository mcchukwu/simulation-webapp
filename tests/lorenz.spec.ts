import { expect, test, type Page } from '@playwright/test';
import { stageDebug, waitForStageReady } from './support/stage';

test.describe.configure({ timeout: 120_000 });

interface LorenzSnapshot {
  spread: number;
  flow: number;
  regime: 'origin' | 'settling' | 'chaos';
  seed: number;
}

type LorenzWindow = Window & { __lorenz?: { snapshot(): LorenzSnapshot } };

async function snapshot(page: Page): Promise<LorenzSnapshot> {
  return page.evaluate(() => (window as unknown as LorenzWindow).__lorenz!.snapshot());
}

async function revealHud(page: Page): Promise<void> {
  const hud = page.locator('[data-hud-visible]');
  await page.mouse.move(1100, 400);
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');
  await page.mouse.move(1104, 404);
}

test('mounts the Lorenz attractor without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/sim/lorenz');
  await expect(page.getByRole('heading', { name: 'Lorenz attractor' })).toBeVisible();
  await waitForStageReady(page);
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByText('Loading the simulation...')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('shows a flight strip, tune deck and applies presets', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/lorenz');
  await waitForStageReady(page);
  await revealHud(page);

  const strip = page.locator('[data-slot="lorenz-strip"]');
  const readout = strip.locator('[data-slot="lorenz-readout"]');
  await expect(strip).toBeVisible();
  await expect(readout).toBeVisible();
  await expect(page.locator('[data-slot="parameter-dock"]')).toHaveCount(0);
  await expect(page.locator('[data-slot="lorenz-telemetry"]')).toHaveCount(0);
  await expect(page.locator('[data-slot="lorenz-transport"]')).toHaveCount(0);
  await expect(readout.getByText('Live flow')).toBeVisible();
  await expect(readout).toContainText('Chaos');
  await expect(readout).toContainText('Flow speed');
  await expect(
    readout.getByRole('img', { name: /Trajectory spread over the last six seconds/ }),
  ).toBeVisible();

  const stripBox = await strip.boundingBox();
  if (!stripBox) throw new Error('flight strip not found');
  expect(Math.abs(stripBox.x + stripBox.width / 2 - 640)).toBeLessThanOrEqual(1);
  expect(stripBox.y + stripBox.height).toBeLessThanOrEqual(800 - 12);

  const debug = await stageDebug(page);
  expect(debug.insets.bottom).toBeGreaterThanOrEqual(stripBox.height);
  expect(debug.insets.left).toBe(0);
  expect(debug.insets.right).toBe(0);

  const tune = page.getByRole('button', { name: 'Tune' });
  await expect(tune).toHaveAttribute('aria-expanded', 'false');
  await tune.click();
  const deck = page.locator('[data-slot="lorenz-tune"]');
  await expect(deck).toBeVisible();
  await expect(deck.getByText(/Change rho past the threshold/)).toBeVisible();
  const sigma = deck.getByLabel('Sigma value');
  const rho = deck.getByLabel('Rho value');
  const beta = deck.getByLabel('Beta value');
  const trail = deck.getByLabel('Trail length value');
  const speed = deck.getByLabel('Speed value');
  await expect(sigma).toHaveValue('10');
  await expect(rho).toHaveValue('28');
  await expect(beta).toHaveValue('2.67');
  await expect(trail).toHaveValue('1800');
  await expect(speed).toHaveValue('1');

  const initial = await snapshot(page);
  expect(initial.regime).toBe('chaos');
  expect(initial.spread).toBeGreaterThan(0);
  expect(initial.seed).toBe(1);

  const presets = deck.getByRole('group', { name: 'Presets' });
  await presets.getByRole('button', { name: 'Settling point' }).click();
  await expect(rho).toHaveValue('0.5');
  await expect(trail).toHaveValue('800');
  await expect.poll(async () => (await snapshot(page)).regime).toBe('origin');
  await expect(readout).toContainText('Origin');

  await presets.getByRole('button', { name: 'Classic' }).click();
  await expect(rho).toHaveValue('28');
  await expect(trail).toHaveValue('1800');
  await expect.poll(async () => (await snapshot(page)).regime).toBe('chaos');

  await presets.getByRole('button', { name: 'Slow trace' }).click();
  await expect(speed).toHaveValue('0.3');
  await expect(trail).toHaveValue('4000');

  await presets.getByRole('button', { name: 'Fast trace' }).click();
  await expect(speed).toHaveValue('4');
  await expect(trail).toHaveValue('1200');

  const reseed = strip.getByRole('button', { name: 'New paths' });
  await reseed.click();
  await expect.poll(async () => (await snapshot(page)).seed).toBe(2);
  await reseed.click();
  await expect.poll(async () => (await snapshot(page)).seed).toBe(3);
  await strip.getByRole('button', { name: 'Reset' }).click();
  await expect.poll(async () => (await snapshot(page)).seed).toBe(1);
});

test('folds data and toggles the tune deck with inset refits', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/lorenz');
  await waitForStageReady(page);
  await revealHud(page);

  const before = await stageDebug(page);
  const readout = page.locator('[data-slot="lorenz-readout"]');
  await readout.getByRole('button', { name: 'Hide data' }).click();
  await expect(readout.getByRole('button', { name: 'Show data' })).toBeVisible();
  await expect(readout.getByRole('img')).toHaveCount(0);
  await expect
    .poll(async () => (await stageDebug(page)).insets.bottom)
    .toBeLessThan(before.insets.bottom - 20);
  await readout.getByRole('button', { name: 'Show data' }).click();
  await expect(
    readout.getByRole('img', { name: /Trajectory spread over the last six seconds/ }),
  ).toBeVisible();
  await expect
    .poll(async () => (await stageDebug(page)).insets.bottom)
    .toBeGreaterThanOrEqual(before.insets.bottom - 1);

  const tune = page.getByRole('button', { name: 'Tune' });
  await tune.click();
  const deck = page.locator('[data-slot="lorenz-tune"]');
  await expect(deck).toBeVisible();
  await expect
    .poll(async () => (await stageDebug(page)).insets.bottom)
    .toBeGreaterThan(before.insets.bottom + 100);
  await tune.click();
  await expect(deck).toHaveCount(0);
  await expect
    .poll(async () => (await stageDebug(page)).insets.bottom)
    .toBeLessThanOrEqual(before.insets.bottom + 1);
});
