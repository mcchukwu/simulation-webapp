import { expect, test } from '@playwright/test';
import { stageDebug, waitForStageReady } from './support/stage';
import {
  trafficSnapshot as snapshot,
  waitForBottomInset,
  type TrafficWindow,
} from './support/traffic';

test.describe.configure({ timeout: 120_000 });

test('keeps the speed board clear and edits controls in the sheet', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sim/phantom-traffic-jam');
  await waitForStageReady(page);

  const readout = page.locator('[data-slot="traffic-readout"]');
  await expect(readout).toBeVisible();
  await expect(readout).toContainText('km/h');
  await expect(readout).toContainText('Slow');
  await expect(readout.getByRole('group', { name: 'Live traffic' })).toBeVisible();
  const tray = page.locator('[data-slot="mobile-controls"]');
  await expect(tray).toBeVisible();
  await expect(tray.getByRole('button', { name: /^(Play|Pause)$/ })).toBeVisible();
  await expect(tray.getByRole('button', { name: 'Brake a car' })).toBeVisible();
  await expect(tray.getByRole('button', { name: 'Controls' })).toBeVisible();
  await expect(tray.getByRole('button', { name: /Mute sound|Unmute sound/ })).toBeVisible();

  const readoutBox = await readout.boundingBox();
  const trayBox = await tray.boundingBox();
  const previousBox = await page.getByRole('button', { name: 'Previous simulation' }).boundingBox();
  const nextBox = await page.getByRole('button', { name: 'Next simulation' }).boundingBox();
  if (!readoutBox || !trayBox || !previousBox || !nextBox) {
    throw new Error('mobile chrome boxes not found');
  }
  expect(readoutBox.y + readoutBox.height).toBeLessThan(trayBox.y);
  expect(readoutBox.x).toBeGreaterThanOrEqual(previousBox.x + previousBox.width + 8);
  expect(readoutBox.x + readoutBox.width).toBeLessThanOrEqual(nextBox.x - 8);

  await waitForBottomInset(page);
  const debug = await stageDebug(page);
  const before = await snapshot(page);
  expect(before.box.left).toBeGreaterThanOrEqual(-0.5);
  expect(before.box.right).toBeLessThanOrEqual(390.5);
  expect(before.box.top).toBeGreaterThanOrEqual(debug.insets.top - 0.5);
  expect(before.box.bottom).toBeLessThanOrEqual(844 - debug.insets.bottom + 0.5);

  await tray.getByRole('button', { name: 'Controls' }).click();
  const sheet = page.getByRole('dialog', { name: 'Traffic controls' });
  await expect(sheet).toBeVisible();
  const density = sheet.getByLabel('Density value');
  await expect(density).toHaveValue('24');
  await density.fill('18');
  await density.press('Enter');
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect(sheet).toBeHidden();

  await page.waitForFunction(() => {
    const value = (window as unknown as TrafficWindow).__trafficJam?.snapshot();
    return value !== undefined && value.cars === 18;
  });
});

test('fits the loop between the chrome on a landscape phone', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/sim/phantom-traffic-jam');
  await waitForStageReady(page);
  await waitForBottomInset(page);

  const debug = await stageDebug(page);
  const value = await snapshot(page);
  expect(value.box.left).toBeGreaterThanOrEqual(debug.insets.left - 0.5);
  expect(value.box.right).toBeLessThanOrEqual(844 - debug.insets.right + 0.5);
  expect(value.box.top).toBeGreaterThanOrEqual(debug.insets.top - 0.5);
  expect(value.box.bottom).toBeLessThanOrEqual(390 - debug.insets.bottom + 0.5);
  const readout = await page.locator('[data-slot="traffic-readout"]').boundingBox();
  const tray = await page.locator('[data-slot="mobile-controls"]').boundingBox();
  if (!readout || !tray) throw new Error('mobile chrome boxes not found');
  expect(readout.y + readout.height).toBeLessThan(tray.y);
  expect(tray.y + tray.height).toBeLessThanOrEqual(390);
});
