import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

const webPort = process.env.APP_ORIGIN
  ? Number(new URL(process.env.APP_ORIGIN).port || 5173)
  : 5173;

export default defineConfig({
  plugins: [react(), tailwind()],
  server: {
    port: webPort,
    strictPort: true,
    proxy: { "/api": `http://127.0.0.1:${process.env.PORT || 3000}` },
  },
});
