import { Badge } from "@/components/ui/badge";
import type { Loan } from "./loan-list";

export function LoanStatusBadge({ loan }: { loan: Pick<Loan, "status" | "isOverdue"> }) {
  if (loan.isOverdue) return <Badge variant="danger">Overdue</Badge>;

  switch (loan.status) {
    case "pending":
      return <Badge variant="warning">Pending</Badge>;
    case "approved":
      return <Badge variant="success">Approved</Badge>;
    case "declined":
      return <Badge variant="danger">Declined</Badge>;
    case "cancelled":
      return <Badge variant="neutral">Cancelled</Badge>;
    case "returned":
      return <Badge variant="neutral">Returned</Badge>;
  }
}
