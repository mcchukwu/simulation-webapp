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

async function revealHud(page: Page): Promise<void> {
  const hud = page.locator('[data-hud-visible]');
  await page.mouse.move(1100, 400);
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');
  await page.mouse.move(1104, 404);
}

async function waitForBottomInset(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const debug = (
      window as unknown as { __simHost?: { snapshot(): { insets: { bottom: number } } } }
    ).__simHost?.snapshot();
    return debug !== undefined && debug.insets.bottom > 0;
  });
}

test('folds the bench controls and gauge data and reframes the tank', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/ripple-tank');
  await waitForStageReady(page);
  await revealHud(page);

  const bench = page.locator('[data-slot="tank-bench"]');
  const gauge = page.locator('[data-slot="tank-gauge"]');
  const before = await stageDebug(page);
  await bench.getByRole('button', { name: 'Hide controls' }).click();
  const show = bench.getByRole('button', { name: 'Show controls' });
  await expect(show).toBeVisible();
  await expect(bench.getByLabel('Wave speed value')).toHaveCount(0);
  await expect
    .poll(async () => (await stageDebug(page)).insets.bottom)
    .toBeLessThan(before.insets.bottom - 80);
  const debug = await stageDebug(page);
  const framed = await snapshot(page);
  expect(framed.box.bottom).toBeLessThanOrEqual(800 - debug.insets.bottom + 0.5);

  await revealHud(page);
  await show.click();
  await expect(bench.getByRole('button', { name: 'Hide controls' })).toBeVisible();
  await expect(bench.getByLabel('Wave speed value')).toHaveValue('1.5');
  await expect
    .poll(async () => (await stageDebug(page)).insets.bottom)
    .toBeGreaterThanOrEqual(before.insets.bottom - 1);

  await revealHud(page);
  await gauge.getByRole('button', { name: 'Hide data' }).click();
  const showData = gauge.getByRole('button', { name: 'Show data' });
  await expect(showData).toBeVisible();
  await expect(gauge.getByText('Live tank')).toHaveCount(0);
  await expect
    .poll(async () => (await stageDebug(page)).insets.right)
    .toBeLessThan(before.insets.right - 100);
  const dataDebug = await stageDebug(page);
  const reframed = await snapshot(page);
  expect(reframed.box.right).toBeLessThanOrEqual(1280 - dataDebug.insets.right + 0.5);
  await revealHud(page);
  await showData.click();
  await expect(gauge.getByRole('button', { name: 'Hide data' })).toBeVisible();
  await expect
    .poll(async () => (await stageDebug(page)).insets.right)
    .toBeGreaterThanOrEqual(before.insets.right - 1);
});

test('drops on a click but not on an orbit drag', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/ripple-tank');
  await waitForStageReady(page);
  await revealHud(page);
  await page
    .getByRole('group', { name: 'Presets' })
    .getByRole('button', { name: /Still water/ })
    .click();
  await page.waitForTimeout(4000);

  const start = await snapshot(page);
  expect(start.drops).toBe(0);

  const box = await page.locator('canvas').boundingBox();
  if (!box) throw new Error('canvas has no box');
  const x = box.x + box.width * 0.42;
  const y = box.y + box.height * 0.5;

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y + 40, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  const afterDrag = await snapshot(page);
  expect(afterDrag.drops).toBe(0);

  await page.mouse.click(x, y);
  await page.waitForTimeout(500);
  const afterClick = await snapshot(page);
  expect(afterClick.drops).toBe(1);
  expect(afterClick.energy).toBeGreaterThan(afterDrag.energy);
});

test('refits after a drag when the viewport changes', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/ripple-tank');
  await waitForStageReady(page);
  await page.waitForTimeout(700);

  const box = await page.locator('canvas').boundingBox();
  if (!box) throw new Error('canvas has no box');
  const x = box.x + box.width * 0.35;
  const y = box.y + box.height * 0.45;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 14, y + 6, { steps: 4 });
  await page.mouse.up();

  await page.setViewportSize({ width: 390, height: 844 });
  await waitForBottomInset(page);
  await page.waitForTimeout(600);

  const debug = await stageDebug(page);
  const shot = await snapshot(page);
  expect(shot.box.left).toBeGreaterThanOrEqual(debug.insets.left - 0.5);
  expect(shot.box.right).toBeLessThanOrEqual(390 - debug.insets.right + 0.5);
  expect(shot.box.top).toBeGreaterThanOrEqual(debug.insets.top - 0.5);
  expect(shot.box.bottom).toBeLessThanOrEqual(844 - debug.insets.bottom + 0.5);
});
