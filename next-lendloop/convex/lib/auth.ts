import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";

// Identity always comes from ctx.auth, never from function arguments.
// When someone has no access, the error is the same as for a missing record,
// so nobody can find out what exists by guessing IDs.

export async function getCurrentUser(ctx: QueryCtx): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return ctx.db
    .query("users")
    .withIndex("by_tokenIdentifier", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
}

export async function requireUser(ctx: QueryCtx): Promise<Doc<"users">> {
  const user = await getCurrentUser(ctx);
  if (!user) throw new ConvexError("Please sign in to continue.");
  return user;
}

export async function requireAdmin(ctx: QueryCtx): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (user.role !== "admin") throw new ConvexError("Admins only.");
  return user;
}

export async function requireToolOwner(ctx: QueryCtx, toolId: Id<"tools">) {
  const user = await requireUser(ctx);
  const tool = await ctx.db.get("tools", toolId);
  if (!tool || tool.removedAt !== undefined || tool.ownerId !== user._id) {
    throw new ConvexError("Tool not found.");
  }
  return { user, tool };
}

/** Allows only the lender, only the borrower, or either of them. */
export async function requireLoanParty(
  ctx: QueryCtx,
  loanId: Id<"loans">,
  party: "lender" | "borrower" | "either",
) {
  const user = await requireUser(ctx);
  const loan = await ctx.db.get("loans", loanId);
  const isLender = loan?.lenderId === user._id && party !== "borrower";
  const isBorrower = loan?.borrowerId === user._id && party !== "lender";
  if (!loan || !(isLender || isBorrower)) throw new ConvexError("Loan not found.");
  return { user, loan };
}
