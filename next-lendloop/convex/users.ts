import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { getCurrentUser } from "./lib/auth";

const MAX_DISPLAY_NAME = 60;

/** Creates the signed-in person's record, or refreshes their name. */
export const ensureCurrentUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Please sign in to continue.");

    // Other people see this name, so it is a first name only, and never falls
    // back to the email address.
    const name = identity.name?.trim() || identity.nickname?.trim() || "Neighbor";
    const displayName = name.split(/\s+/)[0].slice(0, MAX_DISPLAY_NAME);

    const user = await getCurrentUser(ctx);
    if (!user) {
      await ctx.db.insert("users", {
        tokenIdentifier: identity.tokenIdentifier,
        clerkUserId: identity.subject,
        displayName,
        role: "user",
        isTrustedLender: false,
      });
    } else if (user.displayName !== displayName) {
      await ctx.db.patch("users", user._id, { displayName });
    }
    return null;
  },
});

/** Returns null until ensureCurrentUser has run. */
export const current = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;
    return {
      displayName: user.displayName,
      role: user.role,
      isTrustedLender: user.isTrustedLender,
    };
  },
});

/**
 * The only way to make an admin. Internal, so it runs from the CLI or dashboard:
 * npx convex run users:makeAdmin '{"clerkUserId":"user_..."}'
 */
export const makeAdmin = internalMutation({
  args: { clerkUserId: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkUserId", (q) => q.eq("clerkUserId", args.clerkUserId))
      .unique();
    if (!user) throw new ConvexError("No such user. They need to sign in once first.");
    await ctx.db.patch("users", user._id, { role: "admin" });
    return null;
  },
});
