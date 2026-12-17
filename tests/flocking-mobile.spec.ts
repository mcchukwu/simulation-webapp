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

test('keeps the compass clear and edits rules in the sheet', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sim/flocking');
  await waitForStageReady(page);

  const readout = page.locator('[data-slot="flock-readout"]');
  await expect(readout).toBeVisible();
  await expect(readout).toContainText('%');
  await expect(readout).toContainText('Spread');
  await expect(readout.getByRole('img', { name: /Flock order \d+ percent/ })).toBeVisible();
  const tray = page.locator('[data-slot="mobile-controls"]');
  await expect(tray).toBeVisible();
  await expect(tray.getByRole('button', { name: /^(Play|Pause)$/ })).toBeVisible();
  await expect(tray.getByRole('button', { name: 'Startle' })).toBeVisible();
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

test('fits the compass and strip on a landscape phone', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/sim/flocking');
  await waitForStageReady(page);

  const readout = await page.locator('[data-slot="flock-readout"]').boundingBox();
  const tray = await page.locator('[data-slot="mobile-controls"]').boundingBox();
  const previous = await page.getByRole('button', { name: 'Previous simulation' }).boundingBox();
  const next = await page.getByRole('button', { name: 'Next simulation' }).boundingBox();
  if (!readout || !tray || !previous || !next) throw new Error('mobile chrome boxes not found');
  expect(readout.x).toBeGreaterThanOrEqual(previous.x + previous.width + 8);
  expect(readout.x + readout.width).toBeLessThanOrEqual(next.x - 8);
  expect(readout.y + readout.height).toBeLessThan(tray.y);
  expect(tray.x).toBeGreaterThanOrEqual(0);
  expect(tray.x + tray.width).toBeLessThanOrEqual(844);
  expect(tray.y + tray.height).toBeLessThanOrEqual(390);
  const overflow = await page
    .locator('[data-slot="mobile-controls"]')
    .evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
