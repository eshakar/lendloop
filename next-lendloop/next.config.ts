import type { NextConfig } from "next";
import { checkServerEnv } from "./lib/server-env";

// Stops `next dev`, `next build` and `next start` early if a variable is missing.
checkServerEnv(process.env);

const securityHeaders = [
  // Other sites cannot show LendLoop in a frame and trick people into clicking.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
