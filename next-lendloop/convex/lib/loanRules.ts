import { ConvexError } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { LoanStatus } from "./validators";

const ALLOWED_CHANGES: Record<LoanStatus, LoanStatus[]> = {
  pending: ["approved", "declined", "cancelled"],
  approved: ["returned"],
  declined: [],
  cancelled: [],
  returned: [],
};

export function assertCanChangeStatus(from: LoanStatus, to: LoanStatus): void {
  if (!ALLOWED_CHANGES[from].includes(to)) {
    throw new ConvexError(`A loan that is ${from} cannot be ${to}.`);
  }
}

type LoanDates = Pick<Doc<"loans">, "startDate" | "endDate">;

/** A loan is overdue from the day after its end date until it is returned. */
export function isOverdue(loan: LoanDates & Pick<Doc<"loans">, "status">, today: string): boolean {
  return loan.status === "approved" && loan.endDate < today;
}

/** Both the start and end dates are part of the loan. */
export function datesOverlap(a: LoanDates, b: LoanDates): boolean {
  return a.startDate <= b.endDate && b.startDate <= a.endDate;
}

/**
 * True if someone has the tool today. Overdue loans count, because they have
 * started and not been returned.
 */
export function isOnLoanToday(approvedLoans: LoanDates[], today: string): boolean {
  return approvedLoans.some((loan) => loan.startDate <= today);
}
