import { expect, test, type Page } from '@playwright/test';
import { stageDebug, waitForStageReady } from './support/stage';

test.describe.configure({ timeout: 120_000 });

interface FlockSnapshot {
  order: number;
  spread: number;
  birds: number;
  startles: number;
  pulses: number;
  pointer: { x: number; y: number; z: number } | null;
}

type FlockWindow = Window & { __flocking?: { snapshot(): FlockSnapshot } };

async function snapshot(page: Page): Promise<FlockSnapshot> {
  return page.evaluate(() => (window as unknown as FlockWindow).__flocking!.snapshot());
}

async function revealHud(page: Page): Promise<void> {
  const hud = page.locator('[data-hud-visible]');
  await page.mouse.move(1100, 400);
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');
  await page.mouse.move(1104, 404);
}

test('mounts flocking without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/sim/flocking');
  await expect(page.getByRole('heading', { name: 'Flocking' })).toBeVisible();
  await waitForStageReady(page);
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByText('Loading the simulation...')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('shows live flock telemetry, controls, transport and presets', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/flocking');
  await waitForStageReady(page);
  await revealHud(page);

  const telemetry = page.locator('[data-slot="flock-telemetry"]');
  const dock = page.locator('[data-slot="parameter-dock"]');
  const transport = page.locator('[data-slot="flock-transport"]');
  await expect(telemetry).toBeVisible();
  await expect(dock).toBeVisible();
  await expect(transport).toBeVisible();
  await expect(telemetry.getByText('Live flock')).toBeVisible();
  await expect(telemetry).toContainText('Order');
  await expect(telemetry).toContainText('Spread');
  await expect(telemetry).toContainText('Birds');
  await expect(
    telemetry.getByRole('img', { name: /Flock order over the last six seconds/ }),
  ).toBeVisible();
  await expect(telemetry.getByText(/Move the pointer to scare or feed/)).toBeVisible();

  const separation = dock.getByLabel('Separation value');
  const alignment = dock.getByLabel('Alignment value');
  const cohesion = dock.getByLabel('Cohesion value');
  const speed = dock.getByLabel('Speed value');
  await expect(separation).toHaveValue('1.5');
  await expect(alignment).toHaveValue('1');
  await expect(cohesion).toHaveValue('1.2');
  await expect(speed).toHaveValue('1');
  const pointer = dock.getByRole('group', { name: 'Pointer' });
  await expect(pointer.getByRole('button', { name: 'Predator' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(pointer.getByRole('button', { name: 'Food' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(transport.getByRole('button', { name: 'Startle' })).toBeVisible();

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
  expect(initial.order).toBeGreaterThan(0);
  expect(initial.spread).toBeGreaterThan(0);
  expect(initial.birds).toBeGreaterThan(0);
  expect(initial.startles).toBe(0);

  await pointer.getByRole('button', { name: 'Food' }).click();
  await expect(pointer.getByRole('button', { name: 'Food' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await pointer.getByRole('button', { name: 'Predator' }).click();

  const presets = dock.getByRole('group', { name: 'Presets' });
  await presets.getByRole('button', { name: 'Feeding' }).click();
  await expect(speed).toHaveValue('0.8');
  await expect(pointer.getByRole('button', { name: 'Food' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await presets.getByRole('button', { name: 'Panic' }).click();
  await expect(speed).toHaveValue('1.6');
  await expect(separation).toHaveValue('4');
  await expect(pointer.getByRole('button', { name: 'Predator' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await presets.getByRole('button', { name: 'Murmuration' }).click();
  await expect(alignment).toHaveValue('1.6');
  await expect(cohesion).toHaveValue('2.2');
  await presets.getByRole('button', { name: 'Loose drift' }).click();
  await expect(cohesion).toHaveValue('0');
  await expect(speed).toHaveValue('0.7');

  const before = await snapshot(page);
  await transport.getByRole('button', { name: 'Startle' }).click();
  await expect.poll(async () => (await snapshot(page)).startles).toBe(before.startles + 1);
  await expect.poll(async () => (await snapshot(page)).pulses).toBe(before.pulses + 1);

  const canvas = await page.locator('canvas').boundingBox();
  if (!canvas) throw new Error('canvas has no box');
  await page.mouse.move(canvas.x + 640, canvas.y + 430);
  await page.mouse.down();
  await page.mouse.move(canvas.x + 700, canvas.y + 460, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(250);
  const afterDrag = await snapshot(page);
  expect(afterDrag.startles).toBe(before.startles + 1);
  expect(afterDrag.pulses).toBe(before.pulses + 1);
  expect(afterDrag.pointer).not.toBeNull();
  await page.mouse.click(canvas.x + 640, canvas.y + 430);
  await page.waitForTimeout(250);
  expect((await snapshot(page)).startles).toBe(before.startles + 1);
});

test('folds telemetry and controls and refits insets', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/flocking');
  await waitForStageReady(page);
  await revealHud(page);

  const before = await stageDebug(page);
  const telemetry = page.locator('[data-slot="flock-telemetry"]');
  const dock = page.locator('[data-slot="parameter-dock"]');
  await telemetry.getByRole('button', { name: 'Hide data' }).click();
  await expect(telemetry.getByRole('button', { name: 'Show data' })).toBeVisible();
  await expect
    .poll(async () => (await stageDebug(page)).insets.left)
    .toBeLessThan(before.insets.left - 150);
  await revealHud(page);
  await telemetry.getByRole('button', { name: 'Show data' }).click();

  await revealHud(page);
  await dock.getByRole('button', { name: 'Hide controls' }).click();
  await expect(dock.getByRole('button', { name: 'Show controls' })).toBeVisible();
  await expect
    .poll(async () => (await stageDebug(page)).insets.right)
    .toBeLessThan(before.insets.right - 200);
  await revealHud(page);
  await dock.getByRole('button', { name: 'Show controls' }).click();
  await expect
    .poll(async () => (await stageDebug(page)).insets.left)
    .toBeGreaterThanOrEqual(before.insets.left - 1);
  await expect
    .poll(async () => (await stageDebug(page)).insets.right)
    .toBeGreaterThanOrEqual(before.insets.right - 1);
});
