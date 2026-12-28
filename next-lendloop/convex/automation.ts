import { v } from "convex/values";
import { internalMutation } from "./_generated/server";

/** Saves a failed n8n run. Reporting the same run again changes nothing. */
export const recordFailure = internalMutation({
  args: { executionId: v.string(), workflowName: v.string(), errorSummary: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("automationFailures")
      .withIndex("by_executionId", (q) => q.eq("executionId", args.executionId))
      .unique();
    if (!existing) await ctx.db.insert("automationFailures", { ...args, createdAt: Date.now() });
    return null;
  },
});
