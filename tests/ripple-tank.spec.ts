import { expect, test, type Page } from '@playwright/test';

test.describe.configure({ timeout: 120_000 });

interface RippleSnapshot {
  drops: number;
  energy: number;
  grid: number;
  box: { left: number; top: number; right: number; bottom: number };
}

type RippleWindow = Window & { __rippleTank?: { snapshot(): RippleSnapshot } };

async function snapshot(page: Page): Promise<RippleSnapshot> {
  return page.evaluate(() => (window as unknown as RippleWindow).__rippleTank!.snapshot());
}

async function revealHud(page: Page): Promise<void> {
  const hud = page.locator('[data-hud-visible]');
  await page.mouse.move(1100, 400);
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');
  await page.mouse.move(1104, 404);
}

async function applyPreset(page: Page, name: RegExp): Promise<void> {
  await revealHud(page);
  await page.getByRole('button', { name: 'Presets', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Presets' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name }).click();
  await expect(dialog).toBeHidden({ timeout: 15_000 });
}

test('mounts the ripple tank without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/sim/ripple-tank');
  await expect(page.getByRole('heading', { name: 'Ripple tank' })).toBeVisible();
  await expect(page.locator('[data-slot="stage"]')).toHaveAttribute('data-status', 'ready');

  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  await expect(page.getByText('Loading the simulation...')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('shows five controls and applies the three presets', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/ripple-tank');
  await expect(page.locator('[data-slot="stage"]')).toHaveAttribute('data-status', 'ready');

  const dock = page.locator('[data-slot="parameter-dock"]');
  await revealHud(page);
  await expect(dock).toBeVisible();
  const speed = dock.getByLabel('Wave speed value');
  const wavelength = dock.getByLabel('Wavelength value');
  const damping = dock.getByLabel('Damping value');
  const source = dock.getByRole('switch', { name: 'Source' });
  const barrier = dock.getByRole('combobox', { name: 'Barrier' });
  for (const control of [speed, wavelength, damping, source, barrier]) {
    await expect(control).toBeVisible();
  }

  await expect(speed).toHaveValue('1.5');
  await expect(wavelength).toHaveValue('1.4');
  await expect(damping).toHaveValue('0.1');
  await expect(source).toBeChecked();
  await expect(barrier).toContainText('Open water');

  await applyPreset(page, /Double slit/);
  await expect(wavelength).toHaveValue('1.3');
  await expect(damping).toHaveValue('0.08');
  await expect(barrier).toContainText('Double slit');
  await expect(source).toBeChecked();

  await applyPreset(page, /Still water/);
  await expect(damping).toHaveValue('0.25');
  await expect(source).not.toBeChecked();
  await expect(barrier).toContainText('Open water');

  await applyPreset(page, /Open water/);
  await expect(damping).toHaveValue('0.12');
  await expect(source).toBeChecked();
  await expect(barrier).toContainText('Open water');
});

test('follows the theme switch', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/sim/ripple-tank');
  await expect(page.locator('[data-slot="stage"]')).toHaveAttribute('data-status', 'ready');
  await expect(page.locator('html')).toHaveClass(/dark/);

  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();

  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('drops on a click but not on an orbit drag', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/ripple-tank');
  await expect(page.locator('[data-slot="stage"]')).toHaveAttribute('data-status', 'ready');
  await applyPreset(page, /Still water/);
  await page.waitForTimeout(8000);

  const start = await snapshot(page);
  expect(start.drops).toBe(0);

  const box = await page.locator('canvas').boundingBox();
  if (!box) throw new Error('canvas has no box');
  const x = box.x + box.width * 0.42;
  const y = box.y + box.height * 0.5;

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y + 40, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  const afterDrag = await snapshot(page);
  expect(afterDrag.drops).toBe(0);

  await page.mouse.click(x, y);
  await page.waitForTimeout(500);
  const afterClick = await snapshot(page);
  expect(afterClick.drops).toBe(1);
  expect(afterClick.energy).toBeGreaterThan(afterDrag.energy);
});

test('keeps the tank clear of the tray on a landscape phone', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/sim/ripple-tank');
  await expect(page.locator('[data-slot="stage"]')).toHaveAttribute('data-status', 'ready');
  await page.waitForTimeout(700);

  const trayBox = await page.locator('[data-slot="mobile-controls"]').boundingBox();
  const topBox = await page.locator('[data-slot="hud-top"]').boundingBox();
  if (!trayBox || !topBox) throw new Error('HUD boxes not found');

  const shot = await snapshot(page);
  expect(shot.box.top).toBeGreaterThanOrEqual(topBox.y + topBox.height - 0.5);
  expect(shot.box.bottom).toBeLessThanOrEqual(trayBox.y + 0.5);
  expect(shot.box.left).toBeGreaterThanOrEqual(-0.5);
  expect(shot.box.right).toBeLessThanOrEqual(844.5);
});

test('refits after a drag when the viewport changes', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/ripple-tank');
  await expect(page.locator('[data-slot="stage"]')).toHaveAttribute('data-status', 'ready');
  await page.waitForTimeout(700);

  const box = await page.locator('canvas').boundingBox();
  if (!box) throw new Error('canvas has no box');
  const x = box.x + box.width * 0.35;
  const y = box.y + box.height * 0.45;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 14, y + 6, { steps: 4 });
  await page.mouse.up();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(900);

  const trayBox = await page.locator('[data-slot="mobile-controls"]').boundingBox();
  const topBox = await page.locator('[data-slot="hud-top"]').boundingBox();
  if (!trayBox || !topBox) throw new Error('HUD boxes not found');

  const shot = await snapshot(page);
  expect(shot.box.left).toBeGreaterThanOrEqual(-0.5);
  expect(shot.box.right).toBeLessThanOrEqual(390.5);
  expect(shot.box.top).toBeGreaterThanOrEqual(topBox.y + topBox.height - 0.5);
  expect(shot.box.bottom).toBeLessThanOrEqual(trayBox.y + 0.5);
});
