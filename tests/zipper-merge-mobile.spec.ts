import { expect, test } from '@playwright/test';
import { stageDebug, waitForStageReady } from './support/stage';
import { zipperSnapshot as snapshot } from './support/zipper';

test.describe.configure({ timeout: 120_000 });

test('keeps the phone controls in one action strip and edits them inline', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sim/zipper-merge');
  await waitForStageReady(page);

  const strip = page.locator('[data-slot="mobile-controls"]');
  await expect(strip).toBeVisible();
  await expect(page.locator('[data-slot="zipper-sign"]')).toHaveCount(0);
  const report = strip.getByRole('group', { name: 'Live road report' });
  await expect(report).toContainText('Flow');
  await expect(report).toContainText('Delay');
  await expect(report).toContainText('Conflicts');
  await expect(strip.getByRole('button', { name: /^(Play|Pause)$/ })).toBeVisible();
  await expect(strip.getByRole('button', { name: 'Reset' })).toBeVisible();
  await expect(strip.getByRole('button', { name: 'Wave one in' })).toBeVisible();
  await expect(strip.getByRole('button', { name: 'Road settings' })).toBeVisible();
  await expect(strip.getByRole('button', { name: /Mute sound|Unmute sound/ })).toBeVisible();

  const stripBox = await strip.boundingBox();
  if (!stripBox) throw new Error('phone strip box not found');
  expect(stripBox.x).toBeGreaterThanOrEqual(16);
  expect(stripBox.x + stripBox.width).toBeLessThanOrEqual(390 - 16);
  expect(stripBox.y + stripBox.height).toBeLessThanOrEqual(844 - 12);
  const debug = await stageDebug(page);
  expect(debug.insets.bottom).toBeGreaterThanOrEqual(stripBox.height);
  const framed = await snapshot(page);
  expect(framed.box.left).toBeGreaterThanOrEqual(debug.insets.left - 1);
  expect(framed.box.right).toBeLessThanOrEqual(390 - debug.insets.right + 1);
  expect(framed.box.top).toBeGreaterThanOrEqual(debug.insets.top - 1);
  expect(framed.box.bottom).toBeLessThanOrEqual(844 - debug.insets.bottom + 1);

  await strip.getByRole('button', { name: 'Road settings' }).click();
  const settings = page.locator('#merge-settings-mobile');
  await expect(settings).toBeVisible();
  await expect(strip.getByRole('button', { name: 'Hide road settings' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  const flow = settings.getByLabel('Traffic flow value');
  await expect(flow).toHaveValue('48');
  await expect(settings.getByLabel('Merge point value')).toHaveValue('100');
  await expect(settings.getByRole('switch')).toBeChecked();
  await flow.fill('40');
  await flow.press('Enter');
  await expect.poll(async () => (await snapshot(page)).flowSetting).toBe(40);

  await settings.getByRole('button', { name: 'Merge early' }).click();
  await expect.poll(async () => (await snapshot(page)).mergeAt).toBe(5);
  await expect.poll(async () => (await snapshot(page)).flowSetting).toBe(48);
  await expect
    .poll(async () => (await stageDebug(page)).insets.bottom)
    .toBeGreaterThan(debug.insets.bottom + 100);

  await strip.getByRole('button', { name: 'Hide road settings' }).click();
  await expect(settings).toBeHidden();
  expect(await page.locator('[data-slot="parameter-dock"]').count()).toBe(0);
});

test('taps a car on a phone and fits the landscape stage', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sim/zipper-merge');
  await waitForStageReady(page);
  const strip = page.locator('[data-slot="mobile-controls"]');
  await strip.getByRole('button', { name: 'Pause' }).click();
  await expect(strip.getByRole('button', { name: 'Play' })).toBeVisible();
  const debug = await stageDebug(page);
  const paused = await snapshot(page);
  const target = paused.points.find(
    (point) =>
      point.x > 30 &&
      point.x < 360 &&
      point.y > debug.insets.top + 10 &&
      point.y < 844 - debug.insets.bottom - 10,
  );
  if (!target) throw new Error('no car point clear of the phone HUD');
  const canvas = await page.locator('canvas').boundingBox();
  if (!canvas) throw new Error('canvas has no box');
  await page.mouse.click(canvas.x + target.x, canvas.y + target.y);
  await expect.poll(async () => (await snapshot(page)).waves).toBe(1);

  await page.setViewportSize({ width: 844, height: 390 });
  await page.reload();
  await waitForStageReady(page);
  const stripBox = await page.locator('[data-slot="mobile-controls"]').boundingBox();
  if (!stripBox) throw new Error('landscape strip box not found');
  expect(stripBox.x).toBeGreaterThanOrEqual(0);
  expect(stripBox.x + stripBox.width).toBeLessThanOrEqual(844);
  expect(stripBox.y + stripBox.height).toBeLessThanOrEqual(390);
  const landscapeDebug = await stageDebug(page);
  const landscape = await snapshot(page);
  expect(landscape.box.left).toBeGreaterThanOrEqual(landscapeDebug.insets.left - 1);
  expect(landscape.box.right).toBeLessThanOrEqual(844 - landscapeDebug.insets.right + 1);
  expect(landscape.box.top).toBeGreaterThanOrEqual(landscapeDebug.insets.top - 1);
  expect(landscape.box.bottom).toBeLessThanOrEqual(390 - landscapeDebug.insets.bottom + 1);
});
