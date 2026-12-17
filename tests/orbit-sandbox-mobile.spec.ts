import { expect, test } from '@playwright/test';
import { stageDebug, waitForStageReady } from './support/stage';

test.describe.configure({ timeout: 120_000 });

interface OrbitSnapshot {
  status: 'orbit' | 'escape' | 'impact';
  launches: number;
  box: { left: number; top: number; right: number; bottom: number };
}

type OrbitWindow = Window & { __orbitSandbox?: { snapshot(): OrbitSnapshot } };

async function snapshot(page: import('@playwright/test').Page) {
  return page.evaluate(() => (window as unknown as OrbitWindow).__orbitSandbox!.snapshot());
}

async function waitForBottomInset(page: import('@playwright/test').Page): Promise<void> {
  await page.waitForFunction(() => {
    const debug = (
      window as unknown as { __simHost?: { snapshot(): { insets: { bottom: number } } } }
    ).__simHost?.snapshot();
    return debug !== undefined && debug.insets.bottom > 0;
  });
}

test('keeps the mission tape clear and edits controls in the sheet', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sim/orbit-sandbox');
  await waitForStageReady(page);

  const readout = page.locator('[data-slot="orbit-readout"]');
  await expect(readout).toBeVisible();
  await expect(readout).toContainText('km');
  await expect(readout).toContainText('km/s');
  await expect(readout).toContainText('Orbit');
  await expect(readout.getByRole('group', { name: 'Live flight' })).toBeVisible();
  const tray = page.locator('[data-slot="mobile-controls"]');
  await expect(tray).toBeVisible();
  await expect(tray.getByRole('button', { name: /^(Play|Pause)$/ })).toBeVisible();
  await expect(tray.getByRole('button', { name: 'Launch' })).toBeVisible();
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
  expect(before.box.left).toBeGreaterThanOrEqual(debug.insets.left - 0.5);
  expect(before.box.right).toBeLessThanOrEqual(390 - debug.insets.right + 0.5);
  expect(before.box.top).toBeGreaterThanOrEqual(debug.insets.top - 0.5);
  expect(before.box.bottom).toBeLessThanOrEqual(844 - debug.insets.bottom + 0.5);

  await tray.getByRole('button', { name: 'Launch' }).click();
  await expect.poll(async () => (await snapshot(page)).launches).toBe(before.launches + 1);

  await tray.getByRole('button', { name: 'Controls' }).click();
  const sheet = page.getByRole('dialog', { name: 'Orbit controls' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByLabel('Launch speed value')).toHaveValue('6.8');
  await sheet
    .getByRole('group', { name: 'Presets' })
    .getByRole('button', { name: 'Escape' })
    .click();
  await expect.poll(async () => (await snapshot(page)).status).toBe('escape');
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect(sheet).toBeHidden();
});

test('fits the orbit view between the chrome on a landscape phone', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/sim/orbit-sandbox');
  await waitForStageReady(page);
  await waitForBottomInset(page);

  const debug = await stageDebug(page);
  const shot = await snapshot(page);
  expect(shot.box.left).toBeGreaterThanOrEqual(debug.insets.left - 0.5);
  expect(shot.box.right).toBeLessThanOrEqual(844 - debug.insets.right + 0.5);
  expect(shot.box.top).toBeGreaterThanOrEqual(debug.insets.top - 0.5);
  expect(shot.box.bottom).toBeLessThanOrEqual(390 - debug.insets.bottom + 0.5);

  const readout = await page.locator('[data-slot="orbit-readout"]').boundingBox();
  const tray = await page.locator('[data-slot="mobile-controls"]').boundingBox();
  if (!readout || !tray) throw new Error('mobile chrome boxes not found');
  expect(readout.y + readout.height).toBeLessThan(tray.y);
  expect(tray.y + tray.height).toBeLessThanOrEqual(390);
});
