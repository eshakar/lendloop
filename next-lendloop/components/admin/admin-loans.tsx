"use client";

import { useQuery } from "convex/react";
import { EmptyState, LoadingState } from "@/components/app/states";
import { LoanStatusBadge } from "@/components/loans/loan-status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/convex/_generated/api";
import { formatDateRange } from "@/lib/format-date";

/** Read-only: admins cannot approve or return other people's loans. */
export function AdminLoans() {
  const loans = useQuery(api.admin.listLoans, {});

  if (loans === undefined) return <LoadingState />;
  if (loans.length === 0) {
    return <EmptyState title="No loans" description="Loans appear here once someone sends a request." />;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Tool</TableHead>
          <TableHead>Lender</TableHead>
          <TableHead>Borrower</TableHead>
          <TableHead>Dates</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loans.map((loan) => (
          <TableRow key={loan._id}>
            <TableCell className="font-semibold">{loan.toolName}</TableCell>
            <TableCell>{loan.lender.displayName}</TableCell>
            <TableCell>{loan.borrower.displayName}</TableCell>
            <TableCell className="font-mono text-sm">{formatDateRange(loan.startDate, loan.endDate)}</TableCell>
            <TableCell>
              <LoanStatusBadge loan={loan} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
