import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { env, internalMutation, type MutationCtx } from "./_generated/server";
import { addDays, today } from "./lib/dates";

const LENDER_TOOLS = [
  { name: "Cordless drill", category: "power tools", condition: "good", description: "18V with two batteries and a basic bit set." },
  { name: "Orbital sander", category: "power tools", condition: "fair", description: "Works well. Bring your own sanding discs." },
  { name: "Socket wrench set", category: "hand tools", condition: "like new", description: "40 pieces, metric and imperial." },
  { name: "Hedge trimmer", category: "garden", condition: "good", description: "Electric, 50 cm blade. Needs an extension lead." },
  { name: "Pressure washer", category: "cleaning", condition: "good", description: "Good for patios and bikes. Hose included." },
  { name: "Extension ladder", category: "other", condition: "well used", description: "Reaches 5 m. Heavy, so bring a second person." },
] as const;

const BORROWER_TOOLS = [
  { name: "Stand mixer", category: "kitchen", condition: "like new", description: "Comes with dough hook and whisk." },
  { name: "Four-person tent", category: "camping", condition: "good", description: "All pegs present. Please return it dry." },
  { name: "Wheelbarrow", category: "garden", condition: "well used", description: "Rusty but sturdy." },
  { name: "Carpet cleaner", category: "cleaning", condition: "fair", description: "Cleaning solution is not included." },
] as const;

/**
 * Development only: sample tools, plus one overdue loan for testing reminders.
 * Uses two real accounts, because NestJS looks up their emails in Clerk.
 * npx convex run seed:run '{"lenderClerkUserId":"user_...","borrowerClerkUserId":"user_..."}'
 */
export const run = internalMutation({
  args: { lenderClerkUserId: v.string(), borrowerClerkUserId: v.string() },
  handler: async (ctx, args) => {
    if (env.ALLOW_SEED !== "true") {
      throw new ConvexError("Seeding is off. Set ALLOW_SEED=true on a development deployment.");
    }

    const lenderId = await findUser(ctx, args.lenderClerkUserId);
    const borrowerId = await findUser(ctx, args.borrowerClerkUserId);
    if (lenderId === borrowerId) throw new ConvexError("Use two different accounts.");

    const existing = await ctx.db
      .query("tools")
      .withIndex("by_ownerId_and_removedAt", (q) => q.eq("ownerId", lenderId))
      .first();
    if (existing) throw new ConvexError("The lender already has tools, so nothing was added.");

    const [drillId] = await Promise.all(
      LENDER_TOOLS.map((tool) => ctx.db.insert("tools", { ownerId: lenderId, ...tool })),
    );
    await Promise.all(
      BORROWER_TOOLS.map((tool) => ctx.db.insert("tools", { ownerId: borrowerId, ...tool })),
    );

    // Written directly, because the public functions refuse dates in the past.
    await ctx.db.insert("loans", {
      toolId: drillId,
      lenderId,
      borrowerId,
      startDate: addDays(today(), -7),
      endDate: addDays(today(), -2),
      status: "approved",
    });
    return null;
  },
});

async function findUser(ctx: MutationCtx, clerkUserId: string): Promise<Id<"users">> {
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerkUserId", (q) => q.eq("clerkUserId", clerkUserId))
    .unique();
  if (!user) throw new ConvexError("Both accounts need to sign in to the app once first.");
  return user._id;
}
