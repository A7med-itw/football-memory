import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 60000,
  webServer: {
    command: 'pnpm preview --host 127.0.0.1 --port 4186 --strictPort',
    url: 'http://127.0.0.1:4186/football-memory/',
  },
  use: {
    baseURL: 'http://127.0.0.1:4186/football-memory/',
    channel: process.env.LOCAL_CHROME ? 'chrome' : undefined,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1360, height: 880 } } },
    { name: 'mobile', use: { viewport: { width: 375, height: 812 } } },
  ],
})
