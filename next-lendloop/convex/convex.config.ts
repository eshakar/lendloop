import { defineApp } from "convex/server";
import { v } from "convex/values";

// Convex refuses to deploy if a required variable declared here is missing.
const app = defineApp({
  env: {
    CLERK_JWT_ISSUER_DOMAIN: v.string(),
    APP_TIMEZONE: v.string(),
    // Where loan events go, for example http://localhost:5678/webhook/loan-events
    N8N_WEBHOOK_URL: v.string(),
    // Signs those requests. n8n holds the same value in a credential.
    CONVEX_TO_N8N_SECRET: v.string(),
    // Checks requests that n8n sends to http.ts. A different secret for each direction.
    N8N_TO_CONVEX_SECRET: v.string(),
    // Set only on development deployments. The seed function refuses to run without it.
    ALLOW_SEED: v.optional(v.literal("true")),
  },
});

export default app;
