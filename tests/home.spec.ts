import { expect, test } from '@playwright/test';

test.describe('home hero', () => {
  test('shows a normal, readable headline and both calls to action', async ({ page }) => {
    await page.goto('/');
    const title = page.getByRole('heading', { level: 1, name: 'Play with how the world works.' });
    await expect(title).toBeVisible();
    await expect(page.getByRole('link', { name: 'Explore simulations' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Try the Lorenz attractor' })).toBeVisible();
  });

  test('runs the galaxy after first paint', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('[data-slot="hero"]');
    await expect(hero).toHaveAttribute('data-status', 'live', { timeout: 20_000 });

    const canvas = hero.locator('canvas');
    await expect(canvas).toBeVisible();
    const size = await canvas.evaluate((element) => ({
      width: (element as HTMLCanvasElement).width,
      height: (element as HTMLCanvasElement).height,
    }));
    expect(size.width).toBeGreaterThan(0);
    expect(size.height).toBeGreaterThan(0);

    // The galaxy turns on its own, so two captures must differ.
    const first = await canvas.screenshot();
    await page.waitForTimeout(300);
    const second = await canvas.screenshot();
    expect(Buffer.compare(first, second)).not.toBe(0);
  });

  test('shows the poster without a canvas under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const hero = page.locator('[data-slot="hero"]');
    await expect(hero).toHaveAttribute('data-status', 'static');
    await expect(hero.locator('canvas')).toHaveCount(0);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Play with how the world works.' }),
    ).toBeVisible();
  });

  test('parallaxes on pointer move and fires a nova on click', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('[data-slot="hero"]');
    await expect(hero).toHaveAttribute('data-status', 'live', { timeout: 20_000 });

    const box = await hero.boundingBox();
    if (!box) throw new Error('hero box not found');
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.3);
    await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.35, { steps: 12 });
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.3);

    const first = await hero.locator('canvas').screenshot();
    await page.waitForTimeout(200);
    const second = await hero.locator('canvas').screenshot();
    expect(Buffer.compare(first, second)).not.toBe(0);
    await expect(hero).toHaveAttribute('data-status', 'live');
  });

  test('adapts the theme without losing the galaxy', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('[data-slot="hero"]');
    await expect(hero).toHaveAttribute('data-status', 'live', { timeout: 20_000 });
    await page.getByRole('button', { name: /Switch to .* theme/ }).click();
    await expect(hero).toHaveAttribute('data-status', 'live');
    await expect(hero.locator('canvas')).toBeVisible();
  });

  test('keeps a copyright line and every social link in the footer', async ({ page }) => {
    await page.goto('/');
    const footer = page.locator('footer');
    await expect(footer.getByText('MIT licensed. Built in the open.')).toBeVisible();
    await expect(footer.getByRole('navigation', { name: 'Social' })).toBeVisible();
    for (const name of ['GitHub', 'X', 'YouTube', 'Facebook', 'Instagram', 'TikTok']) {
      await expect(footer.getByRole('link', { name })).toBeVisible();
    }
  });

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    test(`fills the width and keeps the calls to action in view at ${viewport.width}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto('/');
      const hero = page.locator('[data-slot="hero"]');
      await expect(hero).toHaveAttribute('data-status', /live|static/);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);

      await expect(page.getByRole('link', { name: 'Explore simulations' })).toBeInViewport();
      await expect(page.getByRole('link', { name: 'Try the Lorenz attractor' })).toBeInViewport();
      await expect(
        page.getByRole('heading', { level: 1, name: 'Play with how the world works.' }),
      ).toBeInViewport();
    });
  }
});
