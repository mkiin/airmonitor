import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["{backend,collector,frontend}/src/**/*.test.{ts,tsx}"],
  },
});
