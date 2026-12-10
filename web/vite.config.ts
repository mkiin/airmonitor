import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: "frontend",
  plugins: [react()],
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
