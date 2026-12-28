import { z } from 'zod';

const baseSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  N8N_TO_NEST_SECRET: z.string().min(32),
  CLERK_SECRET_KEY: z.string().min(1),
});

// Resend settings are required only when real emails are sent.
const envSchema = z.discriminatedUnion('DELIVERY_DRIVER', [
  baseSchema.extend({ DELIVERY_DRIVER: z.literal('mock') }),
  baseSchema.extend({
    DELIVERY_DRIVER: z.literal('email'),
    RESEND_API_KEY: z.string().min(1),
    EMAIL_FROM: z.string().min(1),
  }),
]);

export type Env = z.infer<typeof envSchema>;

/** Injection token for the validated environment. */
export const ENV = Symbol('ENV');

/**
 * Checks the environment once at startup, so a bad setup fails immediately.
 * The error lists variable names only. It never includes their values.
 */
export function loadEnv(source: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse({
    ...source,
    DELIVERY_DRIVER: source.DELIVERY_DRIVER || 'mock',
  });

  if (!result.success) {
    const names = result.error.issues.map((issue) => issue.path.join('.'));
    throw new Error(
      `Missing or invalid environment variables: ${[...new Set(names)].join(', ')}`,
    );
  }

  return result.data;
}
