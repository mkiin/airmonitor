import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    env: { DB_PATH: ":memory:" },
    include: ["{backend,frontend}/src/**/*.test.{ts,tsx}"],
  },
});
