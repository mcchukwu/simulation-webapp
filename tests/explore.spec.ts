import { expect, test } from '@playwright/test';

test.describe('explore and category pages', () => {
  test('filters by search and shows the no matches state', async ({ page }) => {
    await page.goto('/explore');
    await expect(page).toHaveTitle('Explore simulations | Twirlab');
    const cards = page.locator('[data-slot="simulation-card"]');
    const total = await cards.count();
    expect(total).toBeGreaterThan(1);
    await expect(page.getByRole('status')).toHaveText(`${total} simulations`);

    const search = page.getByLabel('Search', { exact: true });
    await search.fill('lorenz');
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText('Lorenz attractor');
    await expect(page.getByRole('status')).toHaveText('1 simulation');

    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect(search).toHaveValue('');
    await expect(cards).toHaveCount(total);

    await search.fill('zzzz no match');
    await expect(cards).toHaveCount(0);
    await expect(page.getByText('No matches')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).first().click();
    await expect(search).toHaveValue('');
    await expect(cards).toHaveCount(total);
  });

  test('filters by category chip and shows an empty field state', async ({ page }) => {
    await page.goto('/explore');
    const cards = page.locator('[data-slot="simulation-card"]');
    const total = await cards.count();
    const group = page.getByRole('group', { name: 'Category' });
    const all = group.getByRole('button', { name: /^All/ });
    await expect(all).toHaveAttribute('aria-pressed', 'true');

    const electric = group.getByRole('button', { name: /^Electricity and magnetism/ });
    await electric.click();
    await expect(electric).toHaveAttribute('aria-pressed', 'true');
    await expect(all).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByText('Nothing in Electricity and magnetism yet')).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: '0 simulations' })).toBeVisible();

    await page.getByRole('button', { name: 'Show every simulation' }).click();
    await expect(all).toHaveAttribute('aria-pressed', 'true');
    await expect(cards).toHaveCount(total);

    await group.getByRole('button', { name: /^Chaos/ }).click();
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText('Lorenz attractor');
    await expect(page.getByRole('status')).toHaveText('1 simulation');
  });

  test('sets titles and shows category empty and unknown states', async ({ page }) => {
    await page.goto('/category/chaos');
    await expect(page).toHaveTitle('Chaos | Twirlab');
    await expect(page.getByRole('heading', { level: 1, name: 'Chaos' })).toBeVisible();
    await expect(page.locator('[data-slot="simulation-card"]').first()).toContainText(
      'Lorenz attractor',
    );

    await page.goto('/category/electricity-and-magnetism');
    await expect(page).toHaveTitle('Electricity and magnetism | Twirlab');
    await expect(page.getByText('Nothing here yet')).toBeVisible();

    await page.goto('/category/no-such-field');
    await expect(page).toHaveTitle('Category not found | Twirlab');
    await expect(page.getByRole('heading', { level: 1, name: 'Category not found' })).toBeVisible();
  });
});
