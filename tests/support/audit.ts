import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

export async function expectTouchTargets(page: Page): Promise<void> {
  const offenders = await page.evaluate(() => {
    const selector = [
      'a[href]',
      'button',
      'input:not([type="hidden"])',
      'select',
      'textarea',
      '[role="button"]',
      '[role="switch"]',
      '[role="combobox"]',
      '[role="slider"]',
    ].join(', ');
    const failures: { label: string; width: number; height: number }[] = [];

    for (const element of document.querySelectorAll<HTMLElement>(selector)) {
      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        continue;
      }
      if (element.closest('[aria-hidden="true"]')) continue;
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0 || rect.bottom <= 0 || rect.right <= 0) continue;

      let width = element.offsetWidth;
      let height = element.offsetHeight;
      for (const pseudo of ['::before', '::after']) {
        const pseudoStyle = getComputedStyle(element, pseudo);
        if (
          pseudoStyle.content === 'none' ||
          pseudoStyle.position !== 'absolute' ||
          pseudoStyle.pointerEvents === 'none'
        ) {
          continue;
        }
        const value = (input: string) => (input === 'auto' ? 0 : parseFloat(input) || 0);
        width = Math.max(
          width,
          element.offsetWidth - value(pseudoStyle.left) - value(pseudoStyle.right),
        );
        height = Math.max(
          height,
          element.offsetHeight - value(pseudoStyle.top) - value(pseudoStyle.bottom),
        );
      }

      if (width < 44 || height < 44) {
        const label =
          element.getAttribute('aria-label') ||
          element.textContent?.trim().replace(/\s+/g, ' ').slice(0, 60) ||
          element.tagName;
        failures.push({ label, width, height });
      }
    }
    return failures;
  });

  expect(offenders, `touch targets under 44px: ${JSON.stringify(offenders)}`).toEqual([]);
}

export async function expectFocusVisible(page: Page): Promise<void> {
  await page.keyboard.press('Tab');
  for (let step = 0; step < 2; step += 1) {
    const focus = await page.evaluate(() => {
      const element = document.activeElement;
      if (!(element instanceof HTMLElement)) return null;
      const style = getComputedStyle(element);
      return {
        outlineStyle: style.outlineStyle,
        outlineWidth: parseFloat(style.outlineWidth),
        outlineColor: style.outlineColor,
      };
    });
    expect(focus, 'a focusable element takes keyboard focus').not.toBeNull();
    expect(focus!.outlineStyle).toBe('solid');
    expect(focus!.outlineWidth).toBeGreaterThanOrEqual(2);
    expect(focus!.outlineColor).not.toBe('rgba(0, 0, 0, 0)');
    await page.keyboard.press('Tab');
  }
}

export async function axeViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return results.violations.map((violation) => {
    const targets = violation.nodes.map((node) => node.target.join(' ')).join(', ');
    return `${violation.id} (${violation.impact ?? 'unknown'}): ${targets}`;
  });
}
