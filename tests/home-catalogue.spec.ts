import { expect, test } from '@playwright/test';

test.describe('home catalogue', () => {
  test('links the Lorenz card with its category, difficulty and summary', async ({ page }) => {
    await page.goto('/');
    const section = page.locator('[data-slot="home-sections"]');
    await expect(section.getByRole('heading', { level: 2, name: 'Play now' })).toBeVisible();

    const card = section.getByRole('link', { name: /Lorenz attractor/ });
    await expect(card).toHaveAttribute('href', '/sim/lorenz');
    await expect(card.getByText('Chaos', { exact: true })).toBeVisible();
    await expect(card.getByText('Intermediate', { exact: true })).toBeVisible();
    await expect(card.getByText(/thousandth apart/)).toBeVisible();
  });

  test('links every category card and shows its simulation count', async ({ page }) => {
    await page.goto('/');
    const section = page.locator('[data-slot="home-sections"]');
    await expect(section.getByRole('heading', { level: 2, name: 'Categories' })).toBeVisible();

    const cards = section.locator('[data-slot="category-card"]');
    expect(await cards.count()).toBeGreaterThan(0);
    const tags = await cards.evaluateAll((elements) => elements.map((element) => element.tagName));
    expect(tags.every((tag) => tag === 'A')).toBe(true);

    const chaos = cards.filter({ hasText: 'Chaos' });
    await expect(chaos).toHaveAttribute('href', '/category/chaos');
    await expect(chaos.getByText('Tiny causes, enormous effects.')).toBeVisible();

    const simulationCards = section.locator('[data-slot="simulation-card"]');
    const badgeCategories = await simulationCards.evaluateAll((elements) =>
      elements.map(
        (element) => element.querySelector('[data-slot="badge"]')?.textContent?.trim() ?? '',
      ),
    );
    const tally = new Map<string, number>();
    for (const category of badgeCategories) {
      tally.set(category, (tally.get(category) ?? 0) + 1);
    }

    const titles = await cards.locator('[data-slot="card-title"]').allTextContents();
    expect(titles.length).toBe(await cards.count());
    for (let index = 0; index < titles.length; index += 1) {
      const count = tally.get(titles[index]!.trim()) ?? 0;
      const label = count === 1 ? '1 simulation' : `${count} simulations`;
      await expect(cards.nth(index).getByText(label, { exact: true })).toBeVisible();
    }
  });

  test('invites contributors with a link to the guide', async ({ page }) => {
    await page.goto('/');
    const section = page.locator('[data-slot="home-sections"]');
    await expect(
      section.getByRole('heading', { level: 2, name: 'Build the next scene.' }),
    ).toBeVisible();
    const link = section.getByRole('link', { name: 'Read the contributor guide' });
    await expect(link).toHaveAttribute('href', /\/blob\/main\/CONTRIBUTING\.md$/);
  });

  test('uses CSS decoration only, with no images or extra canvases', async ({ page }) => {
    await page.goto('/');
    const section = page.locator('[data-slot="home-sections"]');
    await expect(section.locator('img, canvas')).toHaveCount(0);
    await expect(
      section.locator('[data-slot="category-card"] .category-glow').first(),
    ).toBeVisible();
  });

  test('keeps cards inside the content width with 3 and 4 columns on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const section = page.locator('[data-slot="home-sections"]');
    const box = await section.boundingBox();
    if (!box) throw new Error('home sections box not found');
    expect(box.width).toBeLessThanOrEqual(1200);

    for (const [slot, columns] of [
      ['simulation-grid', 3],
      ['category-grid', 4],
    ] as const) {
      const count = await section
        .locator(`[data-slot="${slot}"]`)
        .evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length);
      expect(count).toBe(columns);
    }
  });

  test('stacks the cards in one column on phones', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const section = page.locator('[data-slot="home-sections"]');

    for (const slot of ['simulation-grid', 'category-grid'] as const) {
      const count = await section
        .locator(`[data-slot="${slot}"]`)
        .evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length);
      expect(count).toBe(1);
    }
  });

  test('shows a visible focus ring on a card link', async ({ page }) => {
    await page.goto('/');
    const card = page.locator('[data-slot="simulation-card"]').first();
    await card.focus();

    const focus = await card.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        visible: element.matches(':focus-visible'),
        style: style.outlineStyle,
        width: Number.parseFloat(style.outlineWidth),
      };
    });

    expect(focus.visible).toBe(true);
    expect(focus.style).not.toBe('none');
    expect(focus.width).toBeGreaterThanOrEqual(2);
  });
});
