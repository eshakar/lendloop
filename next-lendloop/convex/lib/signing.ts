export type SignedParts = {
  timestamp: string;
  method: string;
  path: string;
  body: string;
};

/**
 * HMAC-SHA256 over timestamp.METHOD.path.body, as lowercase hex.
 * nest-lendloop has its own copy, and both are tested against the same example.
 */
export async function sign(secret: string, parts: SignedParts): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const message = [parts.timestamp, parts.method, parts.path, parts.body].join(".");
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
