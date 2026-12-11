import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { TanStackRouterVite } from "@tanstack/router-plugin/vite";
import path from "node:path";

// BASE_PATH lets the same build run at a domain root (Coder preview, Vercel,
// Netlify) or under a sub-path (GitHub Pages: /codi-avatar-generator/).
export default defineConfig({
  base: process.env.BASE_PATH ?? "./",
  plugins: [TanStackRouterVite({ target: "react", autoCodeSplitting: true }), react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
  server: { allowedHosts: true },
  preview: { allowedHosts: true },
});
