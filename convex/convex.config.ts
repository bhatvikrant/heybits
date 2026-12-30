import { defineApp } from "convex/server";
import { v } from "convex/values";

export default defineApp({
  env: {
    // "1" on a local deployment turns on the e2e suite's email + password sign-in (convex/auth.ts).
    E2E_AUTH: v.optional(v.string()),
    // Claude, for the daily quote (convex/quotes.ts). Without it every quote comes from the checked list.
    ANTHROPIC_API_KEY: v.optional(v.string()),
    // The app's own key pair for notifications (npm run push:setup). Without it the evening reminder is not offered.
    VAPID_PUBLIC_KEY: v.optional(v.string()),
    VAPID_PRIVATE_KEY: v.optional(v.string()),
  },
});
