// Browser tests for the Sacred Moral & Mythic Atlas (e2e/*.spec.js).
//
//   npm run test:e2e
//
// Runs against a production build served by `vite preview`, in Chromium at
// three viewports: a 390px phone, a tablet and a desktop. @playwright/test is
// pinned to the version whose Chromium build is installed here; elsewhere run
// `npx playwright install chromium` once first. Traces are off by default
// (they cost a lot of CPU); pass `--trace on` to debug a failure.
import { defineConfig } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [['list'], ['github']] : [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'off',
    browserName: 'chromium',
  },
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/sacred-moral-atlas`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1366, height: 900 } } },
    { name: 'tablet', use: { viewport: { width: 820, height: 1180 }, hasTouch: true } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
});
