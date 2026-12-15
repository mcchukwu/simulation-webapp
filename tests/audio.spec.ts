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

async function countAudioStarts(page: Page) {
  return page.evaluate(() => (window as Window & { __audioStarts?: number }).__audioStarts ?? 0);
}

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

test('plays cues across the site but stays silent on links that leave it', async ({ page }) => {
  await page.addInitScript(() => {
    const Original = window.AudioContext;
    let created = 0;
    let starts = 0;

    class CountingAudioContext extends Original {
      constructor(options?: AudioContextOptions) {
        super(options);
        created += 1;
        (window as Window & { __audioContexts?: number }).__audioContexts = created;
      }
    }

    window.AudioContext = CountingAudioContext as typeof AudioContext;
    const originalStart = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (
      this: AudioBufferSourceNode,
      ...args: Parameters<AudioBufferSourceNode['start']>
    ) {
      starts += 1;
      (window as Window & { __audioStarts?: number }).__audioStarts = starts;
      return originalStart.apply(this, args);
    };
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Poke the universe.' })).toBeVisible();
  expect(await audioContextCount(page)).toBe(0);
  expect(await countAudioStarts(page)).toBe(0);

  await page.getByRole('button', { name: /Switch to .* theme/ }).click();
  await expect.poll(() => audioContextCount(page)).toBe(1);
  await expect.poll(() => countAudioStarts(page)).toBe(1);

  await page.getByRole('link', { name: 'Explore', exact: true }).first().click();
  await expect(page).toHaveURL(/\/explore$/);
  await expect.poll(() => countAudioStarts(page)).toBe(2);

  let popupClosed = false;
  page.on('popup', (popup) => {
    popupClosed = true;
    void popup.close();
  });
  await page.route('https://github.com/**', (route) => route.abort());
  await page.locator('footer').getByRole('link', { name: 'GitHub' }).click({ noWaitAfter: true });
  await expect.poll(() => popupClosed).toBe(true);
  await page.waitForTimeout(150);
  expect(await countAudioStarts(page)).toBe(2);
});
