import { expect, test } from '@playwright/test';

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

test('keeps dock slider tracks between 220 and 300px wide', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/lorenz');
  const dock = page.locator('[data-slot="parameter-dock"]');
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
  await page.getByRole('button', { name: 'Parameters', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Parameters' });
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

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 844, height: 390 },
  { width: 768, height: 800 },
  { width: 640, height: 800 },
  { width: 390, height: 844 },
  { width: 360, height: 800 },
  { width: 320, height: 640 },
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

    const clipped = await page
      .getByRole('heading', { name: 'Lorenz attractor' })
      .evaluate((element) => element.scrollWidth > element.clientWidth);
    expect(clipped).toBe(false);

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
      const gutter = viewport.width >= 640 ? 24 : 16;
      const trayLocator = page.locator('[data-slot="mobile-controls"]');
      const tray = await trayLocator.boundingBox();
      const parameters = await page
        .getByRole('button', { name: 'Parameters', exact: true })
        .boundingBox();
      const info = await page.getByRole('button', { name: 'Info', exact: true }).boundingBox();
      if (!tray || !parameters || !info) {
        throw new Error('phone tray, parameters or info not found');
      }

      const sound = trayLocator.getByRole('button', { name: 'Mute sound' });
      if (viewport.width < 640) {
        await expect(sound).toBeVisible();
        const box = await sound.boundingBox();
        if (!box) throw new Error('phone sound box not found');
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
        await expect(
          page.locator('[data-slot="hud-top"]').getByRole('button', { name: 'Mute sound' }),
        ).toBeHidden();
      } else {
        await expect(sound).toBeHidden();
        await expect(
          page.locator('[data-slot="hud-top"]').getByRole('button', { name: 'Mute sound' }),
        ).toBeVisible();
      }

      const overflow = await trayLocator.evaluate(
        (element) => element.scrollWidth - element.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);

      expect(tray.x).toBeGreaterThanOrEqual(gutter);
      expect(tray.x + tray.width).toBeLessThanOrEqual(viewport.width - gutter);
      if (viewport.width >= 640) {
        expect(tray.width).toBeLessThan(viewport.width - gutter * 2);
        expect(Math.abs(tray.x + tray.width / 2 - viewport.width / 2)).toBeLessThanOrEqual(1);
      }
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
