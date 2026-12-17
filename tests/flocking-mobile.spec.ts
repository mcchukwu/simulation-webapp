import { expect, test, type Page } from '@playwright/test';
import { waitForStageReady } from './support/stage';

test.describe.configure({ timeout: 120_000 });
test.use({ hasTouch: true });

interface FlockSnapshot {
  startles: number;
  pulses: number;
  birds: number;
  pointer: { x: number; y: number; z: number } | null;
}

type FlockWindow = Window & { __flocking?: { snapshot(): FlockSnapshot } };

async function snapshot(page: Page): Promise<FlockSnapshot> {
  return page.evaluate(() => (window as unknown as FlockWindow).__flocking!.snapshot());
}

test('keeps the phone chip clear and edits controls in the sheet', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sim/flocking');
  await waitForStageReady(page);

  const chip = page.locator('[data-slot="flock-readout"]');
  await expect(chip).toBeVisible();
  await expect(chip).toContainText('%');
  await expect(chip).toContainText('Spread');
  const tray = page.locator('[data-slot="mobile-controls"]');
  await expect(tray).toBeVisible();
  await expect(tray.getByRole('button', { name: /^(Play|Pause)$/ })).toBeVisible();
  await expect(tray.getByRole('button', { name: 'Startle' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Mute sound|Unmute sound/ })).toBeVisible();

  const chipBox = await chip.boundingBox();
  const trayBox = await tray.boundingBox();
  if (!chipBox || !trayBox) throw new Error('mobile chrome boxes not found');
  expect(chipBox.y + chipBox.height).toBeLessThan(trayBox.y);
  expect(Math.abs(chipBox.x + chipBox.width / 2 - 195)).toBeLessThan(2);

  const before = await snapshot(page);
  await page.touchscreen.tap(195, 430);
  await expect.poll(async () => (await snapshot(page)).pointer).not.toBeNull();
  expect((await snapshot(page)).startles).toBe(before.startles);
  await tray.getByRole('button', { name: 'Startle' }).click();
  await expect.poll(async () => (await snapshot(page)).startles).toBe(before.startles + 1);
  await expect.poll(async () => (await snapshot(page)).pulses).toBe(before.pulses + 1);

  await tray.getByRole('button', { name: 'Controls' }).click();
  const sheet = page.getByRole('dialog', { name: 'Flock controls' });
  await expect(sheet).toBeVisible();
  const cohesion = sheet.getByLabel('Cohesion value');
  await expect(cohesion).toHaveValue('1.2');
  await cohesion.fill('3');
  await cohesion.press('Enter');
  const pointer = sheet.getByRole('group', { name: 'Pointer' });
  await pointer.getByRole('button', { name: 'Food' }).click();
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect(sheet).toBeHidden();

  await tray.getByRole('button', { name: 'Controls' }).click();
  await expect(
    page.getByRole('dialog', { name: 'Flock controls' }).getByLabel('Cohesion value'),
  ).toHaveValue('3');
  await expect(
    page
      .getByRole('dialog', { name: 'Flock controls' })
      .getByRole('group', { name: 'Pointer' })
      .getByRole('button', { name: 'Food' }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('fits the chip and tray on a landscape phone', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/sim/flocking');
  await waitForStageReady(page);

  const chip = await page.locator('[data-slot="flock-readout"]').boundingBox();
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
