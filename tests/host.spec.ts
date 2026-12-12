import { expect, test, type Page } from '@playwright/test';

interface ProbeResult {
  canvasWidth: number;
  canvasHeight: number;
  bufferWidth: number;
  bufferHeight: number;
  stageWidth: number;
  stageHeight: number;
}

interface ProbeWindow extends Window {
  __probeHost: (options: {
    width: number;
    height: number;
    padding: string;
  }) => Promise<ProbeResult>;
}

async function probe(page: Page, padding: string) {
  await page.goto('/tests/fixtures/host.html');
  await page.waitForFunction(
    () => typeof (window as unknown as ProbeWindow).__probeHost === 'function',
  );

  return page.evaluate(
    (value) =>
      (window as unknown as ProbeWindow).__probeHost({
        width: 400,
        height: 300,
        padding: value,
      }),
    padding,
  );
}

function expectCanvasAspect(size: ProbeResult) {
  expect(size.bufferWidth / size.bufferHeight).toBeCloseTo(size.canvasWidth / size.canvasHeight, 2);
  expect(size.bufferWidth / size.bufferHeight).not.toBeCloseTo(
    size.stageWidth / size.stageHeight,
    2,
  );
}

test('sizes the canvas from its own box when padding is on every side', async ({ page }) => {
  const size = await probe(page, '20px');

  expect(size.canvasWidth).toBeCloseTo(360, 0);
  expect(size.canvasHeight).toBeCloseTo(260, 0);
  expectCanvasAspect(size);
});

test('sizes the canvas from its own box when only the bottom is padded', async ({ page }) => {
  const size = await probe(page, '0 0 20px');

  expect(size.canvasWidth).toBeCloseTo(400, 0);
  expect(size.canvasHeight).toBeCloseTo(280, 0);
  expectCanvasAspect(size);
});
