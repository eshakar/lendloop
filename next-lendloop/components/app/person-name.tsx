import { BadgeCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function PersonName({
  person,
}: {
  person: { displayName: string; isTrustedLender: boolean };
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {person.displayName}
      {person.isTrustedLender && (
        <Badge variant="highlight">
          <BadgeCheck aria-hidden="true" />
          Trusted Lender
        </Badge>
      )}
    </span>
  );
}
