import { describe, expect, it } from "vitest";
import { api, internal } from "../_generated/api";
import { modules, sampleTool, setup } from "./test.setup";

describe("tools", () => {
  it("only the owner can edit or delete a tool", async () => {
    const { stranger, admin, toolId } = await setup();
    const changes = { toolId, ...sampleTool, name: "Taken over" };

    await expect(stranger.mutation(api.tools.update, changes)).rejects.toThrow("Tool not found");
    await expect(stranger.mutation(api.tools.remove, { toolId })).rejects.toThrow("Tool not found");
    await expect(admin.mutation(api.tools.update, changes)).rejects.toThrow("Tool not found");
  });

  it("signed-out visitors cannot browse or create tools", async () => {
    const { t } = await setup();
    await expect(t.query(api.tools.list, {})).rejects.toThrow("Please sign in");
    await expect(t.mutation(api.tools.create, sampleTool)).rejects.toThrow("Please sign in");
  });
});

describe("loans", () => {
  it("an unrelated user cannot read or change a loan", async () => {
    const { stranger, requestLoan } = await setup();
    const loanId = await requestLoan(1, 3);

    await expect(stranger.query(api.loans.get, { loanId })).rejects.toThrow("Loan not found");
    for (const action of [
      api.loans.approve,
      api.loans.decline,
      api.loans.markReturned,
      api.loans.cancel,
    ]) {
      await expect(stranger.mutation(action, { loanId })).rejects.toThrow("Loan not found");
    }
  });

  it("an admin cannot approve or return other people's loans", async () => {
    const { admin, requestLoan } = await setup();
    const loanId = await requestLoan(1, 3);
    await expect(admin.mutation(api.loans.approve, { loanId })).rejects.toThrow("Loan not found");
    await expect(admin.mutation(api.loans.markReturned, { loanId })).rejects.toThrow("Loan not found");
  });

  it("the borrower cannot approve, and the lender cannot cancel", async () => {
    const { lender, borrower, requestLoan } = await setup();
    const loanId = await requestLoan(1, 3);
    await expect(borrower.mutation(api.loans.approve, { loanId })).rejects.toThrow("Loan not found");
    await expect(lender.mutation(api.loans.cancel, { loanId })).rejects.toThrow("Loan not found");
  });
});

describe("admin", () => {
  it("a non-admin cannot use any admin function", async () => {
    const { t, stranger, toolId } = await setup();
    const userId = await t.run(async (ctx) => (await ctx.db.query("users").first())!._id);

    await expect(stranger.query(api.admin.listTools, {})).rejects.toThrow("Admins only");
    await expect(stranger.query(api.admin.listLoans, {})).rejects.toThrow("Admins only");
    await expect(stranger.mutation(api.admin.removeTool, { toolId })).rejects.toThrow("Admins only");
    await expect(
      stranger.mutation(api.admin.setTrustedLender, { userId, isTrustedLender: true }),
    ).rejects.toThrow("Admins only");
  });

  it("an admin can remove a listing and mark a trusted lender", async () => {
    const { admin, stranger, toolId } = await setup();
    const [listing] = await admin.query(api.admin.listTools, {});

    await admin.mutation(api.admin.setTrustedLender, {
      userId: listing.ownerId,
      isTrustedLender: true,
    });
    const [tool] = await stranger.query(api.tools.list, {});
    expect(tool.owner).toEqual({ displayName: "Lena", isTrustedLender: true });

    await admin.mutation(api.admin.removeTool, { toolId });
    expect(await stranger.query(api.tools.list, {})).toEqual([]);
  });
});

describe("roles", () => {
  it("new users are plain users, and signing in again keeps an admin's role", async () => {
    const { stranger, admin } = await setup();
    expect(await stranger.query(api.users.current, {})).toMatchObject({ role: "user" });

    await admin.mutation(api.users.ensureCurrentUser, {});
    expect(await admin.query(api.users.current, {})).toMatchObject({ role: "admin" });
  });

  it("only the internal function can make an admin", async () => {
    const { t, stranger } = await setup();
    await t.mutation(internal.users.makeAdmin, { clerkUserId: "clerk_Sam" });
    expect(await stranger.query(api.users.current, {})).toMatchObject({ role: "admin" });
  });

  it("no public function accepts a role or an identity", async () => {
    const forbidden = /"(role|ownerId|lenderId|borrowerId|clerkUserId|tokenIdentifier)"/;
    const publicFunctions: string[] = [];

    for (const [path, load] of Object.entries(modules)) {
      if (path.includes("_generated")) continue;
      for (const [name, value] of Object.entries((await load()) as object)) {
        const fn = value as { isPublic?: boolean; exportArgs?: () => string };
        if (!fn?.isPublic || !fn.exportArgs) continue;
        publicFunctions.push(name);
        expect(fn.exportArgs(), `${path} ${name}`).not.toMatch(forbidden);
      }
    }
    expect(publicFunctions).toContain("setTrustedLender");
  });
});

describe("privacy", () => {
  it("the public query returns exactly name and category", async () => {
    const { t } = await setup();
    expect(await t.query(api.tools.listPublic, {})).toEqual([
      { name: "Cordless drill", category: "power tools" },
    ]);
  });

  it("other people see a first name only", async () => {
    const { t, borrower } = await setup();
    const session = t.withIdentity({
      name: "Priya Sharma",
      subject: "clerk_Priya",
      issuer: "https://clerk.test",
      tokenIdentifier: "https://clerk.test|clerk_Priya",
    });
    await session.mutation(api.users.ensureCurrentUser, {});
    await session.mutation(api.tools.create, { ...sampleTool, name: "Rake" });

    const tools = await borrower.query(api.tools.list, {});
    expect(tools.find((tool) => tool.name === "Rake")!.owner.displayName).toBe("Priya");
  });

  it("no view returns an email or a Clerk ID", async () => {
    const { lender, borrower, admin, requestLoan } = await setup();
    const loanId = await requestLoan(1, 3);
    const everything = JSON.stringify([
      await borrower.query(api.tools.list, {}),
      await borrower.query(api.loans.get, { loanId }),
      await borrower.query(api.loans.listMyRequests, {}),
      await lender.query(api.loans.listIncoming, {}),
      await lender.query(api.users.current, {}),
      await admin.query(api.admin.listLoans, {}),
      await admin.query(api.admin.listTools, {}),
    ]);
    expect(everything).toContain("Ben");
    expect(everything).not.toMatch(/@example\.com|clerk_|clerk\.test/);
  });
});
