import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireToolOwner, requireUser } from "./lib/auth";
import { today } from "./lib/dates";
import { softRemoveTool } from "./lib/loanChanges";
import { isOnLoanToday } from "./lib/loanRules";
import { category, condition } from "./lib/validators";
import { getApprovedLoans, toolView } from "./lib/views";

const MAX_NAME = 80;
const MAX_DESCRIPTION = 500;
const MAX_LISTED = 200;

const toolFields = { name: v.string(), category, condition, description: v.string() };

/** Trims the text fields and checks their length on the server. */
function cleanText(input: { name: string; description: string }) {
  // The name goes into email subjects, so line breaks become spaces.
  const name = input.name.replace(/\s+/g, " ").trim();
  const description = input.description.trim();
  if (name.length === 0 || name.length > MAX_NAME) {
    throw new ConvexError(`Name must be between 1 and ${MAX_NAME} characters.`);
  }
  if (description.length > MAX_DESCRIPTION) {
    throw new ConvexError(`Description must be ${MAX_DESCRIPTION} characters or fewer.`);
  }
  return { name, description };
}

/** For signed-out visitors: name and category only. */
export const listPublic = query({
  args: {},
  handler: async (ctx) => {
    const now = today();
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_removedAt_and_category", (q) => q.eq("removedAt", undefined))
      .take(MAX_LISTED);

    const available = [];
    for (const tool of tools) {
      const approvedLoans = await getApprovedLoans(ctx, tool._id);
      if (!isOnLoanToday(approvedLoans, now)) {
        available.push({ name: tool.name, category: tool.category });
      }
    }
    return available;
  },
});

export const list = query({
  args: { category: v.optional(category) },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const now = today();
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_removedAt_and_category", (q) => {
        const active = q.eq("removedAt", undefined);
        return args.category ? active.eq("category", args.category) : active;
      })
      .take(MAX_LISTED);

    return Promise.all(
      tools.map(async (tool) => ({
        ...(await toolView(ctx, tool, now)),
        isMine: tool.ownerId === user._id,
      })),
    );
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const now = today();
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_ownerId_and_removedAt", (q) =>
        q.eq("ownerId", user._id).eq("removedAt", undefined),
      )
      .take(MAX_LISTED);
    return Promise.all(tools.map((tool) => toolView(ctx, tool, now)));
  },
});

export const create = mutation({
  args: toolFields,
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    return ctx.db.insert("tools", {
      ownerId: user._id,
      category: args.category,
      condition: args.condition,
      ...cleanText(args),
    });
  },
});

export const update = mutation({
  args: { toolId: v.id("tools"), ...toolFields },
  handler: async (ctx, args) => {
    const { tool } = await requireToolOwner(ctx, args.toolId);
    await ctx.db.patch("tools", tool._id, {
      category: args.category,
      condition: args.condition,
      ...cleanText(args),
    });
    return null;
  },
});

export const remove = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, args) => {
    const { user, tool } = await requireToolOwner(ctx, args.toolId);
    const approvedLoans = await getApprovedLoans(ctx, tool._id);
    if (approvedLoans.length > 0) {
      throw new ConvexError(
        "This tool is on loan or booked. Mark the loan as returned before deleting it.",
      );
    }
    await softRemoveTool(ctx, tool._id, user._id);
    return null;
  },
});
