import { defineApp } from "convex/server";
import { v } from "convex/values";

// Convex refuses to deploy if a required variable declared here is missing.
const app = defineApp({
  env: {
    CLERK_JWT_ISSUER_DOMAIN: v.string(),
    APP_TIMEZONE: v.string(),
    // Set only on development deployments. The seed function refuses to run without it.
    ALLOW_SEED: v.optional(v.literal("true")),
  },
});

export default app;
