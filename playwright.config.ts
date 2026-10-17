import { defineConfig, devices } from '@playwright/test';

const webPort = process.env.E2E_WEB_PORT ?? '5196';
const apiPort = process.env.E2E_API_PORT ?? '4027';
const staffPort = process.env.E2E_STAFF_PORT ?? '5197';
const webUrl = `http://127.0.0.1:${webPort}`;
const apiUrl = `http://127.0.0.1:${apiPort}`;
const staffUrl = `http://127.0.0.1:${staffPort}`;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: 'list',
  use: { baseURL: webUrl, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } },
    },
    {
      name: 'mobile',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: [
    {
      command: 'pnpm dev:mocks',
      url: 'http://127.0.0.1:4010/health',
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'node node_modules/tsx/dist/cli.mjs apps/api/src/index.ts',
      url: `${apiUrl}/health`,
      reuseExistingServer: false,
      env: {
        DATA_MODE: 'demo',
        CONTENT_MODE: 'demo',
        BOOKING_MODE: 'mockoon',
        MOCKOON_URL: 'http://127.0.0.1:4010',
        WEB_ORIGINS: `${webUrl},${staffUrl}`,
        PORT: apiPort,
        DEMO_STAFF_EMAIL: 'e2e-agent@example.test',
        DEMO_STAFF_PASSWORD: 'e2e-agent-test-password',
      },
    },
    {
      command: `node node_modules/vite/bin/vite.js apps/web --config apps/web/vite.config.ts --host 127.0.0.1 --port ${webPort}`,
      url: webUrl,
      reuseExistingServer: false,
      env: { VITE_API_URL: apiUrl },
    },
    {
      command: `node node_modules/vite/bin/vite.js apps/staff --config apps/staff/vite.config.ts --host 127.0.0.1 --port ${staffPort}`,
      url: staffUrl,
      reuseExistingServer: false,
      env: { VITE_API_URL: apiUrl },
    },
  ],
});
