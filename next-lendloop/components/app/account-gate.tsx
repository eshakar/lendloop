"use client";

import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { type ReactNode, useEffect, useState } from "react";
import { api } from "@/convex/_generated/api";
import { LoadingState } from "./states";

/**
 * Waits until Convex has verified the session and the person has a user record,
 * so every screen inside can assume both.
 */
export function AccountGate({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const ensureCurrentUser = useMutation(api.users.ensureCurrentUser);
  const user = useQuery(api.users.current, isAuthenticated ? {} : "skip");
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    ensureCurrentUser().catch(() => setHasFailed(true));
  }, [isAuthenticated, ensureCurrentUser]);

  if (user) return children;
  if (hasFailed || (!isLoading && !isAuthenticated)) {
    return (
      <p role="alert">We could not load your account. Refresh the page, or sign out and back in.</p>
    );
  }
  return <LoadingState />;
}
