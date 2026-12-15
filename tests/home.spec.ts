import { expect, test, type Page } from '@playwright/test';

interface HeroSnapshot {
  rotationX: number;
  rotationZ: number;
  cameraX: number;
  cameraY: number;
  novaCount: number;
  clearColor: string;
  clearAlpha: number;
  builds: string[];
  frames: number;
  renders: number;
}

type HeroWindow = Window & { __heroHandle?: { snapshot(): HeroSnapshot } };

async function waitForHero(page: Page): Promise<void> {
  await page.waitForFunction(() => Boolean((window as unknown as HeroWindow).__heroHandle));
}

async function heroState(page: Page): Promise<HeroSnapshot> {
  return page.evaluate(() => (window as unknown as HeroWindow).__heroHandle!.snapshot());
}

async function cssToken(page: Page, name: string): Promise<string> {
  return page.evaluate(
    (token) => getComputedStyle(document.documentElement).getPropertyValue(token).trim(),
    `--${name}`,
  );
}

test.describe('home hero', () => {
  test.describe.configure({ timeout: 60_000 });

  test('shows the headline, metrics and both calls to action', async ({ page }) => {
    await page.goto('/');
    const title = page.getByRole('heading', { level: 1, name: 'Poke the universe.' });
    await expect(title).toBeVisible();
    const simulations = await page.locator('[data-slot="simulation-card"]').count();
    const categories = await page.locator('[data-slot="category-card"]').count();
    await expect(
      page.getByText(new RegExp(`^${simulations} live simulations? · ${categories} categories?$`)),
    ).toBeVisible();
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
    await waitForHero(page);

    const box = await hero.boundingBox();
    if (!box) throw new Error('hero box not found');
    const before = await heroState(page);
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.3);
    await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.35, { steps: 12 });
    await expect
      .poll(async () => (await heroState(page)).cameraX, { timeout: 5_000 })
      .toBeGreaterThan(before.cameraX + 0.02);

    const beforeClick = await heroState(page);
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.3);
    await expect
      .poll(async () => (await heroState(page)).novaCount)
      .toBe(beforeClick.novaCount + 1);
    await expect(hero.locator('canvas')).toBeVisible();
  });

  test('adapts the theme without losing the galaxy', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('[data-slot="hero"]');
    await expect(hero).toHaveAttribute('data-status', 'live', { timeout: 20_000 });
    await waitForHero(page);

    const before = await heroState(page);
    expect(before.clearColor.toLowerCase()).toBe((await cssToken(page, 'bg')).toLowerCase());
    await page.getByRole('button', { name: /Switch to .* theme/ }).click();
    await expect
      .poll(async () => (await heroState(page)).clearColor.toLowerCase())
      .not.toBe(before.clearColor.toLowerCase());
    expect((await heroState(page)).clearColor.toLowerCase()).toBe(
      (await cssToken(page, 'bg')).toLowerCase(),
    );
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
    await waitForHero(page);

    const before = await heroState(page);
    const box = await hero.boundingBox();
    if (!box) throw new Error('hero box not found');
    await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.3);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.36, { steps: 16 });
    await page.mouse.up();

    const after = await heroState(page);
    expect(Math.abs(after.rotationZ - before.rotationZ)).toBeGreaterThan(0.05);
    expect(Math.abs(after.rotationX - before.rotationX)).toBeGreaterThan(0.001);

    const selected = await page.evaluate(() => window.getSelection()?.toString() ?? '');
    expect(selected).toBe('');
    await expect(hero).toHaveAttribute('data-status', 'live');
  });

  test('uses one 5px threshold for tap and drag', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('[data-slot="hero"]');
    await expect(hero).toHaveAttribute('data-status', 'live', { timeout: 20_000 });
    await waitForHero(page);

    const box = await hero.boundingBox();
    if (!box) throw new Error('hero box not found');
    const x = box.x + box.width * 0.4;
    const y = box.y + box.height * 0.3;
    const beforeTap = await heroState(page);

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 4, y);
    await page.mouse.up();
    await expect.poll(async () => (await heroState(page)).novaCount).toBe(beforeTap.novaCount + 1);

    const beforeDrag = await heroState(page);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 10, y + 2);
    await page.mouse.up();
    const afterDrag = await heroState(page);
    expect(afterDrag.novaCount).toBe(beforeDrag.novaCount);
    expect(Math.abs(afterDrag.rotationZ - beforeDrag.rotationZ)).toBeGreaterThan(0.01);
  });

  test('lets the headline and paragraph be selected', async ({ page }) => {
    await page.goto('/');
    const paragraph = page.getByText(
      'An open-source lab of simulations for the systems behind everyday life.',
    );
    await paragraph.click({ clickCount: 3 });
    const selected = await page.evaluate(() => window.getSelection()?.toString() ?? '');
    expect(selected).toContain('open-source lab');
  });

  test('does not render twice for one pointer move', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('[data-slot="hero"]');
    await expect(hero).toHaveAttribute('data-status', 'live', { timeout: 20_000 });
    await waitForHero(page);

    const box = await hero.boundingBox();
    if (!box) throw new Error('hero box not found');
    await page.waitForTimeout(500);
    const before = await heroState(page);
    for (let step = 0; step < 12; step += 1) {
      await page.mouse.move(box.x + 120 + step * 12, box.y + 120);
    }
    await page.waitForTimeout(150);
    const after = await heroState(page);

    expect(after.frames).toBeGreaterThan(before.frames);
    expect(after.renders - before.renders).toBeLessThanOrEqual(after.frames - before.frames + 1);
  });

  test('starts at the medium galaxy tier instead of building high first', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('[data-slot="hero"]');
    await expect(hero).toHaveAttribute('data-status', 'live', { timeout: 20_000 });
    await waitForHero(page);

    expect((await heroState(page)).builds[0]).toBe('medium');
    await page.waitForTimeout(1_500);
    expect((await heroState(page)).builds).not.toContain('high');
  });

  test('keeps the primary sheen under the label', async ({ page }) => {
    await page.goto('/');
    const action = page.getByRole('link', { name: 'Enter the lab' });
    await expect(action).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const zIndex = await action.evaluate((element) => getComputedStyle(element, '::after').zIndex);
    expect(zIndex).toBe('-1');

    const duration = await action.evaluate((element) => {
      const sheen = document.getAnimations().find((animation) => {
        const effect = animation.effect;
        return (
          effect instanceof KeyframeEffect &&
          effect.target === element &&
          effect.pseudoElement === '::after'
        );
      });
      if (!sheen) return null;
      sheen.pause();
      sheen.currentTime = 1000;
      return Number((sheen.effect as KeyframeEffect).getTiming().duration);
    });
    expect(duration).toBe(6500);

    const nextFrame = () =>
      page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
    await nextFrame();
    const rest = await action.screenshot();

    await action.evaluate((element) => {
      const effect = document.getAnimations().find((animation) => {
        const target = animation.effect;
        return (
          target instanceof KeyframeEffect &&
          target.target === element &&
          target.pseudoElement === '::after'
        );
      });
      if (effect) effect.currentTime = 4500;
    });
    await nextFrame();
    const sweep = await action.screenshot();
    expect(Buffer.compare(rest, sweep)).not.toBe(0);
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

  test('keeps a copyright line and only real social links in the footer', async ({ page }) => {
    await page.goto('/');
    const footer = page.locator('footer');
    await expect(footer.getByText('MIT licensed. Built in the open.')).toBeVisible();
    const social = footer.getByRole('navigation', { name: 'Social' });
    await expect(social).toBeVisible();
    await expect(social.getByRole('link')).toHaveCount(1);
    await expect(footer.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/mcchukwu/twirlab',
    );
    for (const name of ['X', 'YouTube', 'Facebook', 'Instagram', 'TikTok']) {
      await expect(footer.getByRole('link', { name })).toHaveCount(0);
    }
  });

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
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

      const heroBox = await hero.boundingBox();
      if (!heroBox) throw new Error('hero box not found');
      expect(heroBox.height).toBeLessThanOrEqual(viewport.height + 0.5);
      await expect(page.getByRole('link', { name: 'Enter the lab' })).toBeInViewport();
      await expect(page.getByRole('link', { name: 'See chaos unfold' })).toBeInViewport();
      await expect(
        page.getByRole('heading', { level: 1, name: 'Poke the universe.' }),
      ).toBeInViewport();
    });
  }
});
