import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import { VitePWA } from "vite-plugin-pwa";
import type { Plugin } from "vite";

// Content Security Policy for the built app. It lists the only places the app may load code from or send data to, so even
// a bug that let text from a transcript or backup run as code couldn't send your keys or data anywhere else.
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://www.youtube.com https://s.ytimg.com",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob: https://i.ytimg.com",
  "media-src 'self' blob: data:",
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
  // Anthropic (Claude), WaniKani, your own Supabase project, Google voice, AnkiConnect on this computer, YouTube titles, and this site (the Android app reads the weekly net.json from it).
  "connect-src 'self' blob: https://api.anthropic.com https://api.wanikani.com https://*.supabase.co wss://*.supabase.co https://texttospeech.googleapis.com http://127.0.0.1:* http://localhost:* https://www.youtube.com https://kouskeyagamoto-dot.github.io",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");
const csp = (): Plugin => ({
  name: "csp", apply: "build",
  transformIndexHtml: html => html.replace("<head>", `<head>\n<meta http-equiv="Content-Security-Policy" content="${CSP}">\n<meta name="referrer" content="strict-origin-when-cross-origin">`),
});

// Relative paths by default, so the build runs from any folder or host; the Pages workflow sets BASE_PATH.
const base = process.env.BASE_PATH || "./";
// The test build is served from /beta/ next to the main app and gets its own name on the home screen.
const beta = process.env.BETA === "1";

export default defineConfig({
  base,
  plugins: [
    preact(),
    csp(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg", "apple-touch-icon.png"],
      manifest: {
        name: beta ? "日本語 Hub β" : "日本語 Hub",
        short_name: beta ? "日本語 β" : "日本語",
        description: "Grammar from N5 to N1, a reader, speaking and reviews, with WaniKani and Anki in one place.",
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
        // Fonts are split into many small files; each is cached the first time a page needs it instead of all up front.
        globIgnores: ["**/*.gz", "**/*.woff", "**/*.woff2"],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // Leave the /beta/ test build to its own service worker.
        navigateFallbackDenylist: beta ? [] : [/\/beta\//],
        runtimeCaching: [
          { urlPattern: /^https:\/\/i\.ytimg\.com\//, handler: "CacheFirst", options: { cacheName: "thumbs", expiration: { maxEntries: 200, maxAgeSeconds: 2592000 } } },
          { urlPattern: ({ request }) => request.destination === "font", handler: "CacheFirst", options: { cacheName: "fonts", expiration: { maxEntries: 600, maxAgeSeconds: 31536000 } } }
        ]
      }
    })
  ]
});
