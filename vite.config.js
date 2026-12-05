import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  resolve: {
    alias: [
      {
        find: /^vue$/,
        replacement: "vue/dist/vue.esm-bundler.js",
      },
    ],
  },
  build: {
    chunkSizeWarningLimit: 700,
  },
});
