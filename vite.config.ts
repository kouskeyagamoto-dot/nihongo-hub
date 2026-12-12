import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import { VitePWA } from "vite-plugin-pwa";

// Relative paths by default, so the build runs from any folder or host; the Pages workflow sets BASE_PATH.
const base = process.env.BASE_PATH || "./";

export default defineConfig({
  base,
  plugins: [
    preact(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "日本語 Hub",
        short_name: "日本語",
        description: "Grammar, speaking and review for the road to JLPT N2, with WaniKani and Anki in one place.",
        theme_color: "#14193a",
        background_color: "#0c1024",
        display: "standalone",
        start_url: base,
        scope: base,
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
        ]
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        runtimeCaching: [
          { urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//, handler: "CacheFirst", options: { cacheName: "fonts", expiration: { maxEntries: 40, maxAgeSeconds: 31536000 } } }
        ]
      }
    })
  ]
});
