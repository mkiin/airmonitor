import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    include: ["{backend,collector,frontend}/src/**/*.test.{ts,tsx}"],
  },
});
