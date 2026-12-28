import { describe, expect, it } from "vitest";
import { api } from "../_generated/api";
import { day, setup } from "./test.setup";

describe("requesting", () => {
  it("rejects your own tool, bad dates and removed tools", async () => {
    const { lender, borrower, toolId, requestLoan } = await setup();

    await expect(
      lender.mutation(api.loans.request, { toolId, startDate: day(1), endDate: day(2) }),
    ).rejects.toThrow("your own tool");
    await expect(requestLoan(-1, 2)).rejects.toThrow("in the past");
    await expect(requestLoan(3, 2)).rejects.toThrow("before the start date");
    await expect(
      borrower.mutation(api.loans.request, { toolId, startDate: "2030-02-30", endDate: "2030-03-01" }),
    ).rejects.toThrow("valid date");

    await lender.mutation(api.tools.remove, { toolId });
    await expect(requestLoan(1, 2)).rejects.toThrow("Tool not found");
  });

  it("allows a one-day loan that starts today", async () => {
    const { borrower, requestLoan } = await setup();
    const loanId = await requestLoan(0, 0);
    expect(await borrower.query(api.loans.get, { loanId })).toMatchObject({
      status: "pending",
      isOverdue: false,
    });
  });
});

describe("approving", () => {
  it("rejects overlapping dates, including a shared day", async () => {
    const { lender, requestLoan } = await setup();
    const first = await requestLoan(1, 3);
    const sharedDay = await requestLoan(3, 5);
    const later = await requestLoan(4, 6);

    await lender.mutation(api.loans.approve, { loanId: first });
    await expect(lender.mutation(api.loans.approve, { loanId: sharedDay })).rejects.toThrow("already booked");
    await lender.mutation(api.loans.approve, { loanId: later });
  });

  it("is blocked for any dates while the tool is overdue", async () => {
    const { lender, requestLoan, makeOverdue } = await setup();
    const overdue = await requestLoan(0, 1);
    await lender.mutation(api.loans.approve, { loanId: overdue });
    await makeOverdue(overdue);

    const next = await requestLoan(10, 12);
    await expect(lender.mutation(api.loans.approve, { loanId: next })).rejects.toThrow("overdue");

    await lender.mutation(api.loans.markReturned, { loanId: overdue });
    await lender.mutation(api.loans.approve, { loanId: next });
  });

  it("rejects a request whose end date has passed", async () => {
    const { lender, requestLoan, makeOverdue } = await setup();
    const loanId = await requestLoan(0, 1);
    await makeOverdue(loanId);
    await expect(lender.mutation(api.loans.approve, { loanId })).rejects.toThrow("already passed");
  });
});

describe("status changes", () => {
  const actions = {
    approved: api.loans.approve,
    declined: api.loans.decline,
    cancelled: api.loans.cancel,
    returned: api.loans.markReturned,
  };
  type Status = "pending" | keyof typeof actions;
  const allowed: Record<Status, Status[]> = {
    pending: ["approved", "declined", "cancelled"],
    approved: ["returned"],
    declined: [],
    cancelled: [],
    returned: [],
  };

  for (const from of Object.keys(allowed) as Status[]) {
    for (const to of Object.keys(actions) as (keyof typeof actions)[]) {
      const ok = allowed[from].includes(to);
      it(`${from} to ${to} is ${ok ? "allowed" : "rejected"}`, async () => {
        const { t, lender, borrower, requestLoan } = await setup();
        const loanId = await requestLoan(1, 3);
        await t.run((ctx) => ctx.db.patch("loans", loanId, { status: from }));

        const caller = to === "cancelled" ? borrower : lender;
        const result = caller.mutation(actions[to], { loanId });
        if (ok) {
          await result;
          expect(await borrower.query(api.loans.get, { loanId })).toMatchObject({ status: to });
        } else {
          await expect(result).rejects.toThrow("cannot be");
        }
      });
    }
  }
});

describe("overdue", () => {
  it("starts the day after the end date and is never stored", async () => {
    const { t, lender, borrower, requestLoan } = await setup();
    const loanId = await requestLoan(0, 0);
    await lender.mutation(api.loans.approve, { loanId });
    expect(await borrower.query(api.loans.get, { loanId })).toMatchObject({ isOverdue: false });

    await t.run((ctx) => ctx.db.patch("loans", loanId, { startDate: day(-1), endDate: day(-1) }));
    expect(await borrower.query(api.loans.get, { loanId })).toMatchObject({
      isOverdue: true,
      status: "approved",
    });
  });
});

describe("events", () => {
  it("each change records one event for the right person", async () => {
    const { t, lender, borrower, requestLoan } = await setup();
    const returned = await requestLoan(1, 2);
    await lender.mutation(api.loans.approve, { loanId: returned });
    await lender.mutation(api.loans.markReturned, { loanId: returned });
    const declined = await requestLoan(3, 4);
    await lender.mutation(api.loans.decline, { loanId: declined });
    const cancelled = await requestLoan(5, 6);
    await borrower.mutation(api.loans.cancel, { loanId: cancelled });

    const events = await t.run(async (ctx) => {
      const rows = await ctx.db.query("outboxEvents").collect();
      return Promise.all(
        rows.map(async (row) => [row.type, (await ctx.db.get("users", row.recipientId))!.displayName]),
      );
    });
    expect(events).toEqual([
      ["loan.created", "Lena"],
      ["loan.approved", "Ben"],
      ["loan.returned", "Ben"],
      ["loan.created", "Lena"],
      ["loan.declined", "Ben"],
      ["loan.created", "Lena"],
      ["loan.cancelled", "Lena"],
    ]);
  });

  it("a rejected change records nothing", async () => {
    const { t, stranger, requestLoan } = await setup();
    const loanId = await requestLoan(1, 2);
    await expect(stranger.mutation(api.loans.approve, { loanId })).rejects.toThrow();
    expect(await t.run((ctx) => ctx.db.query("outboxEvents").collect())).toHaveLength(1);
  });
});

describe("activity timeline", () => {
  it("lists what happened in order, and only reminders that were sent", async () => {
    const { t, lender, borrower, requestLoan } = await setup();
    const loanId = await requestLoan(1, 2);
    await lender.mutation(api.loans.approve, { loanId });
    const sentAt = Date.now() + 1000;
    await t.run(async (ctx) => {
      await ctx.db.insert("reminders", { loanId, reminderKey: "a", status: "failed" });
      await ctx.db.insert("reminders", { loanId, reminderKey: "b", status: "sent", sentAt });
    });

    const { activity } = await borrower.query(api.loans.get, { loanId });
    expect(activity.map(({ type }) => type)).toEqual([
      "loan.created",
      "loan.approved",
      "reminder.sent",
    ]);
    expect(activity[2].at).toBe(sentAt);
  });
});
