import { existsSync } from 'node:fs';
import { chromium, defineConfig, devices } from '@playwright/test';

// Dedicated port, never reused: other sessions may run their own dev servers
// on Vite's default port, and the gate must test this checkout's code.
const PORT = Number(process.env.E2E_PORT ?? 5199);
const BASE_URL = `http://localhost:${PORT}`;

// Prefer Playwright's bundled Chromium (`npx playwright install chromium`).
// If it is not installed (e.g. the download is blocked), fall back to the
// locally installed Google Chrome.
const hasBundledChromium = existsSync(chromium.executablePath());

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(hasBundledChromium ? {} : { channel: 'chrome' }),
      },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
