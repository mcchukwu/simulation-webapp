import { expect, test } from '@playwright/test';

for (const width of [360, 375, 390]) {
  test(`keeps the Gravity number box on the slider row at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/styleguide');
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    const gravity = page.locator('[data-slot="number-slider"]').filter({ hasText: 'Gravity' });
    const row = gravity.locator('[data-slot="number-slider-row"]');
    const input = gravity.getByLabel('Gravity value');
    const slider = gravity.locator('[data-slot="slider"]');

    await expect(input).toBeVisible();
    const [rowBox, inputBox, sliderBox] = await Promise.all([
      row.boundingBox(),
      input.boundingBox(),
      slider.boundingBox(),
    ]);

    if (!rowBox || !inputBox || !sliderBox) {
      throw new Error('number slider boxes not found');
    }

    expect(rowBox.height).toBeLessThan(80);
    expect(sliderBox.y).toBeLessThan(rowBox.y + rowBox.height / 2);
    expect(inputBox.y).toBeGreaterThanOrEqual(rowBox.y);
    expect(inputBox.y).toBeLessThan(rowBox.y + rowBox.height / 2);
    expect(inputBox.y + inputBox.height).toBeLessThanOrEqual(rowBox.y + rowBox.height);
  });
}
