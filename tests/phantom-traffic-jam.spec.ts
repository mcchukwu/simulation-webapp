import { expect, test } from '@playwright/test';
import { stageDebug, waitForStageReady } from './support/stage';
import { revealHud, trafficSnapshot as snapshot, type TrafficWindow } from './support/traffic';

test.describe.configure({ timeout: 120_000 });

test('mounts the phantom traffic jam without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/sim/phantom-traffic-jam');
  await expect(page.getByRole('heading', { name: 'Phantom traffic jam' })).toBeVisible();
  await expect(page.locator('[data-slot="stage"]')).toHaveAttribute('data-status', 'ready');
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByText('Loading the simulation...')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('shows a bottom dashboard and a road rules panel on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/phantom-traffic-jam');
  await waitForStageReady(page);
  await revealHud(page);

  const dash = page.locator('[data-slot="traffic-dash"]');
  const readout = dash.locator('[data-slot="traffic-readout"]');
  await expect(dash).toBeVisible();
  await expect(readout).toBeVisible();
  await expect(page.locator('[data-slot="parameter-dock"]')).toHaveCount(0);
  await expect(page.locator('[data-slot="traffic-telemetry"]')).toHaveCount(0);
  await expect(page.locator('[data-slot="traffic-transport"]')).toHaveCount(0);
  await expect(readout.getByText('Live traffic')).toBeVisible();
  await expect(readout.getByRole('img', { name: /six seconds/ })).toHaveCount(0);
  await expect(
    readout.getByRole('img', { name: /Average speed \d+ of \d+ kilometres per hour/ }),
  ).toBeVisible();
  await expect(readout.getByText(/Click a car to tap its brakes/)).toHaveCount(0);
  await expect(dash.getByRole('button', { name: 'Brake a car' })).toBeVisible();

  const closedDebug = await stageDebug(page);
  expect(closedDebug.insets.right).toBe(0);
  const dashBox = await dash.boundingBox();
  if (!dashBox) throw new Error('dashboard box not found');
  expect(Math.abs(dashBox.x + dashBox.width / 2 - 640)).toBeLessThanOrEqual(1);
  expect(dashBox.y + dashBox.height).toBeLessThanOrEqual(800 - 12);
  expect(dashBox.height).toBeLessThanOrEqual(96);
  expect(closedDebug.insets.bottom).toBeGreaterThanOrEqual(dashBox.height);
  const overflow = await readout.evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  await page.getByRole('button', { name: 'Road rules' }).click();
  const rules = page.locator('[data-slot="traffic-rules"]');
  await expect(rules).toHaveAttribute('data-open', 'true');
  const panel = page.locator('#traffic-rules-desktop');
  await expect(panel).toBeVisible();
  const density = panel.getByLabel('Density value');
  const following = panel.getByLabel('Following gap value');
  const reaction = panel.getByLabel('Reaction time value');
  await expect(density).toHaveValue('24');
  await expect(following).toHaveValue('10');
  await expect(reaction).toHaveValue('0.8');
  await expect(panel.getByRole('img')).toHaveCount(0);

  const rulesBox = await rules.boundingBox();
  if (!rulesBox) throw new Error('rules box not found');
  const openDebug = await stageDebug(page);
  expect(openDebug.insets.right).toBeGreaterThanOrEqual(rulesBox.width);
  expect(openDebug.insets.right).toBeGreaterThan(closedDebug.insets.right + 150);
  const framed = await snapshot(page);
  expect(framed.box.left).toBeGreaterThanOrEqual(openDebug.insets.left - 0.5);
  expect(framed.box.right).toBeLessThanOrEqual(1280 - openDebug.insets.right + 0.5);
  expect(framed.box.bottom).toBeLessThanOrEqual(800 - openDebug.insets.bottom + 0.5);

  await panel.getByRole('button', { name: 'Smooth flow' }).click();
  await expect(density).toHaveValue('14');
  await expect(reaction).toHaveValue('0.3');

  await panel.getByRole('button', { name: 'One brake tap' }).click();
  await expect(density).toHaveValue('24');
  await expect(following).toHaveValue('10');
  await expect(reaction).toHaveValue('0.8');
  await page.waitForFunction(
    () => {
      const value = (window as unknown as TrafficWindow).__trafficJam?.snapshot();
      return value !== undefined && value.slowCars >= 2;
    },
    undefined,
    { timeout: 20_000 },
  );

  const after = await snapshot(page);
  expect(after.cars).toBe(24);
  expect(after.minGap).toBeGreaterThan(0);
});

test('folds the dashboard data and road rules and keeps them through the HUD fade', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/phantom-traffic-jam');
  await waitForStageReady(page);
  await revealHud(page);

  const rules = page.locator('[data-slot="traffic-rules"]');
  const before = await stageDebug(page);
  await page.getByRole('button', { name: 'Road rules' }).click();
  await expect(rules).toHaveAttribute('data-open', 'true');
  const panel = page.locator('#traffic-rules-desktop');
  await expect(panel).toBeVisible();
  await expect
    .poll(async () => (await stageDebug(page)).insets.right)
    .toBeGreaterThan(before.insets.right + 200);

  await panel.getByRole('button', { name: 'Hide controls' }).click();
  await expect(rules).toHaveAttribute('data-open', 'false');
  await expect(page.getByRole('button', { name: 'Road rules' })).toBeVisible();
  await expect(panel).toHaveCount(0);
  await expect.poll(async () => (await stageDebug(page)).insets.right).toBe(0);

  await page.mouse.move(640, 300);
  await expect(page.locator('[data-hud-visible]')).toHaveAttribute('data-hud-visible', 'true');
  await expect(page.locator('[data-hud-visible]')).toHaveAttribute('data-hud-visible', 'false', {
    timeout: 8_000,
  });
  await page.mouse.move(644, 304);
  await expect(page.locator('[data-hud-visible]')).toHaveAttribute('data-hud-visible', 'true');
  await expect(page.getByRole('button', { name: 'Road rules' })).toBeVisible();

  const readout = page.locator('[data-slot="traffic-readout"]');
  await revealHud(page);
  await readout.getByRole('button', { name: 'Hide data' }).click();
  const showData = readout.getByRole('button', { name: 'Show data' });
  await expect(showData).toBeVisible();
  await expect(readout.getByRole('img')).toHaveCount(0);
  await expect(readout.getByText('Slow')).toHaveCount(0);
  const foldedDebug = await stageDebug(page);
  expect(foldedDebug.insets.bottom).toBeLessThan(before.insets.bottom - 8);
  const folded = await snapshot(page);
  expect(folded.box.bottom).toBeLessThanOrEqual(800 - foldedDebug.insets.bottom + 0.5);
  await revealHud(page);
  await showData.click();
  await expect(readout.getByRole('button', { name: 'Hide data' })).toBeVisible();
  await expect(readout.getByRole('img')).toHaveCount(1);
  await expect(readout.getByText('Slow')).toBeVisible();
  await expect
    .poll(async () => (await stageDebug(page)).insets.bottom)
    .toBeGreaterThanOrEqual(before.insets.bottom - 1);
});

test('brakes the car under the pointer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/phantom-traffic-jam');
  await waitForStageReady(page);
  await revealHud(page);
  await page.waitForTimeout(300);

  const debug = await stageDebug(page);
  const before = await snapshot(page);
  expect(before.slowCars).toBe(0);
  const target = before.points.find(
    (point) =>
      point.x > 40 &&
      point.x < 1240 &&
      point.y > debug.insets.top + 20 &&
      point.y < 800 - debug.insets.bottom - 20,
  );
  if (!target) throw new Error('no car point clear of the HUD');

  const canvas = await page.locator('canvas').boundingBox();
  if (!canvas) throw new Error('canvas has no box');
  await page.mouse.click(canvas.x + target.x, canvas.y + target.y);
  await page.waitForFunction(
    () => {
      const value = (window as unknown as TrafficWindow).__trafficJam?.snapshot();
      return value !== undefined && value.slowCars >= 1;
    },
    undefined,
    { timeout: 10_000 },
  );

  const after = await snapshot(page);
  expect(after.slowCars).toBeGreaterThan(0);
});

test('shows Play under reduced motion and follows the theme switch', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.goto('/sim/phantom-traffic-jam');
  await waitForStageReady(page);
  const dash = page.locator('[data-slot="traffic-dash"]');
  await expect(dash.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect(dash.getByRole('button', { name: 'Pause', exact: true })).toHaveCount(0);
  await page.waitForTimeout(300);
  const paused = await snapshot(page);
  expect(paused.horns).toBe(0);
  expect(paused.bubbles).toEqual([]);

  await page
    .locator('[data-slot="hud-top"]')
    .getByRole('button', { name: 'Switch to light theme' })
    .click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await expect(dash).toBeVisible();
});
