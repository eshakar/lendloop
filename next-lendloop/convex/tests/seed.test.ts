import { afterEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { setup } from "./test.setup";

const accounts = { lenderClerkUserId: "clerk_Sam", borrowerClerkUserId: "clerk_Ben" };

describe("seed", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("adds sample tools and one overdue loan, once", async () => {
    const { t, borrower } = await setup();
    await t.mutation(internal.seed.run, accounts);

    expect(await borrower.query(api.loans.listMyRequests, {})).toMatchObject([{ isOverdue: true }]);
    await expect(t.mutation(internal.seed.run, accounts)).rejects.toThrow("nothing was added");
  });

  it("refuses to run unless ALLOW_SEED is set", async () => {
    const { t } = await setup();
    vi.stubEnv("ALLOW_SEED", "");
    await expect(t.mutation(internal.seed.run, accounts)).rejects.toThrow("Seeding is off");
  });
});
