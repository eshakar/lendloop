"use client";

import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

/** Only decides what to show. Convex refuses admin requests from anyone else. */
export function useIsAdmin(): boolean {
  const { isAuthenticated } = useConvexAuth();
  const user = useQuery(api.users.current, isAuthenticated ? {} : "skip");
  return user?.role === "admin";
}
