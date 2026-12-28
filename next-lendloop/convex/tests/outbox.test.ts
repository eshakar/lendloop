import { describe, expect, it, vi } from "vitest";
import { sign } from "../lib/signing";
import { MAX_ATTEMPTS } from "../outbox";
import { day, setup } from "./test.setup";

type Setup = Awaited<ReturnType<typeof setup>>;

/** Replaces n8n with fixed answers, one per attempt. The last one repeats. */
function fakeN8n(...statuses: number[]) {
  const send = vi.fn<(url: URL, init: RequestInit) => Promise<Response>>(async () => {
    const status = statuses.length > 1 ? statuses.shift()! : statuses[0];
    return new Response(null, { status });
  });
  vi.stubGlobal("fetch", send);
  return send;
}

/** Moves time in small steps, so each attempt finishes before the next is due. */
const runAllAttempts = (t: Setup["t"]) =>
  t.finishAllScheduledFunctions(() => vi.advanceTimersByTime(20_000));

const readEvent = (t: Setup["t"]) => t.run((ctx) => ctx.db.query("outboxEvents").unique());

describe("sending loan events to n8n", () => {
  it("sends one signed request with only the agreed fields", async () => {
    const { t, requestLoan } = await setup();
    const send = fakeN8n(200);
    const loanId = await requestLoan(1, 2);
    await runAllAttempts(t);

    expect(send).toHaveBeenCalledTimes(1);
    const [url, init] = send.mock.calls[0];
    const body = init.body as string;
    expect(JSON.parse(body)).toEqual({
      eventId: `${loanId}:loan.created`,
      type: "loan.created",
      loanId,
      recipientId: "clerk_Lena",
      toolName: "Cordless drill",
      startDate: day(1),
      endDate: day(2),
    });

    const headers = new Headers(init.headers);
    const expected = await sign("example-secret-for-tests-only-0123456789", {
      timestamp: headers.get("X-LendLoop-Timestamp")!,
      method: "POST",
      path: url.pathname,
      body,
    });
    expect(headers.get("X-LendLoop-Signature")).toBe(expected);
    expect(await readEvent(t)).toMatchObject({ status: "delivered", attempts: 1 });
  });

  it("retries after a failure and then stops", async () => {
    const { t, requestLoan } = await setup();
    const send = fakeN8n(502, 200);
    await requestLoan(1, 2);
    await runAllAttempts(t);

    expect(send).toHaveBeenCalledTimes(2);
    const event = await readEvent(t);
    expect(event).toMatchObject({ status: "delivered", attempts: 2 });
    expect(event?.lastError).toBeUndefined();
  });

  it("gives up after the last attempt and keeps the reason", async () => {
    const { t, requestLoan } = await setup();
    const send = fakeN8n(502);
    await requestLoan(1, 2);
    await runAllAttempts(t);

    expect(send).toHaveBeenCalledTimes(MAX_ATTEMPTS);
    expect(await readEvent(t)).toMatchObject({
      status: "failed",
      attempts: MAX_ATTEMPTS,
      lastError: "n8n answered with status 502",
    });
  });

  it("treats an unreachable n8n as a failure to retry", async () => {
    const { t, requestLoan } = await setup();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("connect ECONNREFUSED")));
    await requestLoan(1, 2);
    await runAllAttempts(t);

    expect(await readEvent(t)).toMatchObject({
      status: "failed",
      lastError: "n8n could not be reached in time",
    });
  });
});
