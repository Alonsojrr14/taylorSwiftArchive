import { defineConfig, devices } from "@playwright/test"

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0, // a retry is reported as "flaky" and records a trace
  forbidOnly: Boolean(process.env.CI),
  timeout: 60_000, // a busy computer can hold a browser for many seconds
  expect: { timeout: 7_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: "http://localhost:5300", locale: "pt-BR", timezoneId: "America/Sao_Paulo", serviceWorkers: "block", trace: "on-first-retry" },
  webServer: { command: "node tests/support/server.mjs", url: "http://localhost:5300", reuseExistingServer: true },
  projects: [
    { name: "android", use: { ...devices["Pixel 7"], locale: "pt-BR" } },
    { name: "iphone", use: { ...devices["iPhone 14"], locale: "pt-BR" } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, locale: "pt-BR" } },
  ],
})
