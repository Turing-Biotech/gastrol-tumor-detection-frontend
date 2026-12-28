import { defineConfig } from "vite";
import solid from "@solidjs/vite-plugin";

export default defineConfig({
  // GitHub Pages project site: https://turing-biotech.github.io/gastrol-tumor-detection-frontend/
  base: "/gastrol-tumor-detection-frontend/",
  plugins: [solid()],
  server: { port: 3000 },
  build: { outDir: "dist" },
});
