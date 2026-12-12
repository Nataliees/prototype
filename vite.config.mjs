import { defineConfig } from "vite";

// GitHub Pages serves main at /prototype/ without a history fallback.
// Keep the development entry under src, separate from the published HTML.
export default defineConfig(({ mode }) => ({
  root: "src",
  publicDir: "../public",
  base: mode === "pages" ? "./" : "/",
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    assetsDir: "pages-assets",
  },
}));
