import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    license: { fileName: "licenses/web-dependencies.md" },
  },
  server: {
    host: "localhost",
    port: 8080,
    proxy: { "/api": "http://127.0.0.1:3000" },
  },
});
