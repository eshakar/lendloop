import { httpRouter } from "convex/server";
import { z } from "zod";
import { internal } from "./_generated/api";
import { type ActionCtx, env, httpAction } from "./_generated/server";
import { isValidSignature } from "./lib/signing";

// Endpoints for n8n only. Every route goes through signedByN8n.

const reminderSchema = z
  .strictObject({
    loanId: z.string().min(1).max(64),
    reminderKey: z.string().max(100),
    status: z.enum(["sent", "failed"]),
    error: z.string().max(200).optional(),
  })
  .refine(({ loanId, reminderKey }) => {
    const [id, date] = reminderKey.split(":");
    return id === loanId && z.iso.date().safeParse(date).success;
  });

const failureSchema = z.strictObject({
  executionId: z.string().min(1).max(100),
  workflowName: z.string().min(1).max(100),
  errorSummary: z.string().min(1).max(300),
});

const http = httpRouter();

http.route({
  path: "/n8n/overdue-loans",
  method: "GET",
  handler: signedByN8n(async (ctx) => Response.json(await ctx.runQuery(internal.reminders.listDue))),
});

http.route({
  path: "/n8n/reminders",
  method: "POST",
  handler: signedByN8n(async (ctx, body) => {
    const reminder = reminderSchema.safeParse(parseJson(body));
    if (!reminder.success) return badRequest();
    const isSaved = await ctx.runMutation(internal.reminders.record, reminder.data);
    return isSaved ? Response.json({ ok: true }) : badRequest();
  }),
});

http.route({
  path: "/n8n/failures",
  method: "POST",
  handler: signedByN8n(async (ctx, body) => {
    const failure = failureSchema.safeParse(parseJson(body));
    if (!failure.success) return badRequest();
    await ctx.runMutation(internal.automation.recordFailure, failure.data);
    return Response.json({ ok: true });
  }),
});

export default http;

/** Checks the signature against the raw body before anything reads that body. */
function signedByN8n(handler: (ctx: ActionCtx, body: string) => Promise<Response>) {
  return httpAction(async (ctx, request) => {
    const body = await request.text();
    const parts = {
      timestamp: request.headers.get("X-LendLoop-Timestamp") ?? "",
      method: request.method,
      path: new URL(request.url).pathname,
      body,
    };
    const signature = request.headers.get("X-LendLoop-Signature") ?? "";
    if (!(await isValidSignature(env.N8N_TO_CONVEX_SECRET, parts, signature))) {
      // The same empty answer for every reason, so a caller learns nothing.
      return new Response(null, { status: 401 });
    }
    return handler(ctx, body);
  });
}

function badRequest() {
  return new Response(null, { status: 400 });
}

function parseJson(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return undefined;
  }
}
