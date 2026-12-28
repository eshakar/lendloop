import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";
import { today } from "./lib/dates";
import { softRemoveTool } from "./lib/loanChanges";
import { loanView, toolView } from "./lib/views";

const MAX_LISTED = 200;

export const listTools = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_removedAt_and_category", (q) => q.eq("removedAt", undefined))
      .take(MAX_LISTED);
    const now = today();
    return Promise.all(tools.map((tool) => toolView(ctx, tool, now)));
  },
});

/**
 * Unlike an owner, an admin can remove a tool that is on loan. The loan stays
 * active, so the lender can still mark it as returned.
 */
export const removeTool = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const tool = await ctx.db.get("tools", args.toolId);
    if (!tool || tool.removedAt !== undefined) throw new ConvexError("Tool not found.");
    await softRemoveTool(ctx, tool._id, admin._id);
    return null;
  },
});

export const listLoans = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const loans = await ctx.db.query("loans").order("desc").take(MAX_LISTED);
    const now = today();
    return Promise.all(loans.map((loan) => loanView(ctx, loan, now)));
  },
});

export const listUsers = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").take(MAX_LISTED);
    return users.map((user) => ({
      _id: user._id,
      displayName: user.displayName,
      role: user.role,
      isTrustedLender: user.isTrustedLender,
    }));
  },
});

export const setTrustedLender = mutation({
  args: { userId: v.id("users"), isTrustedLender: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const user = await ctx.db.get("users", args.userId);
    if (!user) throw new ConvexError("User not found.");
    await ctx.db.patch("users", user._id, { isTrustedLender: args.isTrustedLender });
    return null;
  },
});
