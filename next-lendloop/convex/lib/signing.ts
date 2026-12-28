export type SignedParts = {
  timestamp: string;
  method: string;
  path: string;
  body: string;
};

const MAX_AGE_MS = 5 * 60 * 1000;

/**
 * HMAC-SHA256 over timestamp.METHOD.path.body, as lowercase hex.
 * nest-lendloop has its own copy, and both are tested against the same example.
 */
export async function sign(secret: string, parts: SignedParts): Promise<string> {
  const signature = await crypto.subtle.sign("HMAC", await importKey(secret), toBytes(parts));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** True only for a correct signature made in the last five minutes. */
export async function isValidSignature(
  secret: string,
  parts: SignedParts,
  signature: string,
): Promise<boolean> {
  const isRecent =
    /^\d{13}$/.test(parts.timestamp) &&
    Math.abs(Date.now() - Number(parts.timestamp)) <= MAX_AGE_MS;
  if (!isRecent || !/^[0-9a-f]{64}$/.test(signature)) return false;

  const bytes = Uint8Array.from(signature.match(/../g)!, (pair) => parseInt(pair, 16));
  // Web Crypto compares in constant time.
  return crypto.subtle.verify("HMAC", await importKey(secret), bytes, toBytes(parts));
}

function toBytes({ timestamp, method, path, body }: SignedParts) {
  return new TextEncoder().encode([timestamp, method, path, body].join("."));
}

function importKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}
