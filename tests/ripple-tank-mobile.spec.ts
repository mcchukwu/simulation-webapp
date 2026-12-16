import { expect, test, type Page } from '@playwright/test';
import { stageDebug, waitForStageReady } from './support/stage';

test.describe.configure({ timeout: 120_000 });

interface RippleSnapshot {
  drops: number;
  energy: number;
  grid: number;
  box: { left: number; top: number; right: number; bottom: number };
}

type RippleWindow = Window & { __rippleTank?: { snapshot(): RippleSnapshot } };

async function snapshot(page: Page): Promise<RippleSnapshot> {
  return page.evaluate(() => (window as unknown as RippleWindow).__rippleTank!.snapshot());
}

async function waitForBottomInset(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const debug = (
      window as unknown as { __simHost?: { snapshot(): { insets: { bottom: number } } } }
    ).__simHost?.snapshot();
    return debug !== undefined && debug.insets.bottom > 0;
  });
}

test('keeps the phone chip clear and edits controls in the sheet', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sim/ripple-tank');
  await waitForStageReady(page);

  const chip = page.locator('[data-slot="tank-readout"]');
  await expect(chip).toBeVisible();
  await expect(chip).toContainText('Hz');
  await expect(chip).toContainText('%');
  const tray = page.locator('[data-slot="mobile-controls"]');
  await expect(tray).toBeVisible();
  await expect(tray.getByRole('button', { name: /^(Play|Pause)$/ })).toBeVisible();
  await expect(tray.getByRole('button', { name: 'Drop stone' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Mute sound|Unmute sound/ })).toBeVisible();

  const chipBox = await chip.boundingBox();
  const trayBox = await tray.boundingBox();
  if (!chipBox || !trayBox) throw new Error('mobile chrome boxes not found');
  expect(chipBox.y + chipBox.height).toBeLessThan(trayBox.y);
  expect(Math.abs(chipBox.x + chipBox.width / 2 - 195)).toBeLessThan(2);

  await waitForBottomInset(page);
  const debug = await stageDebug(page);
  const before = await snapshot(page);
  expect(before.box.left).toBeGreaterThanOrEqual(debug.insets.left - 0.5);
  expect(before.box.right).toBeLessThanOrEqual(390 - debug.insets.right + 0.5);
  expect(before.box.top).toBeGreaterThanOrEqual(debug.insets.top - 0.5);
  expect(before.box.bottom).toBeLessThanOrEqual(844 - debug.insets.bottom + 0.5);

  await tray.getByRole('button', { name: 'Drop stone' }).click();
  await expect.poll(async () => (await snapshot(page)).drops).toBe(1);

  await tray.getByRole('button', { name: 'Controls' }).click();
  const sheet = page.getByRole('dialog', { name: 'Tank controls' });
  await expect(sheet).toBeVisible();
  const wavelength = sheet.getByLabel('Wavelength value');
  await expect(wavelength).toHaveValue('1.4');
  await wavelength.fill('1.8');
  await wavelength.press('Enter');
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect(sheet).toBeHidden();
  await expect(chip).toContainText('0.8 Hz');
});

test('fits the tank between the chrome on a landscape phone', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/sim/ripple-tank');
  await waitForStageReady(page);
  await waitForBottomInset(page);

  const debug = await stageDebug(page);
  const shot = await snapshot(page);
  expect(shot.box.left).toBeGreaterThanOrEqual(debug.insets.left - 0.5);
  expect(shot.box.right).toBeLessThanOrEqual(844 - debug.insets.right + 0.5);
  expect(shot.box.top).toBeGreaterThanOrEqual(debug.insets.top - 0.5);
  expect(shot.box.bottom).toBeLessThanOrEqual(390 - debug.insets.bottom + 0.5);

  const chip = await page.locator('[data-slot="tank-readout"]').boundingBox();
  const tray = await page.locator('[data-slot="mobile-controls"]').boundingBox();
  if (!chip || !tray) throw new Error('mobile chrome boxes not found');
  expect(chip.y + chip.height).toBeLessThanOrEqual(shot.box.top);
  expect(tray.y).toBeGreaterThanOrEqual(shot.box.bottom - 0.5);
});
