import { expect, it } from "vitest";
import { sign } from "../lib/signing";

// nest-lendloop/test/signing.spec.ts checks the same example, so the two copies
// of the signing code cannot drift apart.
it("matches the shared example", async () => {
  const signature = await sign("example-secret-for-tests-only-0123456789", {
    timestamp: "1700000000000",
    method: "POST",
    path: "/notifications",
    body: '{"eventId":"loan1:loan.created","toolName":"Jürgen\'s drill"}',
  });
  expect(signature).toBe("6b5297a26c9e2a976c6f0cc4b0e3f9b506d87c4d810355dc28215207b545d9af");
});
