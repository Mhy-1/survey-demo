import { defineConfig, devices } from '@playwright/test'

const port = 53120

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'], testMatch: 'loop.spec.ts' },
    { name: 'webkit', use: devices['Desktop Safari'], testMatch: 'loop.spec.ts' },
    { name: 'phone', use: devices['Pixel 7'], testMatch: ['loop.spec.ts', 'pages.spec.ts'] },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${port} --strictPort`,
    port,
    reuseExistingServer: false,
  },
})
