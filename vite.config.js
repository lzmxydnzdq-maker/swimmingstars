import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  root: "src",
  publicDir: "../public",
  resolve: {
    alias: [
      {
        find: /^vue$/,
        replacement: "vue/dist/vue.esm-bundler.js",
      },
    ],
  },
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    chunkSizeWarningLimit: 700,
  },
});
