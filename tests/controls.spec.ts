import { expect, test } from '@playwright/test';

test('paints the secondary button on hover', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/styleguide');

  const reset = page.getByRole('button', { name: 'Reset' });
  const background = () => reset.evaluate((element) => getComputedStyle(element).backgroundColor);
  const base = await background();

  await reset.hover();
  await expect.poll(background).not.toBe(base);
  expect(await background()).not.toBe('rgba(0, 0, 0, 0)');
});
