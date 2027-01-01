import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  fullyParallel: true,
  workers: 4,
  timeout: 25_000,
  reporter: 'line',
  outputDir: 'node_modules/.playwright',
  use: { actionTimeout: 5_000, baseURL: 'http://localhost:4747', viewport: { width: 1280, height: 860 } },
  webServer: { command: 'npx vite --port 4747', url: 'http://localhost:4747', reuseExistingServer: true },
})
