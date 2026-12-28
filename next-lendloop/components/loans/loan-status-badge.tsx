import { Badge } from "@/components/ui/badge";
import type { Loan } from "./loan-card";

export function LoanStatusBadge({ loan }: { loan: Pick<Loan, "status" | "isOverdue"> }) {
  if (loan.isOverdue) return <Badge variant="destructive">Overdue</Badge>;

  switch (loan.status) {
    case "pending":
      return <Badge className="bg-highlight text-highlight-foreground">Pending</Badge>;
    case "approved":
      return <Badge>Approved</Badge>;
    case "returned":
      return <Badge variant="secondary">Returned</Badge>;
    case "declined":
      return <Badge variant="outline">Declined</Badge>;
    case "cancelled":
      return <Badge variant="outline">Cancelled</Badge>;
  }
}
