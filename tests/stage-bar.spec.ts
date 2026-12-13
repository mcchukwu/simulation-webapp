import { expect, test } from '@playwright/test';

test('aligns the stage bar controls and keeps their boxes still on hover', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/lorenz');
  await expect(page.locator('[data-slot="stage"]')).toHaveAttribute('data-status', 'ready');

  const top = page.locator('[data-slot="hud-top"]');
  const sound = top.getByRole('button', { name: /Mute sound|Unmute sound/ });
  const theme = top.getByRole('button', { name: /Switch to .* theme/ });
  const quality = top.locator('[data-slot="quality"]');
  const info = top.getByRole('button', { name: 'Info', exact: true });
  const fullscreen = top.getByRole('button', { name: /Enter fullscreen|Exit fullscreen/ });

  const controls = [sound, theme, quality, info];
  if ((await fullscreen.count()) > 0) {
    controls.push(fullscreen);
  }

  const boxes = await Promise.all(controls.map((control) => control.boundingBox()));
  if (boxes.some((box) => !box)) {
    throw new Error('stage bar control not found');
  }
  const centres = boxes.map((box) => box!.y + box!.height / 2);
  expect(Math.max(...centres) - Math.min(...centres)).toBeLessThanOrEqual(1);

  const before = await theme.boundingBox();
  await theme.hover();
  const after = await theme.boundingBox();
  expect(after).toEqual(before);
});
