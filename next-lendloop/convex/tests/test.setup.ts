/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { api } from "../_generated/api";
import { addDays, today } from "../lib/dates";
import schema from "../schema";

// Two dots in this file's name keep Convex from deploying it.
export const modules = import.meta.glob(["../**/*.ts", "!../tests/**"]);

export const sampleTool = {
  name: "Cordless drill",
  category: "power tools" as const,
  condition: "good" as const,
  description: "18V, two batteries.",
};

/** A date relative to today, so tests never depend on the calendar. */
export const day = (offset: number) => addDays(today(), offset);

/** Starts an empty backend with a lender, a borrower, a stranger and an admin. */
export async function setup() {
  const t = convexTest(schema, modules);

  const signIn = async (name: string) => {
    const session = t.withIdentity({
      name,
      email: `${name.toLowerCase()}@example.com`,
      subject: `clerk_${name}`,
      issuer: "https://clerk.test",
      tokenIdentifier: `https://clerk.test|clerk_${name}`,
    });
    await session.mutation(api.users.ensureCurrentUser, {});
    return session;
  };

  const lender = await signIn("Lena");
  const borrower = await signIn("Ben");
  const stranger = await signIn("Sam");
  const admin = await signIn("Ada");
  await t.run(async (ctx) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkUserId", (q) => q.eq("clerkUserId", "clerk_Ada"))
      .unique();
    await ctx.db.patch("users", user!._id, { role: "admin" });
  });

  const toolId = await lender.mutation(api.tools.create, sampleTool);

  const requestLoan = (start: number, end: number) =>
    borrower.mutation(api.loans.request, {
      toolId,
      startDate: day(start),
      endDate: day(end),
    });

  /** Moves a loan into the past, which no public function allows. */
  const makeOverdue = (loanId: Awaited<ReturnType<typeof requestLoan>>) =>
    t.run((ctx) =>
      ctx.db.patch("loans", loanId, { startDate: day(-5), endDate: day(-1) }),
    );

  return { t, lender, borrower, stranger, admin, toolId, requestLoan, makeOverdue };
}
