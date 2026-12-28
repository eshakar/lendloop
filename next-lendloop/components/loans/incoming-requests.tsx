"use client";

import { useQuery } from "convex/react";
import { EmptyState, LoadingState } from "@/components/app/states";
import { api } from "@/convex/_generated/api";
import { LoanActions } from "./loan-actions";
import { LoanList, LoanRow } from "./loan-list";
import { LoanStatusBadge } from "./loan-status-badge";

export function IncomingRequests() {
  const loans = useQuery(api.loans.listIncoming, {});

  if (loans === undefined) return <LoadingState />;
  if (loans.length === 0) {
    return (
      <EmptyState
        title="No requests yet"
        description="When a neighbor asks to borrow one of your tools, you can answer here."
      />
    );
  }

  // Requests waiting for an answer come first, then tools that are out.
  const pending = loans.filter((loan) => loan.status === "pending");
  const approved = loans.filter((loan) => loan.status === "approved");
  const past = loans.filter((loan) => !pending.includes(loan) && !approved.includes(loan));

  return (
    <LoanList>
      {[...pending, ...approved, ...past].map((loan) => (
        <LoanRow
          key={loan._id}
          loan={loan}
          href={`/incoming/${loan._id}`}
          title={
            <>
              {loan.borrower.displayName}
              <span className="font-normal"> · {loan.toolName}</span>
            </>
          }
        >
          {loan.status !== "pending" && <LoanStatusBadge loan={loan} />}
          <LoanActions loan={loan} viewer="lender" />
        </LoanRow>
      ))}
    </LoanList>
  );
}
