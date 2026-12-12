import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const API = "http://localhost:8787";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // `vite` dev server forwards API calls to `wrangler dev` (apps/api) on 8787.
    proxy: {
      "/api": {
        target: API,
        // The API refuses changes from other websites (§7.1.1). The page and the API are
        // one site in production; this dev-only proxy makes that true locally too.
        configure: (proxy) => {
          proxy.on("proxyReq", (request) => {
            if (request.getHeader("origin")) request.setHeader("origin", API);
          });
        },
      },
    },
  },
});
