import { createHmac, timingSafeEqual } from 'node:crypto';

export interface SignedParts {
  timestamp: string;
  method: string;
  path: string;
  body: Buffer | string;
}

/**
 * HMAC-SHA256 over timestamp.METHOD.path.body, as lowercase hex.
 * next-lendloop/convex has its own copy, and both are tested against the same example.
 */
export function sign(secret: string, parts: SignedParts): string {
  return createHmac('sha256', secret)
    .update(`${parts.timestamp}.${parts.method}.${parts.path}.`)
    .update(parts.body)
    .digest('hex');
}

/** Takes the same time wherever the first difference is. */
export function signaturesMatch(expected: string, received: string): boolean {
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}
