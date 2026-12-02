/// <reference types="vitest" />
import { defineConfig } from "vite";

export default defineConfig({
  base: "/life-simulator/",
  build: { chunkSizeWarningLimit: 900 },
  test: { environment: "node" },
});
