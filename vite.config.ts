import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    // The design tests read the real CSS source, so CSS imports must not be stubbed.
    css: true,
    // Playwright specs live in tests/ and must not run under Vitest. The scaffold
    // script is plain Node JavaScript, so its test is .mjs.
    include: ['src/**/*.test.ts', 'scripts/**/*.test.mjs'],
  },
});
