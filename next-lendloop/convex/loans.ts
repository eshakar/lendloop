import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireLoanParty, requireUser } from "./lib/auth";
import { isValidDate, today } from "./lib/dates";
import { changeLoanStatus, recordLoanEvent } from "./lib/loanChanges";
import { datesOverlap, isOverdue } from "./lib/loanRules";
import { getApprovedLoans, loanActivity, loanView } from "./lib/views";

const MAX_LISTED = 200;

export const request = mutation({
  args: { toolId: v.id("tools"), startDate: v.string(), endDate: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get("tools", args.toolId);
    if (!tool || tool.removedAt !== undefined) throw new ConvexError("Tool not found.");
    if (tool.ownerId === user._id) throw new ConvexError("You cannot borrow your own tool.");

    const { startDate, endDate } = args;
    if (!isValidDate(startDate) || !isValidDate(endDate)) {
      throw new ConvexError("Choose a valid date.");
    }
    if (startDate < today()) throw new ConvexError("The start date is in the past.");
    if (endDate < startDate) throw new ConvexError("The end date is before the start date.");

    const parties = { lenderId: tool.ownerId, borrowerId: user._id };
    const loanId = await ctx.db.insert("loans", {
      toolId: tool._id,
      ...parties,
      startDate,
      endDate,
      status: "pending",
    });
    await recordLoanEvent(ctx, { _id: loanId, ...parties }, "loan.created");
    return loanId;
  },
});

/**
 * The overlap check and the approval are one transaction. If two approvals race,
 * Convex reruns the second one, which then sees the first and is rejected.
 */
export const approve = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, args) => {
    const { loan } = await requireLoanParty(ctx, args.loanId, "lender");

    // Checked again in changeLoanStatus. Checking first gives a clearer error.
    if (loan.status === "pending") {
      const now = today();
      if (loan.endDate < now) throw new ConvexError("These dates have already passed.");

      for (const other of await getApprovedLoans(ctx, loan.toolId)) {
        if (isOverdue(other, now)) {
          throw new ConvexError("This tool is overdue. Mark it as returned first.");
        }
        if (datesOverlap(loan, other)) {
          throw new ConvexError("This tool is already booked for some of these dates.");
        }
      }
    }

    await changeLoanStatus(ctx, loan, "approved");
    return null;
  },
});

export const decline = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, args) => {
    const { loan } = await requireLoanParty(ctx, args.loanId, "lender");
    await changeLoanStatus(ctx, loan, "declined");
    return null;
  },
});

export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, args) => {
    const { loan } = await requireLoanParty(ctx, args.loanId, "lender");
    await changeLoanStatus(ctx, loan, "returned");
    return null;
  },
});

export const cancel = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, args) => {
    const { loan } = await requireLoanParty(ctx, args.loanId, "borrower");
    await changeLoanStatus(ctx, loan, "cancelled");
    return null;
  },
});

export const get = query({
  args: { loanId: v.id("loans") },
  handler: async (ctx, args) => {
    const { loan } = await requireLoanParty(ctx, args.loanId, "either");
    return {
      ...(await loanView(ctx, loan, today())),
      activity: await loanActivity(ctx, loan),
    };
  },
});

/** Loans where the signed-in person is the borrower, newest first. */
export const listMyRequests = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_borrowerId", (q) => q.eq("borrowerId", user._id))
      .order("desc")
      .take(MAX_LISTED);
    const now = today();
    return Promise.all(loans.map((loan) => loanView(ctx, loan, now)));
  },
});

/** Loans where the signed-in person is the lender, newest first. */
export const listIncoming = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_lenderId", (q) => q.eq("lenderId", user._id))
      .order("desc")
      .take(MAX_LISTED);
    const now = today();
    return Promise.all(loans.map((loan) => loanView(ctx, loan, now)));
  },
});
