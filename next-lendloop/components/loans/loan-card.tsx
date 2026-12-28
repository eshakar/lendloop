import type { FunctionReturnType } from "convex/server";
import type { ReactNode } from "react";
import { PersonName } from "@/components/app/person-name";
import type { api } from "@/convex/_generated/api";
import { formatDate, formatDateRange } from "@/lib/format-date";
import { LoanStatusBadge } from "./loan-status-badge";

export type Loan = FunctionReturnType<typeof api.loans.get>;

export function LoanCard({
  loan,
  viewer,
  children,
}: {
  loan: Loan;
  viewer: "lender" | "borrower";
  children?: ReactNode;
}) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-lg font-semibold break-words">{loan.toolName}</h3>
          <LoanStatusBadge loan={loan} />
        </div>
        <p>
          {viewer === "lender" ? "Requested by " : "Lent by "}
          <PersonName person={viewer === "lender" ? loan.borrower : loan.lender} />
        </p>
        <p className="text-muted-foreground">{formatDateRange(loan.startDate, loan.endDate)}</p>
        {loan.status === "approved" && (
          <p className={loan.isOverdue ? "font-semibold text-destructive" : "font-semibold"}>
            {loan.isOverdue ? "Was due" : "Due back"} {formatDate(loan.endDate)}
          </p>
        )}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </li>
  );
}

export function LoanSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      <ul className="space-y-3">{children}</ul>
    </section>
  );
}
