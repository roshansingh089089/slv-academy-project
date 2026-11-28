import base from './playwright.config';
import { defineConfig } from '@playwright/test';
export default defineConfig({
  ...base,
  webServer: {
    command: 'npm run preview:worker -- --port 3100',
    url: 'http://127.0.0.1:3100',
    reuseExistingServer: false,
    timeout: 120_000,
  },
  use: { ...base.use, baseURL: 'http://127.0.0.1:3100' },
});
