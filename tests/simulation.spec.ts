import { expect, test } from '@playwright/test';

test('mounts the Lorenz attractor without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/sim/lorenz');
  await expect(page.getByRole('heading', { name: 'Lorenz attractor' })).toBeVisible();

  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  await expect(page.getByText('Loading the attractor...')).toHaveCount(0);

  const box = await canvas.boundingBox();
  expect(box?.width).toBeGreaterThan(300);
  expect(box?.height).toBeGreaterThan(300);
  expect(errors).toEqual([]);
});

test('reports a slug that does not exist', async ({ page }) => {
  await page.goto('/sim/not-a-simulation');
  await expect(page.getByRole('heading', { name: 'Simulation not found' })).toBeVisible();
});
