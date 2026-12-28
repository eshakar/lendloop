import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { assertCanChangeStatus } from "./loanRules";
import type { LoanEventType, LoanStatus } from "./validators";

/** Saves a notification in the same transaction as the loan change. */
export async function recordLoanEvent(
  ctx: MutationCtx,
  loan: Pick<Doc<"loans">, "_id" | "lenderId" | "borrowerId">,
  type: LoanEventType,
): Promise<void> {
  const isForLender = type === "loan.created" || type === "loan.cancelled";
  await ctx.db.insert("outboxEvents", {
    // Each change happens at most once per loan, so this ID is unique and stable.
    eventId: `${loan._id}:${type}`,
    type,
    loanId: loan._id,
    recipientId: isForLender ? loan.lenderId : loan.borrowerId,
    status: "pending",
    attempts: 0,
  });
}

/** The only place that changes a loan's status. */
export async function changeLoanStatus(
  ctx: MutationCtx,
  loan: Doc<"loans">,
  status: Exclude<LoanStatus, "pending">,
): Promise<void> {
  assertCanChangeStatus(loan.status, status);
  await ctx.db.patch("loans", loan._id, {
    status,
    ...(status === "returned" ? { returnedAt: Date.now() } : {}),
  });
  await recordLoanEvent(ctx, loan, `loan.${status}`);
}

/** Hides a listing, and declines the requests still waiting on it. */
export async function softRemoveTool(
  ctx: MutationCtx,
  toolId: Id<"tools">,
  removedBy: Id<"users">,
): Promise<void> {
  await ctx.db.patch("tools", toolId, { removedAt: Date.now(), removedBy });

  const pendingLoans = await ctx.db
    .query("loans")
    .withIndex("by_toolId_and_status", (q) => q.eq("toolId", toolId).eq("status", "pending"))
    .collect();
  for (const loan of pendingLoans) {
    await changeLoanStatus(ctx, loan, "declined");
  }
}
