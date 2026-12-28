import { v } from "convex/values";
import { internalMutation, internalQuery, type QueryCtx } from "./_generated/server";
import { daysBetween, today } from "./lib/dates";
import { loanToolName } from "./lib/views";

const findReminder = (ctx: QueryCtx, reminderKey: string) =>
  ctx.db
    .query("reminders")
    .withIndex("by_reminderKey", (q) => q.eq("reminderKey", reminderKey))
    .unique();

/** Overdue loans that have not had a reminder today. n8n receives exactly these fields. */
export const listDue = internalQuery({
  args: {},
  handler: async (ctx) => {
    const now = today();
    const overdue = await ctx.db
      .query("loans")
      .withIndex("by_status_and_endDate", (q) => q.eq("status", "approved").lt("endDate", now))
      .collect();

    const due = [];
    for (const loan of overdue) {
      // One key per loan and day, so a second run on the same day sends nothing new.
      const reminderKey = `${loan._id}:${now}`;
      const existing = await findReminder(ctx, reminderKey);
      const borrower = await ctx.db.get("users", loan.borrowerId);
      if (existing?.status === "sent" || !borrower) continue;

      due.push({
        loanId: loan._id,
        borrowerId: borrower.clerkUserId,
        toolName: await loanToolName(ctx, loan._id),
        endDate: loan.endDate,
        daysOverdue: daysBetween(loan.endDate, now),
        reminderKey,
      });
    }
    return due;
  },
});

/**
 * Saves the result of one reminder. The same key always updates the same row,
 * and "sent" is final. Returns false if the loan does not exist.
 */
export const record = internalMutation({
  args: {
    loanId: v.string(),
    reminderKey: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
    error: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<boolean> => {
    const loanId = ctx.db.normalizeId("loans", args.loanId);
    if (!loanId || !(await ctx.db.get("loans", loanId))) return false;

    const existing = await findReminder(ctx, args.reminderKey);
    if (existing?.status === "sent") return true;

    const result =
      args.status === "sent"
        ? { status: args.status, sentAt: Date.now(), error: undefined }
        : { status: args.status, error: args.error };
    if (existing) {
      await ctx.db.patch("reminders", existing._id, result);
    } else {
      await ctx.db.insert("reminders", { loanId, reminderKey: args.reminderKey, ...result });
    }
    return true;
  },
});
