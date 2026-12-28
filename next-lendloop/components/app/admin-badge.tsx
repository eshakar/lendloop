"use client";

import { Badge } from "@/components/ui/badge";
import { useIsAdmin } from "@/lib/use-is-admin";

/** Sits next to the account name. Hidden on phones, like the name, to leave room for the title. */
export function AdminBadge() {
  if (!useIsAdmin()) return null;
  return (
    <Badge variant="secondary" className="max-sm:hidden">
      Admin
    </Badge>
  );
}
