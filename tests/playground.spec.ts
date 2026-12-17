import { expect, test } from '@playwright/test';

test('mounts the full playground HUD', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/sim/lorenz');
  await expect(page.getByRole('heading', { name: 'Lorenz attractor' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reset', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Info', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to Chaos' })).toHaveAttribute(
    'href',
    '/category/chaos',
  );
  for (const direction of ['Previous simulation', 'Next simulation']) {
    const key = page.getByRole('button', { name: new RegExp(`^${direction}`) });
    await expect(key).toHaveCount(1);
    const label = await key.getAttribute('aria-label');
    if (label === direction) {
      await expect(key).toBeDisabled();
    } else {
      await expect(key).toBeEnabled();
    }
  }
  const sound = page.getByRole('button', { name: 'Mute sound' });
  await expect(sound).toBeEnabled();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-slot="site-header"]')).toHaveCount(0);
  await expect(page.locator('footer')).toHaveCount(0);
  await expect(page.locator('[data-slot="hud-top"]')).toBeVisible();
  await expect(page.locator('[data-slot="quality"]')).toBeVisible();
  await expect(page.locator('[data-slot="lorenz-strip"]')).toBeVisible();
  await expect(page.locator('[data-slot="lorenz-readout"]')).toBeVisible();
  await expect(page.locator('[data-slot="parameter-dock"]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Tune' })).toBeVisible();
  expect(await page.title()).toBe('Lorenz attractor | Twirlab');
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

test('applies a preset from the controls dock', async ({ page }) => {
  await page.goto('/sim/lorenz');
  await page.locator('[data-slot="stage"]').waitFor();
  await expect(page.locator('[data-slot="stage"]')).toHaveAttribute('data-status', 'ready');
  await page.mouse.move(640, 400);
  await expect(page.locator('[data-hud-visible]')).toHaveAttribute('data-hud-visible', 'true');
  await page.getByRole('button', { name: 'Tune' }).click();
  const presets = page.getByRole('group', { name: 'Presets' });
  await presets.getByRole('button', { name: /Slow trace/ }).click();

  await expect(page.getByLabel('Speed value')).toHaveValue('0.3');
  await expect(page.getByLabel('Trail length value')).toHaveValue('4000');
  await expect(page.getByRole('dialog')).toHaveCount(0);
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

test('opens the info dialog with the I key', async ({ page }) => {
  await page.goto('/sim/lorenz');
  await expect(page.locator('[data-slot="stage"]')).toHaveAttribute('data-status', 'ready');
  await page.locator('canvas').focus();
  await page.keyboard.press('i');

  const dialog = page.getByRole('dialog', { name: 'About this simulation' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('hides and restores the HUD with H', async ({ page }) => {
  await page.goto('/sim/lorenz');
  const hud = page.locator('[data-hud-visible]');
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');

  await page.keyboard.press('h');
  await expect(hud).toHaveAttribute('data-hud-visible', 'false');
  await expect(page.locator('[data-slot="hud-top"]')).toBeVisible();

  await page.getByRole('heading', { name: 'Lorenz attractor' }).hover();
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
  await expect(page.locator('[data-slot="hud-top"]')).toBeVisible();

  await page.mouse.move(640, 400);
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');
});

test('runs a shortcut on the first press while the HUD is faded', async ({ page }) => {
  await page.goto('/sim/lorenz');
  const hud = page.locator('[data-hud-visible]');
  await expect(hud).toHaveAttribute('data-hud-visible', 'false');

  await page.keyboard.press('m');
  await expect(page.getByRole('button', { name: 'Unmute sound' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');
});

test('holds the first wheel until the canvas is focused, then releases it', async ({ page }) => {
  await page.goto('/sim/lorenz');
  const stage = page.locator('[data-slot="stage"]');
  const canvas = page.locator('canvas');
  await expect(stage).toHaveAttribute('data-status', 'ready');
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  if (!box) throw new Error('canvas has no box');

  await page.evaluate(() => {
    const element = document.querySelector('canvas');
    if (!element) throw new Error('canvas not found');
    element.addEventListener('wheel', () => {
      document.body.dataset.wheelReceived = 'true';
    });
  });

  const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(centre.x, centre.y);
  await page.mouse.wheel(0, 120);
  await expect(page.locator('body')).not.toHaveAttribute('data-wheel-received');

  await canvas.focus();
  await page.mouse.wheel(0, 120);
  await expect(page.locator('body')).toHaveAttribute('data-wheel-received', 'true');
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
