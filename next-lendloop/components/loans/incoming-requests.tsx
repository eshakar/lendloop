"use client";

import { useQuery } from "convex/react";
import { EmptyState, LoadingState } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { useToastMutation } from "@/lib/use-toast-mutation";
import { type Loan, LoanCard, LoanSection } from "./loan-card";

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

  const pending = loans.filter((loan) => loan.status === "pending");
  const approved = loans.filter((loan) => loan.status === "approved");
  const past = loans.filter((loan) => !pending.includes(loan) && !approved.includes(loan));

  return (
    <div className="space-y-8">
      {pending.length > 0 && (
        <LoanSection title="Waiting for your answer">
          {pending.map((loan) => (
            <LoanCard key={loan._id} loan={loan} viewer="lender">
              <AnswerButtons loan={loan} />
            </LoanCard>
          ))}
        </LoanSection>
      )}
      {approved.length > 0 && (
        <LoanSection title="Approved">
          {approved.map((loan) => (
            <LoanCard key={loan._id} loan={loan} viewer="lender">
              <ReturnedButton loan={loan} />
            </LoanCard>
          ))}
        </LoanSection>
      )}
      {past.length > 0 && (
        <LoanSection title="Past">
          {past.map((loan) => (
            <LoanCard key={loan._id} loan={loan} viewer="lender" />
          ))}
        </LoanSection>
      )}
    </div>
  );
}

function AnswerButtons({ loan }: { loan: Loan }) {
  const approve = useToastMutation(api.loans.approve, "Request approved");
  const decline = useToastMutation(api.loans.decline, "Request declined");
  const isPending = approve.isPending || decline.isPending;
  const request = `${loan.borrower.displayName}'s request for ${loan.toolName}`;

  return (
    <>
      <Button
        aria-label={`Approve ${request}`}
        disabled={isPending}
        onClick={() => approve.run({ loanId: loan._id })}
      >
        {approve.isPending ? "Approving..." : "Approve"}
      </Button>
      <Button
        variant="outline"
        aria-label={`Decline ${request}`}
        disabled={isPending}
        onClick={() => decline.run({ loanId: loan._id })}
      >
        {decline.isPending ? "Declining..." : "Decline"}
      </Button>
    </>
  );
}

function ReturnedButton({ loan }: { loan: Loan }) {
  const markReturned = useToastMutation(api.loans.markReturned, "Marked as returned");
  return (
    <Button
      variant="outline"
      aria-label={`Mark ${loan.toolName} as returned`}
      disabled={markReturned.isPending}
      onClick={() => markReturned.run({ loanId: loan._id })}
    >
      {markReturned.isPending ? "Saving..." : "Mark as returned"}
    </Button>
  );
}
