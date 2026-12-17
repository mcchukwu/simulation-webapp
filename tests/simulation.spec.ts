import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
  { width: 360, height: 740 },
  { width: 320, height: 640 },
  { width: 844, height: 390 },
];

for (const viewport of VIEWPORTS) {
  test(`fills the viewport with the stage at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto('/sim/lorenz');
    await page.evaluate(() => document.fonts.ready);
    const heading = page.getByRole('heading', { name: 'Lorenz attractor' });
    await expect(heading).toBeVisible();

    const [stageBox, barBox, cardBox, chromeBox] = await Promise.all([
      page.locator('main > div').first().boundingBox(),
      page.locator('[data-slot="hud-top"]').boundingBox(),
      heading.locator('..').boundingBox(),
      viewport.width >= 1100
        ? page.locator('[data-slot="lorenz-telemetry"]').boundingBox()
        : page.locator('[data-slot="lorenz-readout"]').boundingBox(),
    ]);

    if (!stageBox || !barBox || !cardBox || !chromeBox) {
      throw new Error('stage boxes not found');
    }

    const published = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--header-height').trim(),
    );

    expect(parseFloat(published)).toBe(0);
    expect(stageBox.y).toBeCloseTo(0, 0);
    expect(stageBox.height).toBeCloseTo(viewport.height, 0);
    expect(stageBox.y + stageBox.height).toBeLessThanOrEqual(viewport.height + 0.5);
    expect(barBox.y).toBeCloseTo(stageBox.y, 0);
    expect(cardBox.y).toBeGreaterThanOrEqual(barBox.y);
    expect(cardBox.y + cardBox.height).toBeLessThanOrEqual(barBox.y + barBox.height);
    expect(chromeBox.y).toBeGreaterThanOrEqual(barBox.y);
    expect(chromeBox.y + chromeBox.height).toBeLessThanOrEqual(viewport.height);
    expect(await page.locator('[data-slot="stage-hint"]').count()).toBe(0);

    expect(await page.locator('[data-slot="site-header"]').count()).toBe(0);
    expect(await page.locator('footer').count()).toBe(0);
  });
}

test('keeps the custom panels inside a very short stage', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 200 });
  await page.goto('/sim/lorenz');
  await page.evaluate(() => document.fonts.ready);

  const heading = page.getByRole('heading', { name: 'Lorenz attractor' });
  await expect(heading).toBeVisible();

  const [telemetry, dock, transport] = await Promise.all([
    page.locator('[data-slot="lorenz-telemetry"]').boundingBox(),
    page.locator('[data-slot="parameter-dock"]').boundingBox(),
    page.locator('[data-slot="lorenz-transport"]').boundingBox(),
  ]);
  if (!telemetry || !dock || !transport) throw new Error('panel boxes not found');
  expect(telemetry.y + telemetry.height).toBeLessThanOrEqual(200);
  expect(dock.y + dock.height).toBeLessThanOrEqual(200);
  expect(transport.y + transport.height).toBeLessThanOrEqual(200);
  expect(telemetry.x + telemetry.width).toBeLessThan(dock.x);
  expect(transport.x + transport.width).toBeLessThan(dock.x);
});

test('mounts the Lorenz attractor without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/sim/lorenz');
  await expect(page.getByRole('heading', { name: 'Lorenz attractor' })).toBeVisible();

  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  await expect(page.getByText('Loading the simulation...')).toHaveCount(0);

  const box = await canvas.boundingBox();
  expect(box?.width).toBeGreaterThan(300);
  expect(box?.height).toBeGreaterThan(300);
  expect(errors).toEqual([]);
});

test('reports a slug that does not exist', async ({ page }) => {
  await page.goto('/sim/not-a-simulation');
  const heading = page.getByRole('heading', { name: 'Simulation not found' });
  await expect(heading).toBeVisible();

  const box = await heading.boundingBox();
  expect(box?.x ?? 0).toBeGreaterThanOrEqual(16);
});
