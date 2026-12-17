import { expect, test } from '@playwright/test';
import { stageDebug, waitForStageReady } from './support/stage';

test.describe.configure({ timeout: 120_000 });

export interface OrbitSnapshot {
  status: 'orbit' | 'escape' | 'impact';
  altitude: number;
  speed: number;
  period: number;
  launches: number;
  preview: boolean;
  previewPoints: number;
  pulses: number;
  trail: number;
  box: { left: number; top: number; right: number; bottom: number };
  launchScreen: { x: number; y: number };
  camera: { x: number; y: number; z: number };
}

type OrbitWindow = Window & { __orbitSandbox?: { snapshot(): OrbitSnapshot } };

export async function orbitSnapshot(page: import('@playwright/test').Page) {
  return page.evaluate(() => (window as unknown as OrbitWindow).__orbitSandbox!.snapshot());
}

export async function revealHud(page: import('@playwright/test').Page): Promise<void> {
  const hud = page.locator('[data-hud-visible]');
  await page.mouse.move(1100, 400);
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');
  await page.mouse.move(1104, 404);
}

test('mounts the orbit sandbox without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/sim/orbit-sandbox');
  await expect(page.getByRole('heading', { name: 'Orbit sandbox' })).toBeVisible();
  await waitForStageReady(page);
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByText('Loading the simulation...')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('shows a mission tape and launch rail and applies the three presets', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/orbit-sandbox');
  await waitForStageReady(page);
  await revealHud(page);

  const mission = page.locator('[data-slot="orbit-mission"]');
  const rail = page.locator('[data-slot="orbit-rail"]');
  await expect(mission).toBeVisible();
  await expect(rail).toBeVisible();
  await expect(page.locator('[data-slot="parameter-dock"]')).toHaveCount(0);
  await expect(page.locator('[data-slot="orbit-telemetry"]')).toHaveCount(0);
  await expect(page.locator('[data-slot="orbit-transport"]')).toHaveCount(0);
  await expect(mission.getByText('Live flight')).toBeVisible();
  await expect(mission).toContainText('Orbit');
  await expect(mission).toContainText('km');
  await expect(mission.getByRole('img', { name: /Speed over the last six seconds/ })).toBeVisible();
  await expect(mission.getByText(/Drag from the cannon to aim and fire/)).toBeVisible();
  const missionOverflow = await mission.evaluate((element) => {
    const root = element.firstElementChild;
    return root ? root.scrollWidth - root.clientWidth : Infinity;
  });
  expect(missionOverflow).toBeLessThanOrEqual(0);

  const speed = rail.getByLabel('Launch speed value');
  const direction = rail.getByLabel('Direction value');
  await expect(speed).toHaveValue('6.8');
  await expect(direction).toHaveValue('0');
  const presets = rail.getByRole('group', { name: 'Presets' });
  await expect(presets.getByRole('button', { name: 'Circular' })).toBeVisible();
  await expect(presets.getByRole('button', { name: 'Ellipse' })).toBeVisible();
  await expect(presets.getByRole('button', { name: 'Escape' })).toBeVisible();
  await expect(rail.getByRole('button', { name: 'Launch' })).toBeVisible();

  const missionBox = await mission.boundingBox();
  const railBox = await rail.boundingBox();
  if (!missionBox || !railBox) throw new Error('panel boxes not found');
  expect(missionBox.x + missionBox.width).toBeLessThan(railBox.x);
  expect(Math.abs(railBox.x + railBox.width / 2 - 640)).toBeLessThanOrEqual(1);
  expect(railBox.y + railBox.height).toBeLessThanOrEqual(800 - 12);

  const debug = await stageDebug(page);
  expect(debug.insets.left).toBeGreaterThanOrEqual(missionBox.width);
  expect(debug.insets.bottom).toBeGreaterThanOrEqual(railBox.height);
  const framed = await orbitSnapshot(page);
  expect(framed.box.left).toBeGreaterThanOrEqual(debug.insets.left - 0.5);
  expect(framed.box.right).toBeLessThanOrEqual(1280 - debug.insets.right + 0.5);
  expect(framed.box.top).toBeGreaterThanOrEqual(debug.insets.top - 0.5);
  expect(framed.box.bottom).toBeLessThanOrEqual(800 - debug.insets.bottom + 0.5);
  expect(framed.status).toBe('orbit');
  expect(framed.launches).toBe(1);
  expect(framed.trail).toBeGreaterThan(50);
  expect(framed.altitude).toBeGreaterThan(1800);
  expect(framed.altitude).toBeLessThan(2600);
  expect(framed.speed).toBeGreaterThan(6.5);
  expect(framed.speed).toBeLessThan(7);

  await rail.getByRole('button', { name: 'Launch' }).click();
  await expect.poll(async () => (await orbitSnapshot(page)).launches).toBe(2);

  await presets.getByRole('button', { name: 'Ellipse' }).click();
  await expect(speed).toHaveValue('6.35');
  await expect(direction).toHaveValue('0');
  await expect.poll(async () => (await orbitSnapshot(page)).launches).toBe(3);
  expect((await orbitSnapshot(page)).status).toBe('orbit');

  await presets.getByRole('button', { name: 'Escape' }).click();
  await expect(speed).toHaveValue('9.8');
  await expect.poll(async () => (await orbitSnapshot(page)).status).toBe('escape');
  await expect.poll(async () => (await orbitSnapshot(page)).launches).toBe(4);
  await expect(mission).toContainText('Escape');

  await presets.getByRole('button', { name: 'Circular' }).click();
  await expect(speed).toHaveValue('6.8');
  await expect.poll(async () => (await orbitSnapshot(page)).status).toBe('orbit');
  await expect.poll(async () => (await orbitSnapshot(page)).launches).toBe(5);
});

test('follows the theme switch', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/sim/orbit-sandbox');
  await waitForStageReady(page);
  await expect(page.locator('html')).toHaveClass(/dark/);

  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();

  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
});
