import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
  { width: 360, height: 740 },
  { width: 320, height: 640 },
  { width: 844, height: 390 },
];

for (const viewport of VIEWPORTS) {
  test(`fills the stage below the header at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto('/sim/lorenz');
    await page.evaluate(() => document.fonts.ready);
    const heading = page.getByRole('heading', { name: 'Lorenz attractor' });
    await expect(heading).toBeVisible();

    const [headerBox, stageBox, cardBox, hintBox] = await Promise.all([
      page.locator('header').boundingBox(),
      page.locator('main > div').first().boundingBox(),
      heading.locator('..').boundingBox(),
      viewport.width >= 1100
        ? page.locator('[data-slot="stage-hint"]').boundingBox()
        : Promise.resolve(null),
    ]);

    if (!headerBox || !stageBox || !cardBox) {
      throw new Error('stage boxes not found');
    }

    const published = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--header-height').trim(),
    );

    expect(parseFloat(published)).toBeCloseTo(headerBox.height, 0);
    expect(stageBox.y).toBeCloseTo(headerBox.y + headerBox.height, 0);
    expect(stageBox.height).toBeCloseTo(viewport.height - headerBox.height, 0);
    expect(stageBox.y + stageBox.height).toBeLessThanOrEqual(viewport.height + 0.5);
    if (hintBox) {
      expect(hintBox.y).toBeGreaterThanOrEqual(stageBox.y);
      expect(hintBox.y).toBeGreaterThanOrEqual(cardBox.y + cardBox.height);
      expect(hintBox.y + hintBox.height).toBeLessThanOrEqual(viewport.height);
    } else {
      expect(await page.locator('[data-slot="stage-hint"]').count()).toBe(0);
    }

    const footerTop = await page
      .locator('footer')
      .evaluate((element) => element.getBoundingClientRect().top);
    expect(footerTop).toBeGreaterThanOrEqual(viewport.height - 0.5);
  });
}

test('hides the desktop orbit hint when the stage is too short', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 200 });
  await page.goto('/sim/lorenz');
  await page.evaluate(() => document.fonts.ready);

  const heading = page.getByRole('heading', { name: 'Lorenz attractor' });
  await expect(heading).toBeVisible();

  await expect(page.locator('[data-slot="stage-hint"]')).toBeHidden();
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
