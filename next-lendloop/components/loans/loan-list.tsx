import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import type { ReactNode } from "react";
import type { api } from "@/convex/_generated/api";
import { formatDate, formatDateRange } from "@/lib/format-date";

export type Loan = FunctionReturnType<typeof api.loans.listIncoming>[number];

export function LoanList({ children }: { children: ReactNode }) {
  return <ul className="divide-y rounded-lg border bg-card">{children}</ul>;
}

/** One loan. The title link covers the row, and the buttons sit above it. */
export function LoanRow({
  loan,
  href,
  title,
  children,
}: {
  loan: Loan;
  href: string;
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-4 first:rounded-t-lg last:rounded-b-lg hover:bg-accent/50 sm:px-6">
      <div className="min-w-0">
        <Link
          href={href}
          className="font-semibold break-words outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
        >
          {title}
        </Link>
        <p className="mt-0.5 font-mono text-sm text-muted-foreground">
          {formatDateRange(loan.startDate, loan.endDate)}
        </p>
        {loan.status === "approved" && (
          <p className="mt-0.5 text-sm">
            {loan.isOverdue ? "Was due" : "Due back"} {formatDate(loan.endDate)}
          </p>
        )}
      </div>
      <div className="relative flex flex-wrap items-center gap-2">{children}</div>
    </li>
  );
}
