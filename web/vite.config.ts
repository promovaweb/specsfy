/**
 * Vite configuration of the Specsfy web panel.
 *
 * - `vite` (default mode) proxies `/api` to a running `specsfy serve`
 *   (`SPECSFY_API`, default http://localhost:4310).
 * - `vite --mode mock` mounts the in-process mock API from `src/api/mock/`,
 *   so the panel runs without the binary.
 * The build goes to `dist/`, which the binary embeds (spec 0030).
 */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
import { mockApiPlugin } from "./src/api/mock/vite-plugin.ts";

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), ...(mode === "mock" ? [mockApiPlugin()] : [])],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: {
    host: "0.0.0.0",
    proxy: mode === "mock" ? undefined : { "/api": { target: process.env.SPECSFY_API ?? "http://localhost:4310", changeOrigin: true } },
  },
  build: { outDir: "dist", emptyOutDir: true, sourcemap: false, chunkSizeWarningLimit: 1600 },
}));
