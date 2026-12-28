import type { NextConfig } from "next";
import { checkServerEnv } from "./lib/server-env";

// Stops `next dev`, `next build` and `next start` early if a variable is missing.
checkServerEnv(process.env);

const nextConfig: NextConfig = {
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
