import { expect, test, type Page } from '@playwright/test';
import { stageDebug, waitForStageReady } from './support/stage';

test.describe.configure({ timeout: 120_000 });

interface FlockSnapshot {
  order: number;
  spread: number;
  birds: number;
  startles: number;
  pulses: number;
  pointer: { x: number; y: number; z: number } | null;
}

type FlockWindow = Window & { __flocking?: { snapshot(): FlockSnapshot } };

async function snapshot(page: Page): Promise<FlockSnapshot> {
  return page.evaluate(() => (window as unknown as FlockWindow).__flocking!.snapshot());
}

async function revealHud(page: Page): Promise<void> {
  const hud = page.locator('[data-hud-visible]');
  await page.mouse.move(1100, 400);
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');
  await page.mouse.move(1104, 404);
}

test('mounts flocking without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/sim/flocking');
  await expect(page.getByRole('heading', { name: 'Flocking' })).toBeVisible();
  await waitForStageReady(page);
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByText('Loading the simulation...')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('shows rules on the left, an order compass on the right and applies presets', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/flocking');
  await waitForStageReady(page);
  await revealHud(page);

  const rules = page.locator('[data-slot="flock-rules"]');
  const compass = page.locator('[data-slot="flock-compass"]');
  await expect(rules).toBeVisible();
  await expect(compass).toBeVisible();
  await expect(page.locator('[data-slot="parameter-dock"]')).toHaveCount(0);
  await expect(page.locator('[data-slot="flock-telemetry"]')).toHaveCount(0);
  await expect(page.locator('[data-slot="flock-transport"]')).toHaveCount(0);
  await expect(rules.getByText('Flock rules')).toBeVisible();
  await expect(compass.getByText('Live flock')).toBeVisible();
  await expect(compass.getByRole('img', { name: /Flock order \d+ percent/ })).toBeVisible();
  await expect(compass).toContainText('Spread');
  await expect(compass).toContainText('Birds');
  await expect(
    compass.getByRole('img', { name: /Flock order over the last six seconds/ }),
  ).toBeVisible();
  await expect(compass.getByText(/Move the pointer to scare or feed/)).toBeVisible();
  await expect(compass.getByRole('button', { name: /^(Play|Pause)$/ })).toBeVisible();
  await expect(compass.getByRole('button', { name: 'Reset' })).toBeVisible();
  await expect(compass.getByRole('button', { name: 'Startle' })).toBeVisible();

  const separation = rules.getByLabel('Separation value');
  const alignment = rules.getByLabel('Alignment value');
  const cohesion = rules.getByLabel('Cohesion value');
  const speed = rules.getByLabel('Speed value');
  await expect(separation).toHaveValue('1.5');
  await expect(alignment).toHaveValue('1');
  await expect(cohesion).toHaveValue('1.2');
  await expect(speed).toHaveValue('1');
  const pointer = rules.getByRole('group', { name: 'Pointer' });
  await expect(pointer.getByRole('button', { name: 'Predator' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(pointer.getByRole('button', { name: 'Food' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );

  const rulesBox = await rules.boundingBox();
  const compassBox = await compass.boundingBox();
  if (!rulesBox || !compassBox) throw new Error('panel boxes not found');
  expect(rulesBox.x + rulesBox.width).toBeLessThan(compassBox.x);
  expect(rulesBox.y + rulesBox.height).toBeLessThanOrEqual(785);
  expect(compassBox.y + compassBox.height).toBeLessThanOrEqual(785);

  const debug = await stageDebug(page);
  expect(debug.insets.left).toBeGreaterThanOrEqual(rulesBox.width);
  expect(debug.insets.right).toBeGreaterThanOrEqual(compassBox.width);

  const initial = await snapshot(page);
  expect(initial.order).toBeGreaterThan(0);
  expect(initial.spread).toBeGreaterThan(0);
  expect(initial.birds).toBeGreaterThan(0);
  expect(initial.startles).toBe(0);

  await pointer.getByRole('button', { name: 'Food' }).click();
  await expect(pointer.getByRole('button', { name: 'Food' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await pointer.getByRole('button', { name: 'Predator' }).click();

  const presets = rules.getByRole('group', { name: 'Presets' });
  await presets.getByRole('button', { name: 'Feeding' }).click();
  await expect(speed).toHaveValue('0.8');
  await expect(pointer.getByRole('button', { name: 'Food' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await presets.getByRole('button', { name: 'Panic' }).click();
  await expect(speed).toHaveValue('1.6');
  await expect(separation).toHaveValue('4');
  await expect(pointer.getByRole('button', { name: 'Predator' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await presets.getByRole('button', { name: 'Murmuration' }).click();
  await expect(alignment).toHaveValue('1.6');
  await expect(cohesion).toHaveValue('2.2');
  await presets.getByRole('button', { name: 'Loose drift' }).click();
  await expect(cohesion).toHaveValue('0');
  await expect(speed).toHaveValue('0.7');

  const before = await snapshot(page);
  await compass.getByRole('button', { name: 'Startle' }).click();
  await expect.poll(async () => (await snapshot(page)).startles).toBe(before.startles + 1);
  await expect.poll(async () => (await snapshot(page)).pulses).toBe(before.pulses + 1);

  const canvas = await page.locator('canvas').boundingBox();
  if (!canvas) throw new Error('canvas has no box');
  await page.mouse.move(canvas.x + 640, canvas.y + 430);
  await page.mouse.down();
  await page.mouse.move(canvas.x + 700, canvas.y + 460, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(250);
  const afterDrag = await snapshot(page);
  expect(afterDrag.startles).toBe(before.startles + 1);
  expect(afterDrag.pulses).toBe(before.pulses + 1);
  expect(afterDrag.pointer).not.toBeNull();
  await page.mouse.click(canvas.x + 640, canvas.y + 430);
  await page.waitForTimeout(250);
  expect((await snapshot(page)).startles).toBe(before.startles + 1);
});

test('fits all rules on a short laptop screen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/sim/flocking');
  await waitForStageReady(page);
  await revealHud(page);

  const rules = page.locator('[data-slot="flock-rules"]');
  const metrics = await rules.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const bottoms = [...element.querySelectorAll('*')]
      .filter((child) => {
        const rect = child.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      })
      .map((child) => child.getBoundingClientRect().bottom);
    return {
      scrollOverflow: element.scrollHeight - element.clientHeight,
      panelBottom: box.bottom,
      contentBottom: Math.max(...bottoms),
    };
  });
  expect(metrics.scrollOverflow).toBeLessThanOrEqual(0);
  expect(metrics.contentBottom).toBeLessThanOrEqual(metrics.panelBottom);
});

test('folds rules and the compass and refits insets', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/flocking');
  await waitForStageReady(page);
  await revealHud(page);

  const before = await stageDebug(page);
  const rules = page.locator('[data-slot="flock-rules"]');
  const compass = page.locator('[data-slot="flock-compass"]');
  await rules.getByRole('button', { name: 'Hide rules' }).click();
  await expect(rules.getByRole('button', { name: 'Show rules' })).toBeVisible();
  await expect(rules.getByLabel('Separation value')).toHaveCount(0);
  await expect
    .poll(async () => (await stageDebug(page)).insets.left)
    .toBeLessThan(before.insets.left - 200);
  await rules.getByRole('button', { name: 'Show rules' }).click();
  await expect(rules.getByLabel('Separation value')).toHaveValue('1.5');
  await expect
    .poll(async () => (await stageDebug(page)).insets.left)
    .toBeGreaterThanOrEqual(before.insets.left - 1);

  await revealHud(page);
  await compass.getByRole('button', { name: 'Hide data' }).click();
  await expect(compass.getByRole('button', { name: 'Show data' })).toBeVisible();
  await expect(compass.getByText('Live flock')).toHaveCount(0);
  await expect(compass.getByRole('button', { name: 'Startle' })).toBeVisible();
  await expect
    .poll(async () => (await stageDebug(page)).insets.right)
    .toBeLessThan(before.insets.right - 150);
  await revealHud(page);
  await compass.getByRole('button', { name: 'Show data' }).click();
  await expect(compass.getByRole('button', { name: 'Hide data' })).toBeVisible();
  await expect
    .poll(async () => (await stageDebug(page)).insets.right)
    .toBeGreaterThanOrEqual(before.insets.right - 1);
});
