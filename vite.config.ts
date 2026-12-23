/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import path from 'node:path'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Loaded on demand. Without this, the first screenshot would reload the page in development.
  optimizeDeps: { include: ['html2canvas-pro'] },
  test: {
    projects: [
      {
        // Unit and component tests: src/**/*.test.ts(x), in jsdom.
        extends: true,
        test: {
          name: 'unit',
          environment: 'jsdom',
          include: ['src/**/*.test.{ts,tsx}'],
          setupFiles: ['src/test/setup.ts'],
          // Long forms, filled in field by field, can pass the usual 5 seconds on a busy computer.
          testTimeout: 20_000,
        },
      },
      {
        // Every Storybook story rendered in headless Chromium (npm run test:stories).
        extends: true,
        plugins: [storybookTest({ configDir: path.join(import.meta.dirname, '.storybook') })],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
})
