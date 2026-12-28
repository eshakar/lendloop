import { describe, expect, it } from "vitest";
import { checkServerEnv } from "../lib/server-env";

const valid = {
  NEXT_PUBLIC_CONVEX_URL: "http://127.0.0.1:3210",
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_example",
  CLERK_SECRET_KEY: "sk_example",
};

describe("checkServerEnv", () => {
  it("accepts a complete environment", () => {
    expect(() => checkServerEnv(valid)).not.toThrow();
  });

  it("names a missing variable", () => {
    expect(() =>
      checkServerEnv({ ...valid, CLERK_SECRET_KEY: undefined }),
    ).toThrow(/CLERK_SECRET_KEY/);
  });

  it("never puts a value in the error message", () => {
    expect(() =>
      checkServerEnv({ ...valid, CLERK_SECRET_KEY: "wrong-value" }),
    ).toThrow(expect.not.stringContaining("wrong-value"));
  });
});
