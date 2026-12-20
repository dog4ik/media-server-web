/// <reference types="vitest/config" />

import * as path from "node:path";
import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, loadEnv } from "vite";

import pkg from "./package.json" with { type: "json" };

export default defineConfig(({ mode }) => ({
  plugins: [solid(), tailwindcss()],
  preview: {
    proxy: {
      "/api/": {
        target:
          loadEnv(mode, process.cwd()).VITE_MEDIA_SERVER_URL ||
          "http://localhost:6970",
        changeOrigin: true,
        ws: true,
      },
    },
  },
  define: {
    __CLIENT_VERSION__: JSON.stringify(pkg.version),
    "import.meta.vitest": "undefined",
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      // Add more aliases as needed
    },
  },
  test: {
    includeSource: ["src/**/*.ts"],
    exclude: ["dist/**/*", "node_modules/**/*"],
  },
}));
