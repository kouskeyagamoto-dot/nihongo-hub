import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import { VitePWA } from "vite-plugin-pwa";

// Relative paths by default, so the build runs from any folder or host; the Pages workflow sets BASE_PATH.
const base = process.env.BASE_PATH || "./";
// The test build is served from /beta/ next to the main app and gets its own name on the home screen.
const beta = process.env.BETA === "1";

export default defineConfig({
  base,
  plugins: [
    preact(),
    VitePWA({
      registerType: "prompt",
      includeAssets: ["icon.svg", "apple-touch-icon.png"],
      manifest: {
        name: beta ? "日本語 Hub β" : "日本語 Hub",
        short_name: beta ? "日本語 β" : "日本語",
        description: "Grammar, speaking and review for the road to JLPT N2, with WaniKani and Anki in one place.",
        theme_color: "#14193a",
        background_color: "#0c1024",
        display: "standalone",
        start_url: base,
        scope: base,
        // Android: lets you share a YouTube link or text straight into the app.
        share_target: { action: base, method: "GET", params: { title: "title", text: "text", url: "url" } },
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
        ]
      },
      workbox: {
        // The common-words dictionary is precached so the reader works offline; the full one is downloaded on request into IndexedDB.
        globPatterns: ["**/*.{js,css,html,svg,png,woff2,tsv}"],
        globIgnores: ["**/*.gz"],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // Leave the /beta/ test build to its own service worker.
        navigateFallbackDenylist: beta ? [] : [/\/beta\//],
        runtimeCaching: [
          { urlPattern: /^https:\/\/i\.ytimg\.com\//, handler: "CacheFirst", options: { cacheName: "thumbs", expiration: { maxEntries: 200, maxAgeSeconds: 2592000 } } },
          { urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//, handler: "CacheFirst", options: { cacheName: "fonts", expiration: { maxEntries: 40, maxAgeSeconds: 31536000 } } }
        ]
      }
    })
  ]
});
