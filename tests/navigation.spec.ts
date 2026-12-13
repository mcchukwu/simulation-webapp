import { expect, test } from '@playwright/test';

test('marks the current header item with a soft surface', async ({ page }) => {
  await page.goto('/explore');
  const nav = page.getByRole('navigation', { name: 'Primary' });
  const explore = nav.getByRole('link', { name: 'Explore' });
  await expect(explore).toHaveAttribute('aria-current', 'page');

  await page.addStyleTag({ content: '* { transition: none !important; }' });
  const background = await explore.evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(background).not.toBe('rgba(0, 0, 0, 0)');
});

test('shares the same navigation pieces in the style guide', async ({ page }) => {
  await page.goto('/styleguide');
  const section = page.locator('#sg-navigation').locator('../..');
  const current = section.getByRole('link', { name: 'Current section' });
  await expect(current).toHaveAttribute('aria-current', 'page');

  await page.addStyleTag({ content: '* { transition: none !important; }' });
  const background = await current.evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(background).not.toBe('rgba(0, 0, 0, 0)');
  await expect(section.getByRole('link', { name: 'Browse every simulation' })).toBeVisible();
});

test('shows both edge key states in the style guide', async ({ page }) => {
  await page.goto('/styleguide');
  await expect(page.getByRole('button', { name: 'Previous simulation' })).toBeDisabled();
  const next = page.getByRole('button', { name: 'Next simulation: Wave Function Collapse' });
  await expect(next).toBeVisible();
  await expect(next).toBeEnabled();
});
