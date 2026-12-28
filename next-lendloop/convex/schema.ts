import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { category, condition, loanEventType, loanStatus, role } from "./lib/validators";

export default defineSchema({
  users: defineTable({
    tokenIdentifier: v.string(),
    clerkUserId: v.string(),
    displayName: v.string(),
    role,
    isTrustedLender: v.boolean(),
  })
    .index("by_tokenIdentifier", ["tokenIdentifier"])
    .index("by_clerkUserId", ["clerkUserId"]),

  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category,
    condition,
    description: v.string(),
    // Set when a listing is removed. The row stays, so loan history survives.
    removedAt: v.optional(v.number()),
    removedBy: v.optional(v.id("users")),
  })
    .index("by_removedAt_and_category", ["removedAt", "category"])
    .index("by_ownerId_and_removedAt", ["ownerId", "removedAt"]),

  // "Overdue" is not a status. lib/loanRules.ts works it out from endDate.
  loans: defineTable({
    toolId: v.id("tools"),
    lenderId: v.id("users"),
    borrowerId: v.id("users"),
    startDate: v.string(),
    endDate: v.string(),
    status: loanStatus,
    returnedAt: v.optional(v.number()),
  })
    .index("by_toolId_and_status", ["toolId", "status"])
    .index("by_lenderId", ["lenderId"])
    .index("by_borrowerId", ["borrowerId"])
    .index("by_status_and_endDate", ["status", "endDate"]),

  // Notifications waiting to go to n8n, written in the same transaction as the
  // loan change that caused them.
  outboxEvents: defineTable({
    eventId: v.string(),
    type: loanEventType,
    loanId: v.id("loans"),
    recipientId: v.id("users"),
    status: v.union(v.literal("pending"), v.literal("delivered"), v.literal("failed")),
    attempts: v.number(),
    lastError: v.optional(v.string()),
  })
    .index("by_loanId", ["loanId"])
    .index("by_status", ["status"]),

  reminders: defineTable({
    loanId: v.id("loans"),
    reminderKey: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
    sentAt: v.optional(v.number()),
    error: v.optional(v.string()),
  })
    .index("by_reminderKey", ["reminderKey"])
    .index("by_loanId", ["loanId"])
    .index("by_status", ["status"]),

  automationFailures: defineTable({
    executionId: v.string(),
    workflowName: v.string(),
    errorSummary: v.string(),
    createdAt: v.number(),
  }).index("by_executionId", ["executionId"]),
});
