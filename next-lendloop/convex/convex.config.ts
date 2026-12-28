import { defineApp } from "convex/server";
import { v } from "convex/values";

// Convex refuses to deploy if a variable declared here is missing.
const app = defineApp({
  env: {
    CLERK_JWT_ISSUER_DOMAIN: v.string(),
    APP_TIMEZONE: v.string(),
  },
});

export default app;
