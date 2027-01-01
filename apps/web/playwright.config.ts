import { defineConfig, devices } from "@playwright/test";

const port = 4173;
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env["CI"],
  retries: process.env["CI"] ? 1 : 0,
  reporter: [["list"]],
  timeout: 30_000,
  use: { baseURL: `http://localhost:${port}`, actionTimeout: 5_000 },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { browserName: "chromium", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    { name: "small", use: { browserName: "chromium", viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true }, testMatch: /campaigns/ },
  ],
  // Runs on what would be put online: `npm run build` first.
  webServer: { command: `node ../../scripts/serve.mjs out ${port}`, port, reuseExistingServer: !process.env["CI"] },
});
