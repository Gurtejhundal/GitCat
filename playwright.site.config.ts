import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/site', outputDir: './test-results-site', workers: 1, reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:8768/GitCat/', launchOptions: { executablePath: process.env.GITCAT_CHROME }, trace: 'retain-on-failure' },
  webServer: { command: 'python3 scripts/serve-site.py', url: 'http://127.0.0.1:8768/GitCat/', reuseExistingServer: !process.env.CI },
});
