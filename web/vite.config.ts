import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig({
  root: "frontend",
  plugins: [solid()],
  server: {
    proxy: {
      "/api": {
        target: `http://127.0.0.1:${process.env.PORT ?? 3000}`,
        changeOrigin: false,
      },
    },
  },
  resolve: {
    tsconfigPaths: true,
  },
  build: {
    outDir: "../dist/public",
    emptyOutDir: true,
  },
});
