import { describe, expect, it } from "vitest";
import { api } from "../_generated/api";
import { sign } from "../lib/signing";
import { day, setup } from "./test.setup";

const SECRET = "another-secret-for-tests-only-0123456789";
const MINUTE = 60_000;

type Backend = Awaited<ReturnType<typeof setup>>["t"];
type Options = { secret?: string; ageMs?: number; signedBody?: string };

/** Calls an endpoint the way n8n does. */
async function call(t: Backend, method: string, path: string, payload?: unknown, options: Options = {}) {
  const body = payload === undefined ? "" : JSON.stringify(payload);
  const timestamp = String(Date.now() - (options.ageMs ?? 0));
  const signature = await sign(options.secret ?? SECRET, {
    timestamp,
    method,
    path,
    body: options.signedBody ?? body,
  });
  return t.fetch(path, {
    method,
    headers: { "X-LendLoop-Timestamp": timestamp, "X-LendLoop-Signature": signature },
    ...(body && { body }),
  });
}

async function setupOverdueLoan() {
  const backend = await setup();
  const loanId = await backend.requestLoan(0, 1);
  await backend.lender.mutation(api.loans.approve, { loanId });
  await backend.makeOverdue(loanId);
  return { ...backend, loanId, reminderKey: `${loanId}:${day(0)}` };
}

const readReminders = (t: Backend) => t.run((ctx) => ctx.db.query("reminders").collect());

describe("signatures", () => {
  it.each([
    ["GET", "/n8n/overdue-loans"],
    ["POST", "/n8n/reminders"],
    ["POST", "/n8n/failures"],
  ])("%s %s refuses missing, wrong and expired signatures", async (method, path) => {
    const { t } = await setup();
    const payload = method === "POST" ? {} : undefined;

    const responses = [
      await t.fetch(path, { method }),
      await call(t, method, path, payload, { secret: "x".repeat(40) }),
      // The secret for the other direction must not work here.
      await call(t, method, path, payload, { secret: "example-secret-for-tests-only-0123456789" }),
      await call(t, method, path, payload, { ageMs: 6 * MINUTE }),
      await call(t, method, path, payload, { ageMs: -6 * MINUTE }),
      await call(t, method, path, payload, { signedBody: "changed" }),
    ];
    for (const response of responses) {
      expect(response.status).toBe(401);
      expect(await response.text()).toBe("");
    }
  });
});

describe("GET /n8n/overdue-loans", () => {
  it("returns overdue loans with only the agreed fields", async () => {
    const { t, loanId, reminderKey, requestLoan } = await setupOverdueLoan();
    await requestLoan(5, 6);

    const response = await call(t, "GET", "/n8n/overdue-loans");
    expect(await response.json()).toEqual([
      {
        loanId,
        borrowerId: "clerk_Ben",
        toolName: "Cordless drill",
        endDate: day(-1),
        daysOverdue: 1,
        reminderKey,
      },
    ]);
  });

  it("skips loans reminded today, but not failed ones", async () => {
    const { t, loanId, reminderKey } = await setupOverdueLoan();
    const listDue = async () => (await call(t, "GET", "/n8n/overdue-loans")).json();

    await call(t, "POST", "/n8n/reminders", { loanId, reminderKey, status: "failed" });
    expect(await listDue()).toHaveLength(1);
    await call(t, "POST", "/n8n/reminders", { loanId, reminderKey, status: "sent" });
    expect(await listDue()).toEqual([]);
  });
});

describe("POST /n8n/reminders", () => {
  it("writing the same reminder twice creates one record", async () => {
    const { t, loanId, reminderKey } = await setupOverdueLoan();
    const reminder = { loanId, reminderKey, status: "sent" };
    expect((await call(t, "POST", "/n8n/reminders", reminder)).status).toBe(200);
    expect((await call(t, "POST", "/n8n/reminders", reminder)).status).toBe(200);
    expect(await readReminders(t)).toHaveLength(1);
  });

  it("changes failed to sent, but never sent to failed", async () => {
    const { t, loanId, reminderKey } = await setupOverdueLoan();
    const send = (status: string, error?: string) =>
      call(t, "POST", "/n8n/reminders", { loanId, reminderKey, status, error });

    await send("failed", "Not delivered");
    expect(await readReminders(t)).toMatchObject([{ status: "failed", error: "Not delivered" }]);
    await send("sent");
    await send("failed", "Too late");
    const [reminder] = await readReminders(t);
    expect(reminder.status).toBe("sent");
    expect(reminder.error).toBeUndefined();
  });

  it("rejects unknown loans, foreign keys and extra fields", async () => {
    const { t, toolId, loanId, reminderKey } = await setupOverdueLoan();
    const valid = { loanId, reminderKey, status: "sent" };
    for (const body of [
      { ...valid, loanId: toolId, reminderKey: `${toolId}:${day(0)}` },
      { ...valid, reminderKey: `other:${day(0)}` },
      { ...valid, reminderKey: `${loanId}:someday` },
      { ...valid, email: "ben@example.com" },
    ]) {
      expect((await call(t, "POST", "/n8n/reminders", body)).status).toBe(400);
    }
    expect(await readReminders(t)).toEqual([]);
  });
});

describe("POST /n8n/failures", () => {
  const failure = { executionId: "42", workflowName: "Overdue reminders", errorSummary: "Convex timed out" };

  it("records each n8n run once", async () => {
    const { t } = await setup();
    await call(t, "POST", "/n8n/failures", failure);
    expect((await call(t, "POST", "/n8n/failures", failure)).status).toBe(200);
    expect(await t.run((ctx) => ctx.db.query("automationFailures").collect())).toHaveLength(1);
  });

  it("rejects a summary that is too long", async () => {
    const { t } = await setup();
    const response = await call(t, "POST", "/n8n/failures", { ...failure, errorSummary: "x".repeat(301) });
    expect(response.status).toBe(400);
  });
});

describe("the admin list of problems", () => {
  it("shows every kind of failure to admins only", async () => {
    const { t, admin, lender, loanId, reminderKey } = await setupOverdueLoan();
    await call(t, "POST", "/n8n/reminders", { loanId, reminderKey, status: "failed", error: "Not delivered" });
    await call(t, "POST", "/n8n/failures", {
      executionId: "42",
      workflowName: "Overdue reminders",
      errorSummary: "Convex timed out",
    });
    await t.run(async (ctx) => {
      const [created, approved] = await ctx.db.query("outboxEvents").collect();
      await ctx.db.patch("outboxEvents", created._id, { status: "failed", lastError: "n8n answered with status 502" });
      await ctx.db.patch("outboxEvents", approved._id, { lastError: "n8n could not be reached in time" });
    });

    const issues = await admin.query(api.admin.listAutomationIssues, {});
    expect(issues).toHaveLength(4);
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: "notification", eventType: "loan.created", isRetrying: false }),
        expect.objectContaining({ kind: "notification", eventType: "loan.approved", isRetrying: true }),
        expect.objectContaining({ kind: "reminder", toolName: "Cordless drill", detail: "Not delivered" }),
        expect.objectContaining({ kind: "workflow", detail: "Convex timed out" }),
      ]),
    );
    expect(JSON.stringify(issues)).not.toMatch(/clerk_|@example/);
    await expect(lender.query(api.admin.listAutomationIssues, {})).rejects.toThrow("Admins only");
  });
});
