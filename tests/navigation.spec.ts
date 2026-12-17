import { expect, test, type Page } from '@playwright/test';

async function accentColour(page: Page): Promise<string> {
  return page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--accent)';
    document.body.appendChild(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  });
}

test('marks the current header item with the accent', async ({ page }) => {
  await page.goto('/explore');
  const nav = page.getByRole('navigation', { name: 'Primary' });
  const explore = nav.getByRole('link', { name: 'Explore' });
  const home = nav.getByRole('link', { name: 'Home' });
  await expect(explore).toHaveAttribute('aria-current', 'page');

  await page.addStyleTag({ content: '* { transition: none !important; }' });
  const [activeColour, idleColour, accent] = await Promise.all([
    explore.evaluate((element) => getComputedStyle(element).color),
    home.evaluate((element) => getComputedStyle(element).color),
    accentColour(page),
  ]);
  expect(activeColour).toBe(accent);
  expect(idleColour).not.toBe(accent);
});

test('shares the same navigation pieces in the style guide', async ({ page }) => {
  await page.goto('/styleguide');
  const section = page.locator('#sg-navigation').locator('../..');
  const current = section.getByRole('link', { name: 'Current section' });
  await expect(current).toHaveAttribute('aria-current', 'page');

  await page.addStyleTag({ content: '* { transition: none !important; }' });
  const [activeColour, idleColour, accent] = await Promise.all([
    current.evaluate((element) => getComputedStyle(element).color),
    section
      .getByRole('link', { name: 'Browse every simulation' })
      .evaluate((element) => getComputedStyle(element).color),
    accentColour(page),
  ]);
  expect(activeColour).toBe(accent);
  expect(idleColour).not.toBe(accent);
  await expect(section.getByRole('link', { name: 'Browse every simulation' })).toBeVisible();
});

test('shows both edge key states in the style guide', async ({ page }) => {
  await page.goto('/styleguide');
  await expect(page.getByRole('button', { name: 'Previous simulation' })).toBeDisabled();
  const next = page.getByRole('button', { name: 'Next simulation: Wave Function Collapse' });
  await expect(next).toBeVisible();
  await expect(next).toBeEnabled();
});

test('uses a lowercase wordmark in the site header', async ({ page }) => {
  await page.goto('/');
  const header = page.locator('[data-slot="site-header"]');
  await expect(header.getByRole('link', { name: 'twirlab', exact: true })).toBeVisible();
});

test('moves the primary navigation to the floating bar on phones', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const header = page.locator('[data-slot="site-header"]');
  await expect(header.getByRole('navigation', { name: 'Primary' })).toBeHidden();

  const bar = page.locator('[data-slot="bottom-nav"]');
  await expect(bar).toBeVisible();
  const home = bar.getByRole('link', { name: 'Home', exact: true });
  const explore = bar.getByRole('link', { name: 'Explore', exact: true });
  await expect(home).toHaveAttribute('aria-current', 'page');
  await expect(explore).not.toHaveAttribute('aria-current', 'page');
  await expect(bar.locator('a')).toHaveCount(2);
  await expect(page.getByText('Profile', { exact: true })).toHaveCount(0);
  await expect(home).toHaveCSS('min-height', '48px');
});

test('uses the top bar at the tablet breakpoint', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/');
  const top = page.getByRole('navigation', { name: 'Primary' });
  await expect(top).toBeVisible();
  await expect(page.locator('[data-slot="bottom-nav"]')).toBeHidden();
  await expect(page.getByText('Profile', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /coming soon/i })).toHaveCount(0);
});

test('marks the current floating-bar item with the accent', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/explore');
  const bar = page.locator('[data-slot="bottom-nav"]');
  const explore = bar.getByRole('link', { name: 'Explore', exact: true });
  const home = bar.getByRole('link', { name: 'Home', exact: true });
  await expect(explore).toHaveAttribute('aria-current', 'page');

  await page.addStyleTag({ content: '* { transition: none !important; }' });
  const [activeColour, idleColour, accent] = await Promise.all([
    explore.evaluate((element) => getComputedStyle(element).color),
    home.evaluate((element) => getComputedStyle(element).color),
    accentColour(page),
  ]);
  expect(activeColour).toBe(accent);
  expect(idleColour).not.toBe(accent);
});

test('keeps the footer clear of the floating bar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const bar = page.locator('[data-slot="bottom-nav"]');
  await expect(bar).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

  const barBox = await bar.boundingBox();
  const last = await page.getByText('MIT licensed. Built in the open.').boundingBox();
  if (!barBox || !last) {
    throw new Error('floating bar or footer text not found');
  }
  expect(last.y + last.height).toBeLessThanOrEqual(barBox.y);
});

test('keeps the top bar control boxes still on hover', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.evaluate(async () => {
    await document.fonts.ready;
  });

  const header = page.locator('[data-slot="site-header"]');
  const items = [
    header.getByRole('link', { name: 'Home', exact: true }),
    header.getByRole('link', { name: 'Explore', exact: true }),
    header.getByRole('button', { name: /Mute sound|Unmute sound/ }),
    header.getByRole('button', { name: /Switch to .* theme/ }),
  ];
  const before = await Promise.all(items.map((item) => item.boundingBox()));
  if (before.some((box) => !box)) {
    throw new Error('top bar control not found');
  }

  for (const box of before) {
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  }
  const after = await Promise.all(items.map((item) => item.boundingBox()));
  expect(after).toEqual(before);
});

test('hides the site navigation on the stage route', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sim/lorenz');
  await expect(page.locator('[data-slot="site-header"]')).toHaveCount(0);
  await expect(page.locator('[data-slot="bottom-nav"]')).toHaveCount(0);
});

test('shows the floating bar preview in the style guide', async ({ page }) => {
  await page.goto('/styleguide');
  const preview = page.getByRole('navigation', { name: 'Primary navigation preview' });
  await expect(preview).toBeVisible();
  await expect(preview.getByRole('link', { name: 'Explore', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(preview.locator('a')).toHaveCount(2);
  await expect(preview.getByText('Profile', { exact: true })).toHaveCount(0);
});
