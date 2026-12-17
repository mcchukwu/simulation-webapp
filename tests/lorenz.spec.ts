import { expect, test, type Page } from '@playwright/test';
import { stageDebug, waitForStageReady } from './support/stage';

test.describe.configure({ timeout: 120_000 });

interface LorenzSnapshot {
  spread: number;
  flow: number;
  regime: 'origin' | 'settling' | 'chaos';
  wings: number;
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

test('shows live telemetry, controls, transport and applies presets', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/lorenz');
  await waitForStageReady(page);
  await revealHud(page);

  const telemetry = page.locator('[data-slot="lorenz-telemetry"]');
  const dock = page.locator('[data-slot="parameter-dock"]');
  const transport = page.locator('[data-slot="lorenz-transport"]');
  await expect(telemetry).toBeVisible();
  await expect(dock).toBeVisible();
  await expect(transport).toBeVisible();
  await expect(telemetry.getByText('Live flow')).toBeVisible();
  await expect(telemetry).toContainText('Chaos');
  await expect(telemetry).toContainText('Flow speed');
  await expect(
    telemetry.getByRole('img', { name: /Trajectory spread over the last six seconds/ }),
  ).toBeVisible();
  await expect(telemetry.getByText(/Change rho past the threshold/)).toBeVisible();

  const sigma = dock.getByLabel('Sigma value');
  const rho = dock.getByLabel('Rho value');
  const beta = dock.getByLabel('Beta value');
  const trail = dock.getByLabel('Trail length value');
  const speed = dock.getByLabel('Speed value');
  await expect(sigma).toHaveValue('10');
  await expect(rho).toHaveValue('28');
  await expect(beta).toHaveValue('2.67');
  await expect(trail).toHaveValue('1800');
  await expect(speed).toHaveValue('1');

  const telemetryBox = await telemetry.boundingBox();
  const dockBox = await dock.boundingBox();
  const transportBox = await transport.boundingBox();
  if (!telemetryBox || !dockBox || !transportBox) throw new Error('panel boxes not found');
  expect(telemetryBox.x + telemetryBox.width).toBeLessThan(dockBox.x);
  expect(telemetryBox.x + telemetryBox.width).toBeLessThan(transportBox.x);
  expect(transportBox.x + transportBox.width).toBeLessThan(dockBox.x);
  expect(telemetryBox.y + telemetryBox.height).toBeLessThanOrEqual(785);
  expect(dockBox.y + dockBox.height).toBeLessThanOrEqual(785);

  const debug = await stageDebug(page);
  expect(debug.insets.left).toBeGreaterThanOrEqual(telemetryBox.width);
  expect(debug.insets.right).toBeGreaterThanOrEqual(dockBox.width);
  expect(debug.insets.bottom).toBeGreaterThanOrEqual(transportBox.height);

  const initial = await snapshot(page);
  expect(initial.regime).toBe('chaos');
  expect(initial.spread).toBeGreaterThan(0);
  expect(initial.seed).toBe(1);

  const presets = dock.getByRole('group', { name: 'Presets' });
  await presets.getByRole('button', { name: 'Settling point' }).click();
  await expect(rho).toHaveValue('0.5');
  await expect(trail).toHaveValue('800');
  await expect.poll(async () => (await snapshot(page)).regime).toBe('origin');
  await expect(telemetry).toContainText('Origin');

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

  const reseed = transport.getByRole('button', { name: 'New paths' });
  await reseed.click();
  await expect.poll(async () => (await snapshot(page)).seed).toBe(2);
  await reseed.click();
  await expect.poll(async () => (await snapshot(page)).seed).toBe(3);
  await transport.getByRole('button', { name: 'Reset' }).click();
  await expect.poll(async () => (await snapshot(page)).seed).toBe(1);
});

test('folds telemetry and controls and refits the insets', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/lorenz');
  await waitForStageReady(page);
  await revealHud(page);

  const before = await stageDebug(page);
  const telemetry = page.locator('[data-slot="lorenz-telemetry"]');
  const dock = page.locator('[data-slot="parameter-dock"]');
  await telemetry.getByRole('button', { name: 'Hide data' }).click();
  await expect(telemetry.getByRole('button', { name: 'Show data' })).toBeVisible();
  await expect
    .poll(async () => (await stageDebug(page)).insets.left)
    .toBeLessThan(before.insets.left - 150);
  await telemetry.getByRole('button', { name: 'Show data' }).click();

  await dock.getByRole('button', { name: 'Hide controls' }).click();
  await expect(dock.getByRole('button', { name: 'Show controls' })).toBeVisible();
  await expect
    .poll(async () => (await stageDebug(page)).insets.right)
    .toBeLessThan(before.insets.right - 200);
  await dock.getByRole('button', { name: 'Show controls' }).click();
  await expect
    .poll(async () => (await stageDebug(page)).insets.left)
    .toBeGreaterThanOrEqual(before.insets.left - 1);
  await expect
    .poll(async () => (await stageDebug(page)).insets.right)
    .toBeGreaterThanOrEqual(before.insets.right - 1);
});

test('counts wing crossings while running and stays silent before a gesture', async ({ page }) => {
  await page.addInitScript(() => {
    const Original = window.AudioContext;
    let created = 0;
    class Counting extends Original {
      constructor(options?: AudioContextOptions) {
        super(options);
        created += 1;
        (window as Window & { __audioContexts?: number }).__audioContexts = created;
      }
    }
    window.AudioContext = Counting as typeof AudioContext;
  });
  await page.goto('/sim/lorenz');
  await waitForStageReady(page);
  await expect
    .poll(async () => (await snapshot(page)).wings, { timeout: 20_000 })
    .toBeGreaterThan(0);
  const contexts = await page.evaluate(
    () => (window as Window & { __audioContexts?: number }).__audioContexts ?? 0,
  );
  expect(contexts).toBe(0);
});
