import { expect, test } from '@playwright/test';
import { stageDebug, waitForStageReady } from './support/stage';

test.describe.configure({ timeout: 120_000 });

interface OrbitSnapshot {
  status: 'orbit' | 'escape' | 'impact';
  altitude: number;
  speed: number;
  period: number;
  launches: number;
  preview: boolean;
  previewPoints: number;
  trail: number;
  box: { left: number; top: number; right: number; bottom: number };
  launchScreen: { x: number; y: number };
  camera: { x: number; y: number; z: number };
}

type OrbitWindow = Window & { __orbitSandbox?: { snapshot(): OrbitSnapshot } };

async function snapshot(page: import('@playwright/test').Page) {
  return page.evaluate(() => (window as unknown as OrbitWindow).__orbitSandbox!.snapshot());
}

async function revealHud(page: import('@playwright/test').Page): Promise<void> {
  const hud = page.locator('[data-hud-visible]');
  await page.mouse.move(1100, 400);
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');
  await page.mouse.move(1104, 404);
}

test('drag from the cannon previews and launches, drag elsewhere orbits', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/orbit-sandbox');
  await waitForStageReady(page);
  await revealHud(page);
  await page.waitForTimeout(300);

  const canvas = await page.locator('canvas').boundingBox();
  if (!canvas) throw new Error('canvas has no box');
  const before = await snapshot(page);
  const launchX = canvas.x + before.launchScreen.x;
  const launchY = canvas.y + before.launchScreen.y;

  await page.mouse.move(launchX, launchY);
  await page.mouse.down();
  await page.mouse.move(launchX, launchY + 85, { steps: 8 });
  await expect.poll(async () => (await snapshot(page)).preview).toBe(true);
  const aiming = await snapshot(page);
  expect(aiming.previewPoints).toBeGreaterThan(10);
  expect(aiming.launches).toBe(before.launches);
  expect(aiming.camera.x).toBeCloseTo(before.camera.x, 4);
  expect(aiming.camera.y).toBeCloseTo(before.camera.y, 4);
  expect(aiming.camera.z).toBeCloseTo(before.camera.z, 4);

  await page.mouse.up();
  await expect.poll(async () => (await snapshot(page)).launches).toBe(before.launches + 1);
  const afterLaunch = await snapshot(page);
  expect(afterLaunch.preview).toBe(false);
  expect(afterLaunch.status).toBe('orbit');

  const cameraBefore = afterLaunch.camera;
  const launchesBefore = afterLaunch.launches;
  await page.mouse.move(640, 520);
  await page.mouse.down();
  await page.mouse.move(720, 548, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  const afterOrbit = await snapshot(page);
  expect(afterOrbit.launches).toBe(launchesBefore);
  const moved =
    Math.abs(afterOrbit.camera.x - cameraBefore.x) +
    Math.abs(afterOrbit.camera.y - cameraBefore.y) +
    Math.abs(afterOrbit.camera.z - cameraBefore.z);
  expect(moved).toBeGreaterThan(0.05);
});

test('rotates the camera all the way around the globe', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/orbit-sandbox');
  await waitForStageReady(page);
  await page.waitForTimeout(300);
  const before = await snapshot(page);
  expect(before.camera.y).toBeGreaterThan(0);

  await page.mouse.move(640, 560);
  await page.mouse.down();
  await page.mouse.move(640, 320, { steps: 20 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  const below = await snapshot(page);
  expect(below.camera.y).toBeLessThan(0);

  await page.mouse.move(360, 420);
  await page.mouse.down();
  await page.mouse.move(860, 420, { steps: 20 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  const turned = await snapshot(page);
  expect(turned.camera.x).not.toBeCloseTo(below.camera.x, 1);
  expect(turned.camera.z).not.toBeCloseTo(below.camera.z, 1);
});

test('folds the launch rail and mission tape and reframes the orbit box', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/orbit-sandbox');
  await waitForStageReady(page);
  await revealHud(page);

  const rail = page.locator('[data-slot="orbit-rail"]');
  const mission = page.locator('[data-slot="orbit-mission"]');
  const before = await stageDebug(page);
  await rail.getByRole('button', { name: 'Hide controls' }).click();
  const show = rail.getByRole('button', { name: 'Show controls' });
  await expect(show).toBeVisible();
  await expect(rail.getByLabel('Launch speed value')).toHaveCount(0);

  await expect
    .poll(async () => (await stageDebug(page)).insets.bottom)
    .toBeLessThan(before.insets.bottom - 60);
  const foldedDebug = await stageDebug(page);
  const folded = await snapshot(page);
  expect(folded.box.bottom).toBeLessThanOrEqual(800 - foldedDebug.insets.bottom + 0.5);

  await revealHud(page);
  await show.click();
  await expect(rail.getByRole('button', { name: 'Hide controls' })).toBeVisible();
  await expect(rail.getByLabel('Launch speed value')).toHaveValue('6.8');
  await expect
    .poll(async () => (await stageDebug(page)).insets.bottom)
    .toBeGreaterThanOrEqual(before.insets.bottom - 1);

  await revealHud(page);
  await mission.getByRole('button', { name: 'Hide data' }).click();
  const showData = mission.getByRole('button', { name: 'Show data' });
  await expect(showData).toBeVisible();
  await expect(mission.getByText('Live flight')).toHaveCount(0);
  await expect
    .poll(async () => (await stageDebug(page)).insets.left)
    .toBeLessThan(before.insets.left - 100);
  const dataDebug = await stageDebug(page);
  const reframed = await snapshot(page);
  expect(reframed.box.left).toBeGreaterThanOrEqual(dataDebug.insets.left - 0.5);
  await revealHud(page);
  await showData.click();
  await expect(mission.getByRole('button', { name: 'Hide data' })).toBeVisible();
  await expect
    .poll(async () => (await stageDebug(page)).insets.left)
    .toBeGreaterThanOrEqual(before.insets.left - 1);
});
