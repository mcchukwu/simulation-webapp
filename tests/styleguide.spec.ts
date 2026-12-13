import { expect, test } from '@playwright/test';

test('keeps a contents index for every section', async ({ page }) => {
  await page.goto('/styleguide');
  const nav = page.getByRole('navigation', { name: 'Style guide sections' });
  await expect(nav.getByRole('link', { name: 'Buttons' })).toHaveAttribute('href', '#sg-buttons');
  await expect(nav.getByRole('link', { name: 'Sheet' })).toHaveAttribute('href', '#sg-sheet');
});

test('lists every button variant and state', async ({ page }) => {
  await page.goto('/styleguide');
  const table = page.getByRole('table', { name: 'Button variants and states' });
  await expect(table.getByRole('columnheader', { name: 'Disabled' })).toBeVisible();
  await expect(table.getByRole('rowheader', { name: 'Link' })).toBeVisible();
  await expect(table.getByRole('button', { name: 'Primary, disabled' })).toBeDisabled();
  await expect(table.getByRole('button', { name: 'Secondary, focus' })).toBeVisible();
});

test('opens the sample dialog and returns focus to the trigger', async ({ page }) => {
  await page.goto('/styleguide');
  const trigger = page.getByRole('button', { name: 'Open dialog' });
  await trigger.click();

  const dialog = page.getByRole('dialog', { name: 'Simulation settings' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Done' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('opens the rounded bottom sheet and the HUD info dialog', async ({ page }) => {
  await page.goto('/styleguide');

  await page.getByRole('button', { name: 'Open bottom sheet' }).click();
  const sheet = page.getByRole('dialog', { name: 'Parameters' });
  await expect(sheet).toBeVisible();
  await expect(sheet).toHaveCSS('border-top-left-radius', '16px');
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();

  await page.getByRole('button', { name: 'Info', exact: true }).click();
  const info = page.getByRole('dialog', { name: 'About this simulation' });
  await expect(info).toBeVisible();
  await expect(info.getByRole('heading', { name: 'Assumptions' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(info).toBeHidden();
});

test('opens a tooltip on keyboard focus', async ({ page }) => {
  await page.goto('/styleguide');
  const trigger = page.getByRole('button', { name: 'Show info' });
  await trigger.focus();
  await expect(page.getByRole('tooltip')).toContainText('Info');
});

test('keeps a disabled edge key visually quiet on hover', async ({ page }) => {
  await page.goto('/styleguide');
  const chip = page.locator('[data-slot="stage-edge-nav"] button:disabled').first();
  await expect(chip).toBeVisible();
  await chip.scrollIntoViewIfNeeded();

  const surface = chip.locator('span').first();
  const before = await surface.evaluate((element) => getComputedStyle(element).backgroundColor);
  const box = await chip.boundingBox();
  if (!box) throw new Error('disabled edge key has no box');

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(250);
  const after = await surface.evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(after).toBe(before);
});

test('toggles a switch and opens the select menu', async ({ page }) => {
  await page.goto('/styleguide');
  const autoRotate = page.getByRole('switch', { name: 'Auto-rotate the camera' });
  await expect(autoRotate).toBeChecked();
  await autoRotate.click();
  await expect(autoRotate).not.toBeChecked();

  await page.getByRole('combobox', { name: 'Quality' }).click();
  await expect(page.getByRole('option', { name: 'Low' })).toBeVisible();
  await page.getByRole('option', { name: 'Low' }).click();
  await expect(page.getByRole('combobox', { name: 'Quality' })).toContainText('Low');
});
