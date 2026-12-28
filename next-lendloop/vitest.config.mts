import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "convex",
          include: ["convex/**/*.test.ts"],
          environment: "edge-runtime",
          setupFiles: ["convex/tests/timers.setup.ts"],
          env: {
            APP_TIMEZONE: "Asia/Kolkata",
            ALLOW_SEED: "true",
            N8N_WEBHOOK_URL: "http://n8n.test/webhook/loan-events",
            CONVEX_TO_N8N_SECRET: "example-secret-for-tests-only-0123456789",
            N8N_TO_CONVEX_SECRET: "another-secret-for-tests-only-0123456789",
          },
          server: { deps: { inline: ["convex-test"] } },
        },
      },
      {
        test: {
          name: "web",
          include: ["tests/**/*.test.ts"],
          environment: "node",
        },
      },
    ],
  },
});
