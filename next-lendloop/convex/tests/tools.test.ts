import { describe, expect, it } from "vitest";
import { api } from "../_generated/api";
import { sampleTool, setup } from "./test.setup";

describe("listing tools", () => {
  it("shows a tool as on loan, and hides it from the public list", async () => {
    const { t, lender, stranger, requestLoan } = await setup();
    const loanId = await requestLoan(0, 2);
    await lender.mutation(api.loans.approve, { loanId });

    expect(await stranger.query(api.tools.list, {})).toMatchObject([{ isAvailable: false }]);
    expect(await t.query(api.tools.listPublic, {})).toEqual([]);

    await lender.mutation(api.loans.markReturned, { loanId });
    expect(await stranger.query(api.tools.list, {})).toMatchObject([{ isAvailable: true }]);
  });

  it("stays available until a future loan starts, and stays on loan while overdue", async () => {
    const { lender, stranger, requestLoan, makeOverdue } = await setup();
    const loanId = await requestLoan(5, 6);
    await lender.mutation(api.loans.approve, { loanId });
    expect(await stranger.query(api.tools.list, {})).toMatchObject([{ isAvailable: true }]);

    await makeOverdue(loanId);
    expect(await stranger.query(api.tools.list, {})).toMatchObject([{ isAvailable: false }]);
  });

  it("filters by category", async () => {
    const { stranger } = await setup();
    expect(await stranger.query(api.tools.list, { category: "garden" })).toEqual([]);
    expect(await stranger.query(api.tools.list, { category: "power tools" })).toHaveLength(1);
  });
});

describe("writing tools", () => {
  it("keeps line breaks out of names, which go into email subjects", async () => {
    const { lender } = await setup();
    await lender.mutation(api.tools.create, { ...sampleTool, name: "Rake\r\nBcc: x" });
    const names = (await lender.query(api.tools.listMine, {})).map((tool) => tool.name);
    expect(names).toContain("Rake Bcc: x");
  });

  it("trims text and enforces length limits on the server", async () => {
    const { lender } = await setup();
    await expect(lender.mutation(api.tools.create, { ...sampleTool, name: "   " })).rejects.toThrow("Name");
    await expect(
      lender.mutation(api.tools.create, { ...sampleTool, name: "x".repeat(81) }),
    ).rejects.toThrow("Name");
    await expect(
      lender.mutation(api.tools.create, { ...sampleTool, description: "x".repeat(501) }),
    ).rejects.toThrow("Description");

    await lender.mutation(api.tools.create, { ...sampleTool, name: "  Rake  " });
    const mine = await lender.query(api.tools.listMine, {});
    expect(mine.map((tool) => tool.name)).toContain("Rake");
  });
});

describe("removing tools", () => {
  it("is blocked while a loan is approved and not returned", async () => {
    const { lender, toolId, requestLoan } = await setup();
    const loanId = await requestLoan(1, 2);
    await lender.mutation(api.loans.approve, { loanId });
    await expect(lender.mutation(api.tools.remove, { toolId })).rejects.toThrow("on loan");

    await lender.mutation(api.loans.markReturned, { loanId });
    await lender.mutation(api.tools.remove, { toolId });
  });

  it("keeps loan history, declines pending requests and tells the borrower", async () => {
    const { t, lender, borrower, toolId, requestLoan } = await setup();
    await requestLoan(1, 2);
    await lender.mutation(api.tools.remove, { toolId });

    expect(await borrower.query(api.loans.listMyRequests, {})).toMatchObject([
      { status: "declined", toolName: "Cordless drill" },
    ]);
    const events = await t.run((ctx) => ctx.db.query("outboxEvents").collect());
    expect(events.map((event) => event.type)).toEqual(["loan.created", "loan.declined"]);
  });

  it("an admin can remove a tool on loan, and the lender can still return it", async () => {
    const { lender, admin, borrower, toolId, requestLoan } = await setup();
    const loanId = await requestLoan(0, 2);
    await lender.mutation(api.loans.approve, { loanId });
    await admin.mutation(api.admin.removeTool, { toolId });

    expect(await borrower.query(api.loans.get, { loanId })).toMatchObject({ status: "approved" });
    await lender.mutation(api.loans.markReturned, { loanId });
  });
});
