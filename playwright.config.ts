import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, workers: 4, timeout: 30_000, reporter: 'line', forbidOnly: !!process.env.CI,
  use: { baseURL: 'http://localhost:4173/', trace: 'off', serviceWorkers: 'block', launchOptions: { args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] } },
  projects: [{ name: 'phone', use: { ...devices['Pixel 7'] } }, { name: 'desktop', use: { viewport: { width: 1360, height: 900 } }, testIgnore: /audio|coach/ }],
  webServer: { command: 'npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: !process.env.CI },
});
