import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // The browser calls /api on the same address as the page, as it will in production
    // (where the host forwards /api to the server). Same origin: no CORS, first-party cookie.
    // In Docker the server is reached by its service name (compose.yaml sets the target).
    proxy: { "/api": process.env.API_PROXY_TARGET ?? "http://localhost:8000" },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    globals: true,
    // One worker: on this machine (WSL) parallel jsdom workers slow each other down
    // until tests hit their timeouts; a single worker is both reliable and faster
    maxWorkers: 1,
  },
});
