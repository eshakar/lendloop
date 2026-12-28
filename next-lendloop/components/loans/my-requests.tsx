"use client";

import { useQuery } from "convex/react";
import { LinkButton } from "@/components/app/link-button";
import { EmptyState, LoadingState } from "@/components/app/states";
import { api } from "@/convex/_generated/api";
import { LoanActions } from "./loan-actions";
import { LoanList, LoanRow } from "./loan-list";
import { LoanStatusBadge } from "./loan-status-badge";

export function MyRequests() {
  const loans = useQuery(api.loans.listMyRequests, {});

  if (loans === undefined) return <LoadingState />;
  if (loans.length === 0) {
    return (
      <EmptyState
        title="You have not asked to borrow anything"
        description="Find a tool, pick your dates, and the owner will answer your request."
        action={
          <LinkButton href="/browse" size="lg">
            Browse tools
          </LinkButton>
        }
      />
    );
  }

  return (
    <LoanList>
      {loans.map((loan) => (
        <LoanRow key={loan._id} loan={loan} href={`/requests/${loan._id}`} title={loan.toolName}>
          <LoanStatusBadge loan={loan} />
          <LoanActions loan={loan} viewer="borrower" />
        </LoanRow>
      ))}
    </LoanList>
  );
}
