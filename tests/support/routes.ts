import { expect, type Page } from '@playwright/test';
import { THEME_STORAGE_KEY } from '../../src/theme/theme';
import { waitForStageReady, type StageRoute, type Viewport } from './stage';

export type { Viewport } from './stage';

export const VIEWPORTS: Viewport[] = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
  { width: 2560, height: 1080 },
];

export interface RouteCheck extends StageRoute {
  name: string;
  path: string;
  title?: string;
}

export const ROUTES: RouteCheck[] = [
  { name: 'home', path: '/' },
  { name: 'explore', path: '/explore', title: 'Explore simulations | Twirlab' },
  { name: 'category', path: '/category/chaos', title: 'Chaos | Twirlab' },
  {
    name: 'empty category',
    path: '/category/electricity-and-magnetism',
    title: 'Electricity and magnetism | Twirlab',
  },
  {
    name: 'lorenz',
    path: '/sim/lorenz',
    title: 'Lorenz attractor | Twirlab',
    simulation: true,
    bespoke: true,
  },
  {
    name: 'flocking',
    path: '/sim/flocking',
    title: 'Flocking | Twirlab',
    simulation: true,
    bespoke: true,
  },
  {
    name: 'ripple tank',
    path: '/sim/ripple-tank',
    title: 'Ripple tank | Twirlab',
    simulation: true,
    ripple: true,
    bespoke: true,
  },
  {
    name: 'phantom traffic jam',
    path: '/sim/phantom-traffic-jam',
    title: 'Phantom traffic jam | Twirlab',
    simulation: true,
    bespoke: true,
  },
  {
    name: 'orbit sandbox',
    path: '/sim/orbit-sandbox',
    title: 'Orbit sandbox | Twirlab',
    simulation: true,
    bespoke: true,
  },
  {
    name: 'zipper merge',
    path: '/sim/zipper-merge',
    title: 'Zipper merge | Twirlab',
    simulation: true,
    bespoke: true,
  },
  { name: 'missing simulation', path: '/sim/not-a-simulation' },
  { name: 'style guide', path: '/styleguide' },
  { name: 'not found', path: '/missing' },
];

export function trackConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
  return errors;
}

export async function waitForRoute(page: Page, route: RouteCheck): Promise<void> {
  await expect(page.locator('h1').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  if (route.simulation) {
    await waitForStageReady(page);
    return;
  }
  if (route.path === '/') {
    await expect(page.locator('[data-slot="hero"]')).toHaveAttribute('data-status', /live|static/, {
      timeout: 20_000,
    });
  }
}

export async function switchToLight(
  page: Page,
  viewport: Viewport,
  route: RouteCheck,
): Promise<void> {
  if (viewport.width >= 1100) {
    await page.mouse.move(viewport.width / 2, viewport.height / 2);
  }
  const scope = route.simulation
    ? page.locator('[data-slot="hud-top"]').first()
    : page.locator('[data-slot="site-header"]');
  const toggle = scope.getByRole('button', { name: 'Switch to light theme' });
  if ((await toggle.count()) === 0) {
    await page.evaluate((key) => localStorage.setItem(key, 'light'), THEME_STORAGE_KEY);
    await page.reload();
    await waitForRoute(page, route);
  } else {
    await toggle.click();
  }
  await expect(page.locator('html')).not.toHaveClass(/dark/, { timeout: 15_000 });
}
