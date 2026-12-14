// Every test runs once, in Google Chrome on a desktop (Owner, 2026-12-15: one browser is
// enough). Chrome is already on the CI machines, so nothing has to be downloaded there.
// The other browsers of Vision Doc §7.3 are no longer tested automatically.
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  globalSetup: "./fixtures/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: "http://localhost:8787",
    // 8.3: the site opens in Marathi. Tests read English names unless they say otherwise.
    storageState: { cookies: [], origins: [{ origin: "http://localhost:8787", localStorage: [{ name: "language", value: "en" }] }] },
  },
  projects: [{ name: "desktop-chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } }],
  webServer: {
    command: "corepack pnpm run e2e:serve",
    cwd: "..",
    url: "http://localhost:8787",
    reuseExistingServer: false,
    timeout: 120_000,
    env: { COREPACK_ENABLE_DOWNLOAD_PROMPT: "0" },
  },
});
