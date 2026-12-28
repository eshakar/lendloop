"use client";

import { ConvexError } from "convex/values";
import { Button } from "@/components/ui/button";

/** Shown when a query fails. The details stay in the browser console. */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  const reason = error instanceof ConvexError && typeof error.data === "string" ? error.data : null;
  return (
    <main id="main" role="alert" className="flex flex-col items-start gap-3 p-4 md:p-8">
      <h1 className="text-2xl font-semibold">This page could not load</h1>
      <p>{reason ?? "Nothing you saved is lost. Try again, or come back in a few minutes."}</p>
      <Button onClick={() => retry()}>Try again</Button>
    </main>
  );
}
