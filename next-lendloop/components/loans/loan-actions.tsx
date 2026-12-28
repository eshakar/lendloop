"use client";

import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { useToastMutation } from "@/lib/use-toast-mutation";
import type { Loan } from "./loan-list";

/** The buttons this person can use on the loan now. Convex checks again on every click. */
export function LoanActions({ loan, viewer }: { loan: Loan; viewer: "lender" | "borrower" }) {
  if (viewer === "borrower") {
    return loan.status === "pending" ? <CancelButton loan={loan} /> : null;
  }
  if (loan.status === "pending") return <AnswerButtons loan={loan} />;
  if (loan.status === "approved") return <ReturnedButton loan={loan} />;
  return null;
}

function AnswerButtons({ loan }: { loan: Loan }) {
  const approve = useToastMutation(api.loans.approve, "Request approved");
  const decline = useToastMutation(api.loans.decline, "Request declined");
  const isPending = approve.isPending || decline.isPending;
  const request = `${loan.borrower.displayName}'s request for ${loan.toolName}`;

  return (
    <>
      <Button
        variant="outline"
        aria-label={`Decline ${request}`}
        disabled={isPending}
        onClick={() => decline.run({ loanId: loan._id })}
      >
        {decline.isPending ? "Declining..." : "Decline"}
      </Button>
      <Button
        aria-label={`Approve ${request}`}
        disabled={isPending}
        onClick={() => approve.run({ loanId: loan._id })}
      >
        {approve.isPending ? "Approving..." : "Approve"}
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

function CancelButton({ loan }: { loan: Loan }) {
  const cancel = useToastMutation(api.loans.cancel, "Request cancelled");
  return (
    <Button
      variant="outline"
      aria-label={`Cancel request for ${loan.toolName}`}
      disabled={cancel.isPending}
      onClick={() => cancel.run({ loanId: loan._id })}
    >
      {cancel.isPending ? "Cancelling..." : "Cancel"}
    </Button>
  );
}
