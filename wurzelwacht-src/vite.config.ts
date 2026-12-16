/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// Die fertige Version wird nach ../wurzelwacht gebaut. GitHub Pages zeigt sie dann unter …/wurzelwacht/ an.
export default defineConfig({
  base: "./",
  build: { outDir: "../wurzelwacht", emptyOutDir: true },
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: false,
      includeAssets: ["icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"],
      manifest: {
        name: "Wurzelwacht",
        short_name: "Wurzelwacht",
        description: "Verteidige deinen Garten mit Pflanzen gegen Schädlinge.",
        lang: "de",
        start_url: "./",
        scope: "./",
        display: "standalone",
        orientation: "portrait",
        background_color: "#1f3a2a",
        theme_color: "#1f3a2a",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
        ]
      },
      workbox: { globPatterns: ["**/*.{js,css,html,png,svg,webmanifest}"], cleanupOutdatedCaches: true }
    })
  ],
  test: { include: ["tests/**/*.test.ts"], testTimeout: 180000 }
});
