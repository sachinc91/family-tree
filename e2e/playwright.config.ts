// The browsers the site must work in (Vision Doc §7.3). Every unit's own tests run once, in
// desktop Chromium; the §6 journey (UOW-20) runs in each phone and desktop browser §7.3.1 and
// §7.3.2 name. Real Chrome, Edge and Safari aren't installed everywhere, so a project whose
// browser is missing is skipped with a note rather than failing the run: pass
// JOURNEY_BROWSERS=all to insist on every one of them.
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

/** The §6 journey, the one spec that runs in every browser (§7.3). */
const JOURNEY = /uow-20-journey\.spec\.ts/;

/** Browsers Playwright downloads itself; the others come from the machine. */
const BUNDLED = ["chromium", "firefox", "webkit"];

/** Which browsers are installed, so a missing one is skipped instead of failing the run. */
function installed(browser: string): boolean {
  if (process.env.JOURNEY_BROWSERS === "all") return true;
  if (BUNDLED.includes(browser)) return hasBundled(browser);
  return hasChannel(browser);
}

function browsersFolder(): string {
  if (process.env.PLAYWRIGHT_BROWSERS_PATH) return process.env.PLAYWRIGHT_BROWSERS_PATH;
  const home = homedir();
  if (process.platform === "win32") return join(home, "AppData", "Local", "ms-playwright");
  if (process.platform === "darwin") return join(home, "Library", "Caches", "ms-playwright");
  return join(home, ".cache", "ms-playwright");
}

function hasBundled(browser: string): boolean {
  try {
    return readdirSync(browsersFolder()).some((name) => name.startsWith(`${browser}-`) || name.startsWith(`${browser}_`));
  } catch {
    return false;
  }
}

/** Real Chrome, Edge and Safari are installed by the operating system, not by Playwright. */
function hasChannel(channel: string): boolean {
  const windowsPaths: Record<string, string[]> = {
    chrome: ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"],
    msedge: ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"],
  };
  const otherPaths: Record<string, string[]> = {
    chrome: ["/usr/bin/google-chrome", "/opt/google/chrome/chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"],
    msedge: ["/usr/bin/microsoft-edge", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"],
  };
  const paths = (process.platform === "win32" ? windowsPaths[channel] : otherPaths[channel]) ?? [];
  return paths.some((path) => existsSync(path));
}

/** One journey project, or none at all when that browser isn't on this machine. */
function journeyProject(name: string, use: Record<string, unknown>, browser: string) {
  if (!installed(browser)) {
    console.warn(`[playwright] skipping the ${name} journey: ${browser} isn't installed here (§7.3).`);
    return [];
  }
  return [{ name, testMatch: JOURNEY, use }];
}

export default defineConfig({
  testDir: "./tests",
  globalSetup: "./fixtures/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  use: { baseURL: "http://localhost:8787" },
  projects: [
    // Everything except the journey, in one browser.
    { name: "desktop-chromium", testIgnore: JOURNEY, use: { ...devices["Desktop Chrome"] } },
    // §7.3.1 phone browsers: current Safari and Chrome.
    ...journeyProject("phone-safari", { ...devices["iPhone 14"] }, "webkit"),
    ...journeyProject("phone-chrome", { ...devices["Pixel 7"] }, "chromium"),
    // §7.3.2 desktop browsers: current Chrome, Edge and Safari.
    ...journeyProject("desktop-chrome", { ...devices["Desktop Chrome"], channel: "chrome" }, "chrome"),
    ...journeyProject("desktop-edge", { ...devices["Desktop Edge"], channel: "msedge" }, "msedge"),
    ...journeyProject("desktop-safari", { ...devices["Desktop Safari"] }, "webkit"),
  ],
  webServer: {
    command: "corepack pnpm run e2e:serve",
    cwd: "..",
    url: "http://localhost:8787",
    reuseExistingServer: false,
    timeout: 120_000,
    env: { COREPACK_ENABLE_DOWNLOAD_PROMPT: "0" },
  },
});
