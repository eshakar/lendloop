"use client";

import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { formatDistanceToNow } from "date-fns";
import { PersonName } from "@/components/app/person-name";
import { LoadingState } from "@/components/app/states";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatDate, formatDateRange, formatDay } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import { LoanActions } from "./loan-actions";
import { LoanStatusBadge } from "./loan-status-badge";

type Activity = FunctionReturnType<typeof api.loans.get>["activity"][number];

const ACTIVITY_LABELS: Record<Exclude<Activity["type"], "reminder.sent">, string> = {
  "loan.created": "Requested",
  "loan.approved": "Approved",
  "loan.declined": "Declined",
  "loan.cancelled": "Cancelled",
  "loan.returned": "Returned",
};

/** Convex refuses this query unless the person is the loan's lender or borrower. */
export function LoanDetails({ loanId, viewer }: { loanId: string; viewer: "lender" | "borrower" }) {
  const loan = useQuery(api.loans.get, { loanId: loanId as Id<"loans"> });

  if (loan === undefined) return <LoadingState />;

  return (
    <article className="mx-auto max-w-2xl rounded-lg border bg-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 className="text-2xl font-semibold break-words">{loan.toolName}</h2>
          <p className="font-mono text-sm text-muted-foreground">
            {formatDateRange(loan.startDate, loan.endDate)}
          </p>
          <div className="text-sm">
            {viewer === "lender" ? "Borrower: " : "Lender: "}
            <PersonName person={viewer === "lender" ? loan.borrower : loan.lender} />
          </div>
          {loan.status === "approved" && (
            <p className="text-sm font-semibold">
              {loan.isOverdue ? "Was due" : "Due back"} {formatDate(loan.endDate)}
            </p>
          )}
        </div>
        <LoanStatusBadge loan={loan} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2 empty:hidden">
        <LoanActions loan={loan} viewer={viewer} />
      </div>

      <section className="mt-5 border-t pt-5">
        <h3 className="mb-4 font-sans text-sm font-semibold text-muted-foreground">Timeline</h3>
        <ol className="space-y-4">
          {loan.activity.map((activity) => (
            <TimelineItem key={`${activity.type}-${activity.at}`} activity={activity} />
          ))}
        </ol>
      </section>
    </article>
  );
}

function TimelineItem({ activity }: { activity: Activity }) {
  const isReminder = activity.type === "reminder.sent";
  return (
    <li className="flex gap-3">
      <span
        aria-hidden="true"
        className={cn(
          "mt-1.5 size-3 shrink-0 rounded-full",
          isReminder ? "border border-foreground bg-highlight" : "bg-primary",
        )}
      />
      <div>
        <p className="font-semibold">
          {activity.type === "reminder.sent"
            ? `Reminder sent ${formatDistanceToNow(activity.at, { addSuffix: true })}`
            : ACTIVITY_LABELS[activity.type]}
        </p>
        <p className="text-sm text-muted-foreground">{formatDay(activity.at)}</p>
      </div>
    </li>
  );
}
