import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // `vite` dev server forwards API calls to `wrangler dev` (apps/api) on 8787.
    proxy: { "/api": "http://localhost:8787" },
  },
});
