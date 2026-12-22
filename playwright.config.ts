import { defineConfig, devices } from '@playwright/test';

const port = process.env.PORT ?? '4331';
const url = `http://127.0.0.1:${port}`;

/** Runs against the built site in dist/, so `pnpm build` goes first. */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  // GitHub's runner has four cores; the default would use half.
  workers: process.env.CI ? 4 : undefined,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { ...devices['Desktop Chrome'], baseURL: url, trace: 'retain-on-failure' },
  // --ignore-lock keeps the server in the foreground, where Playwright can stop it.
  webServer: { command: `pnpm exec astro preview --port ${port} --ignore-lock`, url, reuseExistingServer: false },
});
