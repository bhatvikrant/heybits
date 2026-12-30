import { defineApp } from "convex/server";
import { v } from "convex/values";

export default defineApp({
  env: {
    // "1" on a local deployment turns on the e2e suite's email + password sign-in (convex/auth.ts).
    E2E_AUTH: v.optional(v.string()),
  },
});
