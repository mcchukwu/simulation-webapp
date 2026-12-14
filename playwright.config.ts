import { defineConfig } from '@playwright/test';

const executablePath = process.env.PW_CHROMIUM;
const launchOptions = executablePath ? { executablePath } : {};

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  retries: 0,
  reporter: [['list']],
  outputDir: 'test-results',
  use: {
    baseURL: 'http://127.0.0.1:5199',
    trace: 'off',
    launchOptions,
  },
  expect: {
    timeout: 10_000,
  },
  webServer: {
    command: 'pnpm -s dev --host 127.0.0.1 --port 5199 --bypass-lock',
    url: 'http://127.0.0.1:5199',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
