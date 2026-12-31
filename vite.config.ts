import path from "node:path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

/**
 * What the More page shows as the version: when this build was made, in Indian time, as
 * YYYY.MM.DD-HH:MM. Each deploy builds once, so it is when that deploy went out. Same scheme as UnMoney and UnSplit.
 */
function appVersion(at = new Date()): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(at)
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}.${p.month}.${p.day}-${p.hour}:${p.minute}`;
}

const icon192 = { src: "/icon-192.png", sizes: "192x192", type: "image/png" };

export default defineConfig({
  define: { "import.meta.env.VITE_APP_VERSION": JSON.stringify(appVersion()) },
  plugins: [
    react(),
    tailwindcss(),
    // Installable app: the manifest makes phones offer "Add to Home Screen",
    // the service worker precaches the shell so it opens with no network.
    // Data comes from the offline cache in src/store; the Convex socket is
    // a different origin and is never intercepted.
    VitePWA({
      // A new build waits until the user taps "Update" in the toast
      // (src/main.tsx) instead of reloading under them mid-edit.
      registerType: "prompt",
      includeAssets: ["*.svg", "*.png"],
      manifest: {
        id: "/",
        name: "HeyBits",
        short_name: "HeyBits",
        description: "Tick your habits, keep a photo and a few lines, and rate the day.",
        theme_color: "#f5f1e6",
        background_color: "#f5f1e6",
        display: "standalone",
        display_override: ["standalone", "minimal-ui"],
        start_url: "/",
        scope: "/",
        // A link into our scope from elsewhere lands in the app window that is already open, not a
        // second one, where the browser captures links into installed apps.
        launch_handler: { client_mode: "navigate-existing" },
        lang: "en",
        categories: ["lifestyle", "productivity"],
        icons: [
          icon192,
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          // Android crops these into its own shape; the mark sits in the safe zone.
          { src: "/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
          { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"],
        importScripts: ["/push.js"],
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        // Rolldown gives a module that two chunks import (the entry and a lazy dialog, say) a common
        // chunk of its own, which breaks the app shell into dozens of small files. Everything the
        // entry imports statically stays in one chunk; the lazy chunks keep only what it does not.
        codeSplitting: { groups: [{ name: "app", tags: ["$initial"] }] },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      "@convex": path.resolve(import.meta.dirname, "./convex"),
      "@shared": path.resolve(import.meta.dirname, "./shared"),
    },
  },
});
