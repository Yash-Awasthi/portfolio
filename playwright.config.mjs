// `npx playwright test` (or `npm run test:e2e`). Runs against `dist/`, so it needs `npm run build` first —
// the same HTML a deploy serves, per-project files included.
import { defineConfig, devices } from '@playwright/test';
const PORT = 4180;

export default defineConfig({
  testDir: 'tests',
  timeout: 45_000,
  fullyParallel: false,
  reporter: [['list'], ['html', { outputFolder: 'reports/playwright', open: 'never' }]],
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'reduced-motion', use: { ...devices['Pixel 7'], reducedMotion: 'reduce' } },
  ],
  webServer: {
    command: 'node tools/serve.mjs 4180',
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: true,
    timeout: 20_000,
  },
});
