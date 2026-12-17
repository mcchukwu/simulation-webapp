import { expect, test } from '@playwright/test';

test('opens the tune deck and folds the readout on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/sim/lorenz');
  await expect(page.getByRole('heading', { name: 'Lorenz attractor' })).toBeVisible();

  const tune = page.getByRole('button', { name: 'Tune' });
  await tune.click();
  const deck = page.locator('[data-slot="lorenz-tune"]');
  await expect(deck).toBeVisible();
  await expect(deck.getByLabel('Speed value')).toHaveValue('1');
  await tune.click();
  await expect(deck).toHaveCount(0);

  const readout = page.locator('[data-slot="lorenz-readout"]');
  await readout.getByRole('button', { name: 'Hide data' }).click();
  await expect(readout.getByRole('button', { name: 'Show data' })).toBeVisible();
  await expect(readout.getByText('Flow speed')).toHaveCount(0);

  await readout.getByRole('button', { name: 'Show data' }).click();
  await expect(readout.getByRole('button', { name: 'Hide data' })).toBeVisible();
  await expect(readout.getByText('Flow speed')).toBeVisible();
});

test('edits the same controls from the phone tray', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sim/lorenz');

  const controls = page.getByRole('button', { name: 'Controls', exact: true });
  await expect(controls).toBeVisible();
  await controls.click();

  const sheet = page.getByRole('dialog', { name: 'Lorenz controls' });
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

  await controls.click();
  await expect(
    page.getByRole('dialog', { name: 'Lorenz controls' }).getByLabel('Speed value'),
  ).toHaveValue('2');
});

test('keeps tune deck slider tracks between 220 and 300px wide', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/lorenz');
  await page.getByRole('button', { name: 'Tune' }).click();
  const dock = page.locator('[data-slot="lorenz-tune"]');
  await expect(dock).toBeVisible();
  const widths = await dock
    .locator('[data-slot="number-slider-track"]')
    .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().width));
  expect(widths).toHaveLength(5);
  for (const width of widths) {
    expect(width).toBeGreaterThanOrEqual(220);
    expect(width).toBeLessThanOrEqual(300);
  }
});

test('keeps phone sheet slider tracks between 220 and 300px wide', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sim/lorenz');
  await page.getByRole('button', { name: 'Controls', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Lorenz controls' });
  await expect(sheet).toBeVisible();
  const widths = await sheet
    .locator('[data-slot="number-slider-track"]')
    .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().width));
  expect(widths).toHaveLength(5);
  for (const width of widths) {
    expect(width).toBeGreaterThanOrEqual(220);
    expect(width).toBeLessThanOrEqual(300);
  }
});

test('keeps the info dialog reading column between 680 and 760px wide', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/lorenz');
  await page.getByRole('button', { name: 'Info', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'About this simulation' });
  await expect(dialog).toBeVisible();
  const box = await dialog.locator('section p').first().boundingBox();
  if (!box) throw new Error('about paragraph box not found');
  expect(box.width).toBeGreaterThanOrEqual(680);
  expect(box.width).toBeLessThanOrEqual(760);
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
