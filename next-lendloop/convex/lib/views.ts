import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { isOnLoanToday, isOverdue } from "./loanRules";

// These functions decide which fields leave the server. Documents are never
// returned whole, so a new private field cannot leak by accident.

/** What other people may see about a user. */
export async function personView(ctx: QueryCtx, userId: Id<"users">) {
  const user = await ctx.db.get("users", userId);
  return {
    displayName: user?.displayName ?? "Former member",
    isTrustedLender: user?.isTrustedLender ?? false,
  };
}

export function getApprovedLoans(ctx: QueryCtx, toolId: Id<"tools">) {
  return ctx.db
    .query("loans")
    .withIndex("by_toolId_and_status", (q) => q.eq("toolId", toolId).eq("status", "approved"))
    .collect();
}

export async function toolView(ctx: QueryCtx, tool: Doc<"tools">, today: string) {
  const approvedLoans = await getApprovedLoans(ctx, tool._id);
  return {
    _id: tool._id,
    name: tool.name,
    category: tool.category,
    condition: tool.condition,
    description: tool.description,
    owner: await personView(ctx, tool.ownerId),
    isAvailable: !isOnLoanToday(approvedLoans, today),
    // Dates only, so the date picker can block them. Never who borrowed it.
    bookedDates: approvedLoans.map(({ startDate, endDate }) => ({ startDate, endDate })),
  };
}

export async function loanView(ctx: QueryCtx, loan: Doc<"loans">, today: string) {
  const tool = await ctx.db.get("tools", loan.toolId);
  return {
    _id: loan._id,
    toolName: tool?.name ?? "Removed tool",
    lender: await personView(ctx, loan.lenderId),
    borrower: await personView(ctx, loan.borrowerId),
    startDate: loan.startDate,
    endDate: loan.endDate,
    status: loan.status,
    isOverdue: isOverdue(loan, today),
    returnedAt: loan.returnedAt,
    requestedAt: loan._creationTime,
  };
}

export async function loanToolName(ctx: QueryCtx, loanId: Id<"loans">): Promise<string> {
  const loan = await ctx.db.get("loans", loanId);
  const tool = loan && (await ctx.db.get("tools", loan.toolId));
  return tool?.name ?? "Removed tool";
}

/** What happened to a loan, oldest first. Built from records that already exist. */
export async function loanActivity(ctx: QueryCtx, loan: Doc<"loans">) {
  const events = await ctx.db
    .query("outboxEvents")
    .withIndex("by_loanId", (q) => q.eq("loanId", loan._id))
    .collect();
  const reminders = await ctx.db
    .query("reminders")
    .withIndex("by_loanId", (q) => q.eq("loanId", loan._id))
    .collect();

  return [
    ...events.map((event) => ({ type: event.type, at: event._creationTime })),
    ...reminders
      .filter((reminder) => reminder.status === "sent")
      .map((reminder) => ({
        type: "reminder.sent" as const,
        at: reminder.sentAt ?? reminder._creationTime,
      })),
  ].sort((a, b) => a.at - b.at);
}
