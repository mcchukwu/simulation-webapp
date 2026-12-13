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
  await expect(page.locator('[data-slot="quality"]')).toBeVisible();
  await expect(page.getByRole('link', { name: 'About this simulation' })).toBeVisible();
  await expect(page.getByText('Parameters', { exact: true }).first()).toBeVisible();
  expect(await page.title()).toBe('Lorenz attractor | Simulation Lab');
  expect(errors).toEqual([]);
});

test('pauses and resumes the simulation', async ({ page }) => {
  await page.goto('/sim/lorenz');
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
});

test('starts paused and keeps the HUD under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/sim/lorenz');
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

test('opens the info drawer and returns focus', async ({ page }) => {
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
  await page.goto('/sim/lorenz');
  await expect(page.getByRole('heading', { name: 'Lorenz attractor' })).toBeVisible();

  await page.getByRole('button', { name: 'Hide parameters' }).click();
  await expect(page.getByRole('button', { name: 'Show parameters' })).toBeVisible();
  await expect(page.getByText('Parameters', { exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Show parameters' }).click();
  await expect(page.getByRole('button', { name: 'Hide parameters' })).toBeVisible();
});

test('opens the info drawer with the I key', async ({ page }) => {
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

test('edits the same controls from the phone dock', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sim/lorenz');

  const peek = page.getByRole('button', { name: /Parameters/ });
  await expect(peek).toBeVisible();
  await peek.click();

  const sheet = page.getByRole('dialog', { name: 'Parameters' });
  await expect(sheet).toBeVisible();
  const speed = sheet.getByLabel('Speed value');
  await speed.fill('2');
  await speed.press('Enter');
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect(sheet).toBeHidden();

  await peek.click();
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

  await page.keyboard.press('h');
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');
});

test('fades the HUD after four seconds and returns on pointer movement', async ({ page }) => {
  await page.goto('/sim/lorenz');
  const hud = page.locator('[data-hud-visible]');
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');

  await page.waitForTimeout(4300);
  await expect(hud).toHaveAttribute('data-hud-visible', 'false');

  await page.mouse.move(640, 400);
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');
});

test('keeps the wheel for the page until the canvas is activated', async ({ page }) => {
  await page.goto('/sim/lorenz');
  await expect(page.getByRole('heading', { name: 'Lorenz attractor' })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));

  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(250);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

  await page.evaluate(() => window.scrollTo(0, 0));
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

test('moves from the stage to the about reading column', async ({ page }) => {
  await page.goto('/sim/lorenz');
  await page.mouse.move(640, 400);
  await page.getByRole('link', { name: 'About this simulation' }).click();

  const heading = page.getByRole('heading', { name: 'About this simulation', level: 2 });
  await expect(heading).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Assumptions' })).toBeVisible();

  const headerBox = await page.locator('header').boundingBox();
  const headingBox = await heading.boundingBox();
  if (!headerBox || !headingBox) {
    throw new Error('about boxes not found');
  }
  expect(headingBox.y).toBeGreaterThan(headerBox.y + headerBox.height);
});

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 768, height: 800 },
  { width: 390, height: 844 },
]) {
  test(`keeps the HUD panels apart at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/sim/lorenz');
    await expect(page.getByRole('heading', { name: 'Lorenz attractor' })).toBeVisible();
    await page.mouse.move(viewport.width / 2, viewport.height / 2);

    const card = await page
      .getByRole('heading', { name: 'Lorenz attractor' })
      .locator('..')
      .boundingBox();
    const hint = await page.locator('[data-slot="stage-hint"]').boundingBox();
    const about = await page.getByRole('link', { name: 'About this simulation' }).boundingBox();
    const transport = await page.getByRole('button', { name: /Pause|Play/ }).boundingBox();

    if (!card || !hint || !about || !transport) {
      throw new Error('HUD boxes not found');
    }

    if (viewport.width >= 1100) {
      const showDock = page.getByRole('button', { name: 'Show parameters' });
      if ((await showDock.count()) > 0) {
        await showDock.click();
      }

      const system = await page.locator('[data-slot="quality"]').boundingBox();
      const dockBox = await page.locator('[data-slot="parameter-dock"]').boundingBox();
      if (!system) throw new Error('quality indicator not found');
      if (!dockBox) throw new Error('dock not found');

      expect(system.x).toBeGreaterThan(card.x + card.width);
      expect(dockBox.x).toBeGreaterThan(card.x + card.width);
      expect(dockBox.y).toBeGreaterThan(system.y + system.height);
      expect(dockBox.y + dockBox.height).toBeLessThan(transport.y);
      expect(about.x).toBeGreaterThan(transport.x + transport.width);
    } else {
      const peek = await page.getByRole('button', { name: /Parameters/ }).boundingBox();
      if (!peek) throw new Error('phone dock not found');

      expect(peek.y).toBeGreaterThan(transport.y + transport.height);
      expect(hint.y + hint.height).toBeLessThan(transport.y);
      expect(about.y + about.height).toBeLessThan(transport.y);
    }
  });
}
