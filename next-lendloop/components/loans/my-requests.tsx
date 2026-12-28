"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { EmptyState, LoadingState } from "@/components/app/states";
import { Button, buttonVariants } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { useToastMutation } from "@/lib/use-toast-mutation";
import { type Loan, LoanCard, LoanSection } from "./loan-card";

export function MyRequests() {
  const loans = useQuery(api.loans.listMyRequests, {});

  if (loans === undefined) return <LoadingState />;
  if (loans.length === 0) {
    return (
      <EmptyState
        title="You have not asked to borrow anything"
        description="Find a tool, pick your dates, and the owner will answer your request."
        action={
          <Link href="/browse" className={buttonVariants({ size: "lg" })}>
            Browse tools
          </Link>
        }
      />
    );
  }

  const current = loans.filter((loan) => loan.status === "pending" || loan.status === "approved");
  const past = loans.filter((loan) => !current.includes(loan));

  return (
    <div className="space-y-8">
      {current.length > 0 && (
        <LoanSection title="Current">
          {current.map((loan) => (
            <LoanCard key={loan._id} loan={loan} viewer="borrower">
              {loan.status === "pending" && <CancelButton loan={loan} />}
            </LoanCard>
          ))}
        </LoanSection>
      )}
      {past.length > 0 && (
        <LoanSection title="Past">
          {past.map((loan) => (
            <LoanCard key={loan._id} loan={loan} viewer="borrower" />
          ))}
        </LoanSection>
      )}
    </div>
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
      {cancel.isPending ? "Cancelling..." : "Cancel request"}
    </Button>
  );
}
