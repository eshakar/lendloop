"use client";

import { useConvexAuth } from "convex/react";
import { Skeleton } from "@/components/ui/skeleton";

/** Phase 1 check that Convex accepts the Clerk session. Replaced by the tool list. */
export function ConnectionStatus() {
  const { isLoading, isAuthenticated } = useConvexAuth();

  if (isLoading) return <Skeleton className="h-6 w-64" />;

  return (
    <p>
      {isAuthenticated
        ? "Convex has verified your sign-in."
        : "Convex could not verify your sign-in. Check CLERK_JWT_ISSUER_DOMAIN."}
    </p>
  );
}
