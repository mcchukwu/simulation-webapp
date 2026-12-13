import { expect, test } from '@playwright/test';

test('paints the secondary button on hover', async ({ page }) => {
  await page.goto('/styleguide');
  await page.addStyleTag({ content: '* { transition: none !important; }' });

  const reset = page.getByRole('button', { name: 'Reset the scene', exact: true });
  const background = () => reset.evaluate((element) => getComputedStyle(element).backgroundColor);
  const base = await background();

  await reset.hover();
  expect(await background()).not.toBe(base);
  expect(await background()).not.toBe('rgba(0, 0, 0, 0)');
});

test('keeps the disabled cursor reachable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/styleguide');

  const disabled = page.getByRole('button', { name: 'Primary, disabled' }).first();
  await expect(disabled).toBeDisabled();
  await expect(disabled).toHaveCSS('cursor', 'not-allowed');

  await disabled.scrollIntoViewIfNeeded();
  const box = await disabled.boundingBox();
  if (!box) {
    throw new Error('disabled button box not found');
  }

  const hit = await page.evaluate(
    ({ x, y }) => document.elementFromPoint(x, y)?.closest('button')?.textContent ?? null,
    { x: box.x + box.width / 2, y: box.y + box.height / 2 },
  );
  expect(hit).toBe('Disabled');

  const background = () =>
    disabled.evaluate((element) => getComputedStyle(element).backgroundColor);
  const base = await background();
  await disabled.hover();
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
  expect(await background()).toBe(base);
});
