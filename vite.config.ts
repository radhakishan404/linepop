import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  server: {
    headers: {
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "credentialless",
    },
  },
  preview: {
    headers: {
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "credentialless",
    },
  },
  plugins: [
    preact(),
    react({
      include: /remotion-client\/.*\.tsx$/,
    }),
  ],
  optimizeDeps: {
    exclude: ["@huggingface/transformers", "jassub"],
    include: ["react", "react-dom", "remotion", "@remotion/player"],
  },
  worker: {
    format: "es",
  },
  build: {
    target: "es2022",
  },
});
