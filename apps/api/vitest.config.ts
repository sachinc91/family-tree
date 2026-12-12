// Test infrastructure only. Runs the Worker defined by ./wrangler.jsonc inside the
// Workers runtime (Miniflare). The Worker itself and wrangler.jsonc are created by
// the UOW-01 build, not here.
import { defineConfig } from "vitest/config";
import { cloudflareTest } from "@cloudflare/vitest-plugin";

export default defineConfig({
  plugins: [cloudflareTest({ wrangler: { configPath: "./wrangler.jsonc" } })],
  test: { include: ["test/**/*.test.ts"] },
});
