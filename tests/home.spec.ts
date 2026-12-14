import { expect, test } from '@playwright/test';

test.describe('home hero', () => {
  test.describe.configure({ timeout: 60_000 });

  test('shows the headline, metrics and both calls to action', async ({ page }) => {
    await page.goto('/');
    const title = page.getByRole('heading', { level: 1, name: 'Poke the universe.' });
    await expect(title).toBeVisible();
    await expect(page.getByText('1 live simulation · 8 categories')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Enter the lab' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'See chaos unfold' })).toBeVisible();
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
    await expect(page.getByRole('heading', { level: 1, name: 'Poke the universe.' })).toBeVisible();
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
    await page.waitForTimeout(250);
    await expect(hero).toHaveAttribute('data-status', 'live');
    await expect(hero.locator('canvas')).toBeVisible();
  });

  test('adapts the theme without losing the galaxy', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('[data-slot="hero"]');
    await expect(hero).toHaveAttribute('data-status', 'live', { timeout: 20_000 });
    await page.getByRole('button', { name: /Switch to .* theme/ }).click();
    await expect(hero).toHaveAttribute('data-status', 'live');
    await expect(hero.locator('canvas')).toBeVisible();
  });

  test('blends the header into the hero at the top, then glasses it on scroll', async ({
    page,
  }) => {
    await page.goto('/');
    const header = page.locator('[data-slot="site-header"]');
    await expect(header).toHaveAttribute('data-over-hero', 'true');
    const transparent = await header.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    expect(transparent).toBe('rgba(0, 0, 0, 0)');

    await page.evaluate(() => window.scrollTo(0, 500));
    await expect(header).not.toHaveAttribute('data-over-hero', 'true');
    const glass = await header.evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(glass).not.toBe('rgba(0, 0, 0, 0)');
  });

  test('turns the disk on a drag without selecting the headline', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('[data-slot="hero"]');
    await expect(hero).toHaveAttribute('data-status', 'live', { timeout: 20_000 });

    const box = await hero.boundingBox();
    if (!box) throw new Error('hero box not found');
    await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.3);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.36, { steps: 16 });
    await page.mouse.up();

    const selected = await page.evaluate(() => window.getSelection()?.toString() ?? '');
    expect(selected).toBe('');
    await expect(hero).toHaveAttribute('data-status', 'live');
  });

  test('stacks the footer links above the copyright on phones', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const footer = page.locator('footer');
    const social = footer.getByRole('navigation', { name: 'Social' });
    const copy = footer.getByText('MIT licensed. Built in the open.');
    await expect(social).toBeVisible();
    const socialBox = await social.boundingBox();
    const copyBox = await copy.boundingBox();
    if (!socialBox || !copyBox) throw new Error('footer boxes not found');

    expect(socialBox.y + socialBox.height).toBeLessThanOrEqual(copyBox.y);
    expect(Math.abs(socialBox.x + socialBox.width / 2 - 195)).toBeLessThan(12);
    expect(Math.abs(copyBox.x + copyBox.width / 2 - 195)).toBeLessThan(12);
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

      await expect(page.getByRole('link', { name: 'Enter the lab' })).toBeInViewport();
      await expect(page.getByRole('link', { name: 'See chaos unfold' })).toBeInViewport();
      await expect(
        page.getByRole('heading', { level: 1, name: 'Poke the universe.' }),
      ).toBeInViewport();
    });
  }
});
