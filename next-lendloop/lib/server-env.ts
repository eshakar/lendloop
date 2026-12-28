import { z } from "zod";

const serverEnvSchema = z.object({
  NEXT_PUBLIC_CONVEX_URL: z.url(),
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().startsWith("pk_"),
  CLERK_SECRET_KEY: z.string().startsWith("sk_"),
});

/** Throws an error that lists variable names only, never their values. */
export function checkServerEnv(source: Record<string, string | undefined>) {
  const result = serverEnvSchema.safeParse(source);
  if (result.success) return;

  const names = result.error.issues.map((issue) => issue.path.join("."));
  throw new Error(
    `Missing or invalid environment variables: ${names.join(", ")}. See .env.example.`,
  );
}
