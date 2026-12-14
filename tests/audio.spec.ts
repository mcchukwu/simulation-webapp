import { expect, test, type Page } from '@playwright/test';

function audioContextCount(page: Page) {
  return page.evaluate(
    () => (window as Window & { __audioContexts?: number }).__audioContexts ?? 0,
  );
}

test('mutes from the stage bar and remembers the choice', async ({ page }) => {
  await page.goto('/sim/lorenz');

  const sound = page.getByRole('button', { name: 'Mute sound' });
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await sound.click();

  await expect(page.getByRole('button', { name: 'Unmute sound' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await page.goto('/');
  const headerSound = page.getByRole('button', { name: 'Unmute sound' });
  await expect(headerSound).toBeVisible();
  await expect(headerSound).toHaveAttribute('aria-pressed', 'true');

  await page.goto('/sim/lorenz');
  await expect(page.getByRole('button', { name: 'Unmute sound' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('toggles mute with the M key', async ({ page }) => {
  await page.goto('/sim/lorenz');
  await expect(page.getByRole('button', { name: 'Mute sound' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );

  await page.keyboard.press('m');
  await expect(page.getByRole('button', { name: 'Unmute sound' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await page.keyboard.press('m');
  await expect(page.getByRole('button', { name: 'Mute sound' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});

test('creates the audio context only after a gesture', async ({ page }) => {
  await page.addInitScript(() => {
    const Original = window.AudioContext;
    let created = 0;

    class CountingAudioContext extends Original {
      constructor(options?: AudioContextOptions) {
        super(options);
        created += 1;
        (window as Window & { __audioContexts?: number }).__audioContexts = created;
      }
    }

    window.AudioContext = CountingAudioContext as typeof AudioContext;
  });

  await page.goto('/sim/lorenz');
  await expect(page.getByRole('heading', { name: 'Lorenz attractor' })).toBeVisible();
  await expect(page.locator('[data-slot="stage"]')).toHaveAttribute('data-status', 'ready');
  await page.waitForTimeout(400);
  expect(await audioContextCount(page)).toBe(0);

  await page.getByRole('button', { name: 'Mute sound' }).click();
  await expect.poll(() => audioContextCount(page)).toBe(1);
});
