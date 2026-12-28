import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "convex",
          include: ["convex/**/*.test.ts"],
          environment: "edge-runtime",
          env: { APP_TIMEZONE: "Asia/Kolkata", ALLOW_SEED: "true" },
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
