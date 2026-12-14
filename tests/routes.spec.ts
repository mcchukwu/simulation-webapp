import { expect, test } from '@playwright/test';
import {
  axeViolations,
  expectFocusVisible,
  expectNoHorizontalOverflow,
  expectTouchTargets,
} from './support/audit';
import {
  ROUTES,
  VIEWPORTS,
  switchToLight,
  trackConsoleErrors,
  waitForRoute,
} from './support/routes';
import { expectCanvasLive, expectReducedMotionPaused, expectStageLayout } from './support/stage';

test.describe.configure({ timeout: 180_000 });

for (const viewport of VIEWPORTS) {
  for (const route of ROUTES) {
    test(`${route.name} at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ colorScheme: 'dark' });
      const errors = trackConsoleErrors(page);

      await page.goto(route.path);
      await waitForRoute(page, route);
      if (route.title) {
        await expect(page).toHaveTitle(route.title);
      }

      await expectNoHorizontalOverflow(page);
      if (viewport.width <= 768) {
        await expectTouchTargets(page);
      }
      await expectFocusVisible(page);

      if (route.simulation) {
        await expectStageLayout(page, viewport, route);
        await expectCanvasLive(page);
      }

      const darkViolations = await axeViolations(page);
      expect(darkViolations, `dark theme violations on ${route.path}`).toEqual([]);

      await switchToLight(page, viewport, route);
      await expectNoHorizontalOverflow(page);
      const lightViolations = await axeViolations(page);
      expect(lightViolations, `light theme violations on ${route.path}`).toEqual([]);

      if (route.simulation) {
        await expectReducedMotionPaused(page, () => waitForRoute(page, route));
      }

      expect(errors, `console errors on ${route.path}`).toEqual([]);
    });
  }
}
