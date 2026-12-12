// Test infrastructure only. UOW-20 adds the phone and desktop browser projects
// (§7.3); UOW-01 needs one browser to drive the sign-in screen.
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  globalSetup: "./fixtures/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  use: { baseURL: "http://localhost:8787" },
  projects: [{ name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "corepack pnpm run e2e:serve",
    cwd: "..",
    url: "http://localhost:8787",
    reuseExistingServer: false,
    timeout: 120_000,
    env: { COREPACK_ENABLE_DOWNLOAD_PROMPT: "0" },
  },
});
