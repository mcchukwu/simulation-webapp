import { expect, test, type Page } from '@playwright/test';
import { waitForStageReady } from './support/stage';

test.describe.configure({ timeout: 120_000 });

interface LorenzSnapshot {
  regime: string;
  seed: number;
}

type LorenzWindow = Window & { __lorenz?: { snapshot(): LorenzSnapshot } };

async function snapshot(page: Page): Promise<LorenzSnapshot> {
  return page.evaluate(() => (window as unknown as LorenzWindow).__lorenz!.snapshot());
}

test('keeps the readout in the bottom strip and edits controls in the sheet', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sim/lorenz');
  await waitForStageReady(page);

  const readout = page.locator('[data-slot="lorenz-readout"]');
  await expect(readout).toBeVisible();
  await expect(readout).toContainText('Chaos');
  await expect(readout).toContainText('u');
  await expect(readout).toContainText('u/s');
  const tray = page.locator('[data-slot="mobile-controls"]');
  await expect(tray).toBeVisible();
  await expect(tray.locator('[data-slot="lorenz-readout"]')).toBeVisible();
  await expect(tray.getByRole('button', { name: /^(Play|Pause)$/ })).toBeVisible();
  await expect(tray.getByRole('button', { name: 'New paths' })).toBeVisible();
  await expect(tray.getByRole('button', { name: 'Controls' })).toBeVisible();
  await expect(tray.getByRole('button', { name: /Mute sound|Unmute sound/ })).toBeVisible();

  const readoutBox = await readout.boundingBox();
  const trayBox = await tray.boundingBox();
  if (!readoutBox || !trayBox) throw new Error('mobile chrome boxes not found');
  expect(readoutBox.y).toBeGreaterThan(trayBox.y);
  expect(readoutBox.y + readoutBox.height).toBeLessThanOrEqual(trayBox.y + trayBox.height);
  expect(trayBox.x).toBeGreaterThanOrEqual(16);
  expect(trayBox.x + trayBox.width).toBeLessThanOrEqual(390 - 16);
  expect(trayBox.y + trayBox.height).toBeLessThanOrEqual(844 - 12);

  await tray.getByRole('button', { name: 'New paths' }).click();
  await expect.poll(async () => (await snapshot(page)).seed).toBe(2);

  await tray.getByRole('button', { name: 'Controls' }).click();
  const sheet = page.getByRole('dialog', { name: 'Lorenz controls' });
  await expect(sheet).toBeVisible();
  const rho = sheet.getByLabel('Rho value');
  await expect(rho).toHaveValue('28');
  await rho.fill('0.5');
  await rho.press('Enter');
  await expect.poll(async () => (await snapshot(page)).regime).toBe('origin');
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect(sheet).toBeHidden();
  await expect(readout).toContainText('Origin');
});

test('fits the strip on a landscape phone', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/sim/lorenz');
  await waitForStageReady(page);

  const tray = await page.locator('[data-slot="mobile-controls"]').boundingBox();
  const readout = await page.locator('[data-slot="lorenz-readout"]').boundingBox();
  if (!tray || !readout) throw new Error('mobile chrome boxes not found');
  expect(tray.x).toBeGreaterThanOrEqual(0);
  expect(tray.x + tray.width).toBeLessThanOrEqual(844);
  expect(tray.y + tray.height).toBeLessThanOrEqual(390);
  expect(readout.y).toBeGreaterThanOrEqual(tray.y);
  expect(readout.y + readout.height).toBeLessThanOrEqual(tray.y + tray.height);
  const overflow = await page
    .locator('[data-slot="mobile-controls"]')
    .evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
