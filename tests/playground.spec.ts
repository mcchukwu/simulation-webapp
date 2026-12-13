import { expect, test } from '@playwright/test';

test('mounts the full playground HUD', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/sim/lorenz');
  await expect(page.getByRole('heading', { name: 'Lorenz attractor' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reset', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Presets', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Info', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to Chaos' })).toHaveAttribute(
    'href',
    '/category/chaos',
  );
  await expect(page.getByRole('button', { name: 'Previous simulation' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Next simulation' })).toBeDisabled();
  await expect(page.locator('[data-slot="site-header"]')).toHaveCount(0);
  await expect(page.locator('footer')).toHaveCount(0);
  await expect(page.locator('[data-slot="hud-top"]')).toBeVisible();
  await expect(page.locator('[data-slot="quality"]')).toBeVisible();
  await expect(page.getByText('Parameters', { exact: true }).first()).toBeVisible();
  expect(await page.title()).toBe('Lorenz attractor | Simulation Lab');
  expect(errors).toEqual([]);
});

test('pauses and resumes the simulation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/sim/lorenz');
  await expect(page.getByRole('heading', { name: 'Lorenz attractor' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
});

test('starts paused and keeps the HUD under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/sim/lorenz');
  await expect(page.getByRole('heading', { name: 'Lorenz attractor' })).toBeVisible();
  await page.mouse.move(640, 300);
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();

  const hud = page.locator('[data-hud-visible]');
  await page.waitForTimeout(4300);
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');

  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
});

test('applies a preset to the dock', async ({ page }) => {
  await page.goto('/sim/lorenz');
  await page.getByRole('button', { name: 'Presets', exact: true }).click();

  const dialog = page.getByRole('dialog', { name: 'Presets' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: /Slow trace/ }).click();
  await expect(dialog).toBeHidden();

  await expect(page.getByLabel('Speed value')).toHaveValue('0.3');
  await expect(page.getByLabel('Trail length value')).toHaveValue('4000');
  await expect(page.getByRole('button', { name: 'Presets', exact: true })).toBeFocused();
});

test('opens the info dialog and returns focus', async ({ page }) => {
  await page.goto('/sim/lorenz');
  const info = page.getByRole('button', { name: 'Info', exact: true });
  await info.click();

  const dialog = page.getByRole('dialog', { name: 'About this simulation' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Assumptions' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(info).toBeFocused();
});

test('collapses and restores the desktop dock', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/sim/lorenz');
  await expect(page.getByRole('heading', { name: 'Lorenz attractor' })).toBeVisible();

  await page.getByRole('button', { name: 'Hide parameters' }).click();
  await expect(page.getByRole('button', { name: 'Show parameters' })).toBeVisible();
  await expect(page.getByText('Parameters', { exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Show parameters' }).click();
  await expect(page.getByRole('button', { name: 'Hide parameters' })).toBeVisible();
});

test('opens the info dialog with the I key', async ({ page }) => {
  await page.goto('/sim/lorenz');
  await expect(page.getByRole('heading', { name: 'Lorenz attractor' })).toBeVisible();
  await page.keyboard.press('i');

  const dialog = page.getByRole('dialog', { name: 'About this simulation' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('enters and leaves fullscreen', async ({ page }) => {
  await page.goto('/sim/lorenz');
  const enter = page.getByRole('button', { name: 'Enter fullscreen' });
  if ((await enter.count()) === 0) {
    return;
  }

  await enter.click();
  await expect(page.getByRole('button', { name: 'Exit fullscreen' })).toBeVisible();

  await page.getByRole('button', { name: 'Exit fullscreen' }).click();
  await expect(page.getByRole('button', { name: 'Enter fullscreen' })).toBeVisible();
});

test('edits the same controls from the phone tray', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sim/lorenz');

  const parameters = page.getByRole('button', { name: 'Parameters', exact: true });
  await expect(parameters).toBeVisible();
  await parameters.click();

  const sheet = page.getByRole('dialog', { name: 'Parameters' });
  await expect(sheet).toBeVisible();
  await expect(sheet).toHaveCSS('border-top-left-radius', '16px');
  await expect(
    sheet.getByText('Tune Lorenz attractor. Changes apply while it runs.'),
  ).toBeVisible();
  const speed = sheet.getByLabel('Speed value');
  await speed.fill('2');
  await speed.press('Enter');
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect(sheet).toBeHidden();

  await parameters.click();
  await expect(
    page.getByRole('dialog', { name: 'Parameters' }).getByLabel('Speed value'),
  ).toHaveValue('2');
});

test('hides and restores the HUD with H', async ({ page }) => {
  await page.goto('/sim/lorenz');
  const hud = page.locator('[data-hud-visible]');
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');

  await page.keyboard.press('h');
  await expect(hud).toHaveAttribute('data-hud-visible', 'false');
  await expect(page.locator('[data-slot="hud-top"]')).toBeVisible();

  await page.keyboard.press('h');
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');
});

test('fades the HUD after four seconds and returns on pointer movement', async ({ page }) => {
  await page.goto('/sim/lorenz');
  const hud = page.locator('[data-hud-visible]');
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');

  await page.waitForTimeout(4300);
  await expect(hud).toHaveAttribute('data-hud-visible', 'false');
  await expect(page.locator('[data-slot="hud-top"]')).toBeVisible();

  await page.mouse.move(640, 400);
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');
});

test('keeps the one-screen stage still on wheel before the canvas is activated', async ({
  page,
}) => {
  await page.goto('/sim/lorenz');
  await expect(page.getByRole('heading', { name: 'Lorenz attractor' })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));

  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(250);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await page.mouse.click(640, 400);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(250);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('focuses the canvas and uses Space to play and pause', async ({ page }) => {
  await page.goto('/sim/lorenz');
  const canvas = page.locator('canvas');
  await canvas.focus();
  await expect(canvas).toBeFocused();

  await page.keyboard.press(' ');
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();

  await page.keyboard.press(' ');
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
});

test('follows the page theme without a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/sim/lorenz');
  const top = page.locator('[data-slot="hud-top"]');
  await expect(top).toBeVisible();
  const dark = await top.evaluate((element) => getComputedStyle(element).backgroundColor);

  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
  const light = await top.evaluate((element) => getComputedStyle(element).backgroundColor);

  expect(light).not.toBe(dark);
});

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 768, height: 800 },
  { width: 390, height: 844 },
]) {
  test(`keeps the stage chrome apart at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/sim/lorenz');
    await expect(page.getByRole('heading', { name: 'Lorenz attractor' })).toBeVisible();
    await page.mouse.move(viewport.width / 2, viewport.height / 2);

    const top = await page.locator('[data-slot="hud-top"]').boundingBox();
    const back = await page.getByRole('link', { name: /Back to/ }).boundingBox();
    const title = await page
      .getByRole('heading', { name: 'Lorenz attractor' })
      .locator('..')
      .boundingBox();
    const transport = await page.getByRole('button', { name: /Pause|Play/ }).boundingBox();
    const previous = await page.getByRole('button', { name: 'Previous simulation' }).boundingBox();
    const next = await page.getByRole('button', { name: 'Next simulation' }).boundingBox();

    if (!top || !back || !title || !transport || !previous || !next) {
      throw new Error('stage chrome boxes not found');
    }

    expect(back.x + back.width).toBeLessThan(title.x);
    expect(title.y).toBeGreaterThanOrEqual(top.y);
    expect(transport.y).toBeGreaterThan(top.y + top.height);
    expect(previous.y).toBeGreaterThanOrEqual(top.y + top.height);
    expect(next.y).toBeGreaterThanOrEqual(top.y + top.height);
    expect(previous.x).toBeLessThanOrEqual(28);
    expect(next.x + next.width).toBeGreaterThanOrEqual(viewport.width - 28);
    expect(previous.height).toBeGreaterThanOrEqual(44);
    expect(next.height).toBeGreaterThanOrEqual(44);
    expect(await page.locator('[data-slot="site-header"]').count()).toBe(0);
    expect(await page.locator('footer').count()).toBe(0);

    if (viewport.width >= 1100) {
      const showDock = page.getByRole('button', { name: 'Show parameters' });
      if ((await showDock.count()) > 0) {
        await showDock.click();
      }

      const quality = await page.locator('[data-slot="quality"]').boundingBox();
      const dock = await page.locator('[data-slot="parameter-dock"]').boundingBox();
      const hint = await page.locator('[data-slot="stage-hint"]').boundingBox();
      if (!quality || !dock || !hint) {
        throw new Error('desktop dock, quality or hint not found');
      }

      expect(title.x + title.width).toBeLessThan(quality.x);
      expect(previous.y + previous.height + 8).toBeLessThanOrEqual(dock.y);
      expect(dock.y + dock.height + 8).toBeLessThanOrEqual(transport.y);
      expect(hint.x + hint.width).toBeLessThan(transport.x);
      expect(await page.getByRole('button', { name: 'Parameters', exact: true }).count()).toBe(0);
    } else {
      const tray = await page.locator('[data-slot="mobile-controls"]').boundingBox();
      const parameters = await page
        .getByRole('button', { name: 'Parameters', exact: true })
        .boundingBox();
      const info = await page.getByRole('button', { name: 'Info', exact: true }).boundingBox();
      if (!tray || !parameters || !info) {
        throw new Error('phone tray, parameters or info not found');
      }

      expect(tray.x).toBeGreaterThanOrEqual(16);
      expect(tray.x + tray.width).toBeLessThanOrEqual(viewport.width - 16);
      expect(tray.y + tray.height).toBeLessThanOrEqual(viewport.height - 12);
      expect(transport.y).toBeGreaterThanOrEqual(tray.y);
      expect(transport.y + transport.height).toBeLessThanOrEqual(tray.y + tray.height);
      expect(parameters.y).toBeGreaterThanOrEqual(tray.y);
      expect(parameters.y + parameters.height).toBeLessThanOrEqual(tray.y + tray.height);
      expect(title.x + title.width).toBeLessThan(info.x);
      expect(previous.y + previous.height + 8).toBeLessThanOrEqual(tray.y);
      expect(await page.locator('[data-slot="parameter-dock"]').count()).toBe(0);
      expect(await page.locator('[data-slot="stage-hint"]').count()).toBe(0);
    }
  });
}
