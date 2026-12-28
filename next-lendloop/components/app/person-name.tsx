import { Badge } from "@/components/ui/badge";

export function PersonName({
  person,
}: {
  person: { displayName: string; isTrustedLender: boolean };
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {person.displayName}
      {person.isTrustedLender && <Badge variant="secondary">Trusted lender</Badge>}
    </span>
  );
}
