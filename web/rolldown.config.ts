import { defineConfig } from "rolldown";

export default defineConfig({
  input: "backend/src/index.ts",
  platform: "node",
  output: {
    file: "dist/server.mjs",
    format: "esm",
  },
});
