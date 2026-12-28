"use client";

import { Button } from "@/components/ui/button";

/** Shown when a query fails. The details stay in the browser console. */
export default function AppError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3">
      <h1 className="text-3xl font-bold">This page could not load</h1>
      <p>Nothing you saved is lost. Try again, or come back in a few minutes.</p>
      <Button onClick={() => retry()}>Try again</Button>
    </div>
  );
}
