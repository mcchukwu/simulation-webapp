import { expect, test } from '@playwright/test';

test('keeps the longest stage title whole at 320', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/sim/phantom-traffic-jam');
  const heading = page.getByRole('heading', { name: 'Phantom traffic jam' });
  await expect(heading).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const clipped = await heading.evaluate((element) => element.scrollWidth > element.clientWidth);
  expect(clipped).toBe(false);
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
      const quality = await page.locator('[data-slot="quality"]').boundingBox();
      const strip = await page.locator('[data-slot="lorenz-strip"]').boundingBox();
      const readout = await page.locator('[data-slot="lorenz-readout"]').boundingBox();
      if (!quality || !strip || !readout) {
        throw new Error('flight strip or quality not found');
      }

      expect(title.x + title.width).toBeLessThan(quality.x);
      expect(previous.y + previous.height + 8).toBeLessThanOrEqual(strip.y);
      expect(strip.x).toBeGreaterThanOrEqual(24);
      expect(strip.x + strip.width).toBeLessThanOrEqual(viewport.width - 24);
      expect(Math.abs(strip.x + strip.width / 2 - viewport.width / 2)).toBeLessThanOrEqual(1);
      expect(strip.y + strip.height).toBeLessThanOrEqual(viewport.height - 12);
      expect(readout.y).toBeGreaterThanOrEqual(strip.y);
      expect(readout.y + readout.height).toBeLessThanOrEqual(strip.y + strip.height);
      expect(transport.y).toBeGreaterThanOrEqual(strip.y);
      expect(transport.y + transport.height).toBeLessThanOrEqual(strip.y + strip.height);
      expect(await page.locator('[data-slot="parameter-dock"]').count()).toBe(0);
      expect(await page.getByRole('button', { name: 'Parameters', exact: true }).count()).toBe(0);
      expect(await page.locator('[data-slot="stage-hint"]').count()).toBe(0);
    } else {
      const gutter = viewport.width >= 640 ? 24 : 16;
      const trayLocator = page.locator('[data-slot="mobile-controls"]');
      const tray = await trayLocator.boundingBox();
      const controls = await page
        .getByRole('button', { name: 'Controls', exact: true })
        .boundingBox();
      const info = await page.getByRole('button', { name: 'Info', exact: true }).boundingBox();
      const readoutLocator = trayLocator.locator('[data-slot="lorenz-readout"]');
      const chip = await readoutLocator.boundingBox();
      if (!tray || !controls || !info || !chip) {
        throw new Error('phone tray, controls, readout or info not found');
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
      expect(chip.y).toBeGreaterThanOrEqual(tray.y);
      expect(chip.y + chip.height).toBeLessThanOrEqual(tray.y + tray.height);
      expect(chip.x).toBeGreaterThanOrEqual(tray.x);
      expect(chip.x + chip.width).toBeLessThanOrEqual(tray.x + tray.width);
      expect(transport.y).toBeGreaterThanOrEqual(tray.y);
      expect(transport.y + transport.height).toBeLessThanOrEqual(tray.y + tray.height);
      expect(controls.y).toBeGreaterThanOrEqual(tray.y);
      expect(controls.y + controls.height).toBeLessThanOrEqual(tray.y + tray.height);
      expect(title.x + title.width).toBeLessThan(info.x);
      expect(previous.y + previous.height + 8).toBeLessThanOrEqual(tray.y);
      expect(await page.locator('[data-slot="parameter-dock"]').count()).toBe(0);
      expect(await page.locator('[data-slot="stage-hint"]').count()).toBe(0);
    }
  });
}
