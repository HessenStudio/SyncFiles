import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  // Run browsers headless by default – change to "headed: true" if you want to watch.
  use: {
    baseURL: 'http://localhost:5173',
    headless: true,
    // 5 seconds is plenty for the WASM to load; increase if your machine is slow.
    timeout: 30_000,
    // Capture console messages for later assertion
    viewport: { width: 1280, height: 800 },
    ignoreHTTPSErrors: true,
  },

  // Projects let you run the same test in Chromium, Firefox and WebKit.
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],

  // If you want Playwright to start the Vite dev server automatically:
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    timeout: 60_000,
    reuseExistingServer: !process.env.CI,
  },

  reporter: [['list'], ['html', { open: 'never' }]],
});