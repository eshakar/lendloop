import { v } from "convex/values";
import { internal } from "./_generated/api";
import { env, internalAction, internalMutation } from "./_generated/server";
import { sign } from "./lib/signing";

export const MAX_ATTEMPTS = 5;

// Longer than one full try in n8n, including its own retries to NestJS.
const SEND_TIMEOUT_MS = 25_000;

/** 30 seconds, then 1, 2, 4 and 8 minutes. */
const retryDelayMs = (attempt: number) => 30_000 * 2 ** (attempt - 1);

/** Sends one saved event to n8n. Runs right after the loan change commits. */
export const deliver = internalAction({
  args: { id: v.id("outboxEvents") },
  handler: async (ctx, args): Promise<null> => {
    const event = await ctx.runMutation(internal.outbox.startAttempt, args);
    if (!event) return null;

    const error = await sendToN8n(event);
    await ctx.runMutation(internal.outbox.finishAttempt, { ...args, error });
    return null;
  },
});

/**
 * Counts the attempt and schedules the next one before anything is sent. If the
 * action crashes halfway, the event is still retried instead of being forgotten.
 * Returns null when there is nothing left to send.
 */
export const startAttempt = internalMutation({
  args: { id: v.id("outboxEvents") },
  handler: async (ctx, args) => {
    const event = await ctx.db.get("outboxEvents", args.id);
    if (!event || event.status !== "pending") return null;
    if (event.attempts >= MAX_ATTEMPTS) {
      await ctx.db.patch("outboxEvents", event._id, { status: "failed" });
      return null;
    }

    const loan = await ctx.db.get("loans", event.loanId);
    const recipient = await ctx.db.get("users", event.recipientId);
    const tool = loan && (await ctx.db.get("tools", loan.toolId));
    if (!loan || !recipient || !tool) {
      await ctx.db.patch("outboxEvents", event._id, {
        status: "failed",
        lastError: "The loan, tool or recipient no longer exists",
      });
      return null;
    }

    const attempts = event.attempts + 1;
    await ctx.db.patch("outboxEvents", event._id, { attempts });
    await ctx.scheduler.runAfter(retryDelayMs(attempts), internal.outbox.deliver, args);

    // Everything n8n receives. No names or emails, because n8n stores what it gets.
    return {
      eventId: event.eventId,
      type: event.type,
      loanId: loan._id,
      recipientId: recipient.clerkUserId,
      toolName: tool.name,
      startDate: loan.startDate,
      endDate: loan.endDate,
    };
  },
});

export const finishAttempt = internalMutation({
  args: { id: v.id("outboxEvents"), error: v.union(v.string(), v.null()) },
  handler: async (ctx, args) => {
    const event = await ctx.db.get("outboxEvents", args.id);
    if (!event || event.status !== "pending") return null;

    if (args.error === null) {
      await ctx.db.patch("outboxEvents", event._id, { status: "delivered", lastError: undefined });
    } else {
      const isLastAttempt = event.attempts >= MAX_ATTEMPTS;
      await ctx.db.patch("outboxEvents", event._id, {
        status: isLastAttempt ? "failed" : "pending",
        lastError: args.error,
      });
    }
    return null;
  },
});

/** Returns null on success, or a short reason that is safe to store and show. */
async function sendToN8n(event: object): Promise<string | null> {
  const url = new URL(env.N8N_WEBHOOK_URL);
  const body = JSON.stringify(event);
  const timestamp = String(Date.now());
  const signature = await sign(env.CONVEX_TO_N8N_SECRET, {
    timestamp,
    method: "POST",
    path: url.pathname,
    body,
  });

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-LendLoop-Timestamp": timestamp,
        "X-LendLoop-Signature": signature,
      },
      body,
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    return response.status === 200 ? null : `n8n answered with status ${response.status}`;
  } catch {
    return "n8n could not be reached in time";
  }
}
