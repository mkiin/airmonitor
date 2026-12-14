import { defineConfig } from "rolldown";

export default defineConfig({
  input: {
    server: "backend/src/index.ts",
    collect: "backend/src/collect.ts",
  },
  platform: "node",
  output: {
    dir: "dist",
    entryFileNames: "[name].mjs",
    chunkFileNames: "[name]-[hash].mjs",
    format: "esm",
  },
});
