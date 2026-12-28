import { Badge } from "@/components/ui/badge";

export function ToolStatusBadge({ isAvailable }: { isAvailable: boolean }) {
  return isAvailable ? (
    <Badge variant="success">Available</Badge>
  ) : (
    <Badge variant="neutral">On loan</Badge>
  );
}
