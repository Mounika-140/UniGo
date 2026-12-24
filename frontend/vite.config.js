import { defineConfig } from "vite";

const proxy = {
  "/api": {
    target: "http://localhost:8081",
    changeOrigin: true
  }
};

export default defineConfig({
  server: { port: 5173, strictPort: true, proxy },
  preview: { port: 4173, strictPort: true, proxy }
});