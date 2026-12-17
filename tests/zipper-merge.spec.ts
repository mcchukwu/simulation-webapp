import { expect, test } from '@playwright/test';
import { stageDebug, waitForStageReady } from './support/stage';
import { revealHud } from './support/traffic';
import { zipperSnapshot as snapshot } from './support/zipper';

test.describe.configure({ timeout: 120_000 });

test('mounts with a folded road report, console and clear framing', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/sim/zipper-merge');
  await expect(page.getByRole('heading', { name: 'Zipper merge' })).toBeVisible();
  await waitForStageReady(page);
  await revealHud(page);
  await expect(page.locator('canvas')).toBeVisible();
  expect(errors).toEqual([]);

  const sign = page.locator('[data-slot="zipper-sign"]');
  const consoleBar = page.locator('[data-slot="zipper-console"]');
  const controls = page.locator('[data-slot="zipper-controls"]');
  await expect(sign).toBeVisible();
  await expect(consoleBar).toBeVisible();
  await expect(controls).toHaveAttribute('data-open', 'false');
  await expect(sign).toContainText('Road report');
  await expect(sign).toContainText('cars/min');
  await expect(sign).toContainText('conflicts');
  const showReport = sign.getByRole('button', { name: /Show details/ });
  await expect(showReport).toHaveAttribute('aria-expanded', 'false');
  await expect(sign.getByText('Merge at the cones')).toHaveCount(0);
  await expect(sign.getByText('Drag the cones. Tap a car to wave it in.')).toHaveCount(0);
  await expect(consoleBar.getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect(consoleBar.getByRole('button', { name: 'Reset' })).toBeVisible();
  await expect(consoleBar.getByRole('button', { name: 'Wave one in' })).toBeVisible();
  await expect(consoleBar.getByRole('button', { name: 'Settings' })).toBeVisible();
  await expect(consoleBar.getByRole('group', { name: 'Scenarios' })).toHaveCount(0);
  await expect(page.locator('[data-slot="parameter-dock"]')).toHaveCount(0);
  await expect(page.locator('[data-slot="traffic-telemetry"]')).toHaveCount(0);

  const signBox = await sign.boundingBox();
  const consoleBox = await consoleBar.boundingBox();
  if (!signBox || !consoleBox) throw new Error('zipper chrome boxes not found');
  expect(Math.abs(signBox.x + signBox.width / 2 - 640)).toBeLessThanOrEqual(1);
  expect(Math.abs(consoleBox.x + consoleBox.width / 2 - 640)).toBeLessThanOrEqual(1);
  expect(signBox.y + signBox.height).toBeLessThan(consoleBox.y);

  const closed = await stageDebug(page);
  expect(closed.insets.right).toBe(0);
  expect(closed.insets.top).toBeGreaterThanOrEqual(signBox.y + signBox.height);
  expect(closed.insets.bottom).toBeGreaterThanOrEqual(800 - consoleBox.y);
  const value = await snapshot(page);
  expect(value.box.left).toBeGreaterThanOrEqual(closed.insets.left - 1);
  expect(value.box.right).toBeLessThanOrEqual(1280 - closed.insets.right + 1);
  expect(value.box.top).toBeGreaterThanOrEqual(closed.insets.top - 1);
  expect(value.box.bottom).toBeLessThanOrEqual(800 - closed.insets.bottom + 1);
  expect(value.flowSetting).toBe(48);
  expect(value.mergeAt).toBe(100);
  expect(value.takeTurns).toBe(true);
  expect(value.minGap).toBeGreaterThan(0);
  await expect.poll(async () => (await snapshot(page)).flow).toBeGreaterThan(20);

  await revealHud(page);
  await showReport.click();
  const hideReport = sign.getByRole('button', { name: /Hide details/ });
  await expect(hideReport).toHaveAttribute('aria-expanded', 'true');
  await expect(sign).toContainText('Merge at the cones · Taking turns');
  await expect(sign).toContainText('Drag the cones. Tap a car to wave it in.');
  await expect
    .poll(async () => (await stageDebug(page)).insets.top)
    .toBeGreaterThan(closed.insets.top + 30);
  await revealHud(page);
  await hideReport.click();
  await expect(sign.getByRole('button', { name: /Show details/ })).toBeVisible();
  await expect(sign.getByText('Merge at the cones')).toHaveCount(0);
  await expect
    .poll(async () => (await stageDebug(page)).insets.top)
    .toBeLessThanOrEqual(closed.insets.top + 1);
});

test('groups scenarios and road settings in one collapsible side panel', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/zipper-merge');
  await waitForStageReady(page);
  await revealHud(page);

  const before = await stageDebug(page);
  const controls = page.locator('[data-slot="zipper-controls"]');
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(controls).toHaveAttribute('data-open', 'true');
  const settings = page.locator('#merge-settings-desktop');
  await expect(settings).toBeVisible();
  await expect(settings).toContainText('Road controls');
  const presets = settings.getByRole('group', { name: 'Scenarios' });
  for (const name of ['Zipper merge', 'Merge early', 'Free-for-all']) {
    await expect(presets.getByRole('button', { name })).toBeVisible();
  }
  await expect(settings.getByLabel('Traffic flow value')).toHaveValue('48');
  await expect(settings.getByLabel('Merge point value')).toHaveValue('100');
  await expect(settings.getByRole('switch')).toBeChecked();
  await expect
    .poll(async () => (await stageDebug(page)).insets.right)
    .toBeGreaterThan(before.insets.right + 250);
  await expect
    .poll(async () => (await stageDebug(page)).insets.bottom)
    .toBeLessThanOrEqual(before.insets.bottom + 1);

  const flow = settings.getByLabel('Traffic flow value');
  await flow.fill('40');
  await flow.press('Enter');
  await expect.poll(async () => (await snapshot(page)).flowSetting).toBe(40);
  await expect(flow).toHaveValue('40');

  const debug = await stageDebug(page);
  const value = await snapshot(page);
  expect(value.box.right).toBeLessThanOrEqual(1280 - debug.insets.right + 1);
  expect(value.box.bottom).toBeLessThanOrEqual(800 - debug.insets.bottom + 1);

  await revealHud(page);
  await settings.getByRole('button', { name: 'Hide controls' }).click();
  await expect(settings).toHaveCount(0);
  await expect(controls).toHaveAttribute('data-open', 'false');
  await expect.poll(async () => (await stageDebug(page)).insets.right).toBe(0);
});

test('applies the three presets from the grouped settings panel and resets state', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/zipper-merge');
  await waitForStageReady(page);
  await revealHud(page);

  const sign = page.locator('[data-slot="zipper-sign"]');
  const consoleBar = page.locator('[data-slot="zipper-console"]');
  await revealHud(page);
  await sign.getByRole('button', { name: /Show details/ }).click();
  await revealHud(page);
  await consoleBar.getByRole('button', { name: 'Settings' }).click();
  const presets = page.locator('#merge-settings-desktop').getByRole('group', { name: 'Scenarios' });

  const freeForAll = presets.getByRole('button', { name: 'Free-for-all' });
  await freeForAll.click();
  await expect(freeForAll).toHaveAttribute('aria-pressed', 'true');
  await expect(sign).toContainText('Free-for-all');
  await expect.poll(async () => (await snapshot(page)).takeTurns).toBe(false);
  await expect.poll(async () => (await snapshot(page)).mergeAt).toBe(100);
  await expect.poll(async () => (await snapshot(page)).flowSetting).toBe(48);

  await revealHud(page);
  const early = presets.getByRole('button', { name: 'Merge early' });
  await early.click();
  await expect(early).toHaveAttribute('aria-pressed', 'true');
  await expect(sign).toContainText('Early merge');
  await expect.poll(async () => (await snapshot(page)).mergeAt).toBe(5);
  await expect.poll(async () => (await snapshot(page)).takeTurns).toBe(true);
  expect((await snapshot(page)).mergePointZ).toBeLessThan(-20);

  await revealHud(page);
  const zipper = presets.getByRole('button', { name: 'Zipper merge' });
  await zipper.click();
  await expect(zipper).toHaveAttribute('aria-pressed', 'true');
  await expect(sign).toContainText('Merge at the cones · Taking turns');
  await expect.poll(async () => (await snapshot(page)).mergeAt).toBe(100);
  await expect.poll(async () => (await snapshot(page)).mergePointZ).toBe(8);
  expect((await snapshot(page)).takeTurns).toBe(true);
});

test('shows Play under reduced motion and follows the theme switch', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.goto('/sim/zipper-merge');
  await waitForStageReady(page);
  const consoleBar = page.locator('[data-slot="zipper-console"]');
  await expect(consoleBar.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect(consoleBar.getByRole('button', { name: 'Pause', exact: true })).toHaveCount(0);
  const pausedAt = (await snapshot(page)).time;
  await page.waitForTimeout(350);
  expect((await snapshot(page)).time).toBe(pausedAt);

  await page
    .locator('[data-slot="hud-top"]')
    .getByRole('button', { name: 'Switch to light theme' })
    .click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await expect(page.locator('[data-slot="zipper-sign"]')).toBeVisible();
  await expect(consoleBar.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
});
