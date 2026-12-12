import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // The token test reads the real CSS source, so CSS imports must not be stubbed.
    css: true,
    // Playwright specs live in tests/ and must not run under Vitest.
    include: ['src/**/*.test.ts'],
  },
});
