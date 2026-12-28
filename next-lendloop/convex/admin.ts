import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";
import { today } from "./lib/dates";
import { softRemoveTool } from "./lib/loanChanges";
import { loanToolName, loanView, toolView } from "./lib/views";

const MAX_LISTED = 200;
const MAX_ISSUES = 50;

export const listTools = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_removedAt_and_category", (q) => q.eq("removedAt", undefined))
      .take(MAX_LISTED);
    const now = today();
    return Promise.all(
      tools.map(async (tool) => ({
        ...(await toolView(ctx, tool, now)),
        // Needed for the trusted lender switch. Only admins receive it.
        ownerId: tool.ownerId,
      })),
    );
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

/** Notifications, reminders and n8n workflows that went wrong, newest first. */
export const listAutomationIssues = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const [failedEvents, pendingEvents, failedReminders, workflowFailures] = await Promise.all([
      ctx.db
        .query("outboxEvents")
        .withIndex("by_status", (q) => q.eq("status", "failed"))
        .order("desc")
        .take(MAX_ISSUES),
      ctx.db
        .query("outboxEvents")
        .withIndex("by_status", (q) => q.eq("status", "pending"))
        .order("desc")
        .take(MAX_ISSUES),
      ctx.db
        .query("reminders")
        .withIndex("by_status", (q) => q.eq("status", "failed"))
        .order("desc")
        .take(MAX_ISSUES),
      ctx.db.query("automationFailures").order("desc").take(MAX_ISSUES),
    ]);
    // A pending event with an error has failed at least once and will be retried.
    const retryingEvents = pendingEvents.filter((event) => event.lastError !== undefined);

    const issues = await Promise.all([
      ...[...failedEvents, ...retryingEvents].map(async (event) => ({
        _id: event._id,
        kind: "notification" as const,
        eventType: event.type,
        toolName: await loanToolName(ctx, event.loanId),
        isRetrying: event.status === "pending",
        detail: event.lastError ?? "No reason recorded",
        at: event._creationTime,
      })),
      ...failedReminders.map(async (reminder) => ({
        _id: reminder._id,
        kind: "reminder" as const,
        toolName: await loanToolName(ctx, reminder.loanId),
        detail: reminder.error ?? "No reason recorded",
        at: reminder._creationTime,
      })),
      ...workflowFailures.map((failure) => ({
        _id: failure._id,
        kind: "workflow" as const,
        workflowName: failure.workflowName,
        detail: failure.errorSummary,
        at: failure.createdAt,
      })),
    ]);
    return issues.sort((a, b) => b.at - a.at);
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
