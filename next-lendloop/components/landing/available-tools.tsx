"use client";

import { useQuery } from "convex/react";
import { EmptyState, LoadingState } from "@/components/app/states";
import { capitalize } from "@/components/tools/tool-options";
import { api } from "@/convex/_generated/api";

/** Live and public. Convex sends only names and categories here. */
export function AvailableTools() {
  const tools = useQuery(api.tools.listPublic, {});

  if (tools === undefined) return <LoadingState />;
  if (tools.length === 0) {
    return <EmptyState title="Nothing to borrow right now" description="Sign in to list the first tool." />;
  }

  return (
    <ul className="divide-y rounded-lg border bg-card">
      {tools.map((tool, index) => (
        // The public query sends no IDs, so the position is the only key there is.
        <li key={index} className="flex items-center justify-between gap-4 px-5 py-3.5">
          <span className="min-w-0 font-semibold break-words">{tool.name}</span>
          <span className="shrink-0 text-sm text-muted-foreground">{capitalize(tool.category)}</span>
        </li>
      ))}
    </ul>
  );
}
