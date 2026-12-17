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

test('keeps the phone chip clear and edits controls in the sheet', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sim/lorenz');
  await waitForStageReady(page);

  const chip = page.locator('[data-slot="lorenz-readout"]');
  await expect(chip).toBeVisible();
  await expect(chip).toContainText('Chaos');
  await expect(chip).toContainText('u');
  const tray = page.locator('[data-slot="mobile-controls"]');
  await expect(tray).toBeVisible();
  await expect(tray.getByRole('button', { name: /^(Play|Pause)$/ })).toBeVisible();
  await expect(tray.getByRole('button', { name: 'New paths' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Mute sound|Unmute sound/ })).toBeVisible();

  const chipBox = await chip.boundingBox();
  const trayBox = await tray.boundingBox();
  if (!chipBox || !trayBox) throw new Error('mobile chrome boxes not found');
  expect(chipBox.y + chipBox.height).toBeLessThan(trayBox.y);
  expect(Math.abs(chipBox.x + chipBox.width / 2 - 195)).toBeLessThan(2);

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
  await expect(chip).toContainText('Origin');
});

test('fits the chip and tray on a landscape phone', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/sim/lorenz');
  await waitForStageReady(page);

  const chip = await page.locator('[data-slot="lorenz-readout"]').boundingBox();
  const tray = await page.locator('[data-slot="mobile-controls"]').boundingBox();
  if (!chip || !tray) throw new Error('mobile chrome boxes not found');
  expect(chip.x).toBeGreaterThanOrEqual(0);
  expect(chip.x + chip.width).toBeLessThanOrEqual(844);
  expect(chip.y + chip.height).toBeLessThan(tray.y);
  expect(tray.y + tray.height).toBeLessThanOrEqual(390);
  const overflow = await page
    .locator('[data-slot="mobile-controls"]')
    .evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
