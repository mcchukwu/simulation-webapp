import { expect, test } from '@playwright/test';
import { waitForStageReady } from './support/stage';
import { revealHud } from './support/traffic';
import { zipperSnapshot as snapshot } from './support/zipper';

test.describe.configure({ timeout: 120_000 });

test('drags the cones to move the merge earlier', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/zipper-merge');
  await waitForStageReady(page);
  await revealHud(page);
  await page.waitForTimeout(250);

  const canvas = await page.locator('canvas').boundingBox();
  if (!canvas) throw new Error('canvas has no box');
  const before = await snapshot(page);
  expect(before.mergeAt).toBe(100);
  const startX = canvas.x + before.handle.x;
  const startY = canvas.y + before.handle.y;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 150, startY - 150, { steps: 12 });
  await page.mouse.up();

  await expect.poll(async () => (await snapshot(page)).mergeAt).toBeLessThan(before.mergeAt - 10);
  const after = await snapshot(page);
  expect(after.mergePointZ).toBeLessThan(before.mergePointZ - 5);
  expect(after.handle.y).toBeLessThan(before.handle.y);
  await revealHud(page);
  const report = page.locator('[data-slot="zipper-sign"]');
  await report.getByRole('button', { name: /Show details/ }).click();
  await expect(report).toContainText(/Early merge|Mid-way merge/);
  expect(after.waves).toBe(before.waves);

  await revealHud(page);
  await page
    .locator('[data-slot="zipper-console"]')
    .getByRole('button', { name: 'Settings' })
    .click();
  await revealHud(page);
  await page
    .locator('#merge-settings-desktop')
    .getByRole('group', { name: 'Scenarios' })
    .getByRole('button', { name: 'Zipper merge' })
    .click();
  await expect.poll(async () => (await snapshot(page)).mergeAt).toBe(100);
});

test('waves a car in with the button and by tapping a car on the road', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/zipper-merge');
  await waitForStageReady(page);
  await revealHud(page);

  const consoleBar = page.locator('[data-slot="zipper-console"]');
  await consoleBar.getByRole('button', { name: 'Wave one in' }).click();
  await expect.poll(async () => (await snapshot(page)).waves).toBe(1);

  await revealHud(page);
  await consoleBar.getByRole('button', { name: 'Pause' }).click();
  await expect(consoleBar.getByRole('button', { name: 'Play' })).toBeVisible();
  const paused = await snapshot(page);
  const target = paused.points.find(
    (point) => point.x > 120 && point.x < 1120 && point.y > 230 && point.y < 680,
  );
  if (!target) throw new Error('no car point clear of the HUD');
  const canvas = await page.locator('canvas').boundingBox();
  if (!canvas) throw new Error('canvas has no box');
  await page.mouse.click(canvas.x + target.x, canvas.y + target.y);
  await expect.poll(async () => (await snapshot(page)).waves).toBe(2);

  await page.mouse.click(canvas.x + 640, canvas.y + 420);
  await page.waitForTimeout(200);
  expect((await snapshot(page)).waves).toBe(2);
});

test('free-for-all traffic produces causal complaints, horns and bubbles clear of the HUD', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/zipper-merge');
  await waitForStageReady(page);
  await revealHud(page);
  await page
    .locator('[data-slot="zipper-console"]')
    .getByRole('button', { name: 'Settings' })
    .click();
  await revealHud(page);
  const settings = page.locator('#merge-settings-desktop');
  await settings
    .getByRole('group', { name: 'Scenarios' })
    .getByRole('button', { name: 'Free-for-all' })
    .click();
  await revealHud(page);
  await settings.getByRole('button', { name: 'Hide controls' }).click();

  await page.waitForFunction(
    () => {
      const value = (
        window as unknown as {
          __zipperMerge?: { snapshot(): { conflicts: number; bubbles: unknown[]; horns: number } };
        }
      ).__zipperMerge?.snapshot();
      return (
        value !== undefined && value.conflicts >= 1 && value.bubbles.length >= 1 && value.horns >= 1
      );
    },
    undefined,
    { timeout: 30_000 },
  );

  const value = await snapshot(page);
  expect(value.takeTurns).toBe(false);
  expect(value.conflicts).toBeGreaterThan(0);
  expect(value.horns).toBeGreaterThan(0);
  expect(value.bubbles.length).toBeLessThanOrEqual(2);
  const signBox = await page.locator('[data-slot="zipper-sign"]').boundingBox();
  const consoleBox = await page.locator('[data-slot="zipper-console"]').boundingBox();
  if (!signBox || !consoleBox) throw new Error('HUD boxes not found');
  for (const bubble of value.bubbles) {
    expect(['Hey!', 'Cut in?', 'Seriously?', 'Watch it!', 'No fair!', 'Too close!']).toContain(
      bubble.text,
    );
    expect(bubble.tone).toBe('warning');
    const box = {
      left: bubble.x - bubble.width / 2,
      right: bubble.x + bubble.width / 2,
      top: bubble.y - bubble.height / 2,
      bottom: bubble.y + bubble.height / 2,
    };
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(1280);
    expect(box.top).toBeGreaterThanOrEqual(0);
    expect(box.bottom).toBeLessThanOrEqual(800);
    const overlapsSign =
      box.left < signBox.x + signBox.width &&
      box.right > signBox.x &&
      box.top < signBox.y + signBox.height &&
      box.bottom > signBox.y;
    const overlapsConsole =
      box.left < consoleBox.x + consoleBox.width &&
      box.right > consoleBox.x &&
      box.top < consoleBox.y + consoleBox.height &&
      box.bottom > consoleBox.y;
    expect(overlapsSign).toBe(false);
    expect(overlapsConsole).toBe(false);
  }

  await revealHud(page);
  const consoleBar = page.locator('[data-slot="zipper-console"]');
  await consoleBar.getByRole('button', { name: 'Pause' }).click();
  const paused = await snapshot(page);
  expect(paused.conflicts).toBeGreaterThan(0);
  await consoleBar.getByRole('button', { name: 'Reset' }).click();
  await expect
    .poll(async () => {
      const next = await snapshot(page);
      return next.conflicts === 0 && next.bubbles.length === 0 && next.horns === 0;
    })
    .toBe(true);
});
