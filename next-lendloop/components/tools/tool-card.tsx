import type { FunctionReturnType } from "convex/server";
import type { ReactNode } from "react";
import { PersonName } from "@/components/app/person-name";
import type { api } from "@/convex/_generated/api";
import { capitalize } from "./tool-options";
import { ToolStatusBadge } from "./tool-status-badge";

export type Tool = FunctionReturnType<typeof api.tools.listMine>[number];

export function ToolCard({ tool, children }: { tool: Tool; children: ReactNode }) {
  return (
    <li className="flex flex-col rounded-lg border bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 font-sans text-lg leading-snug font-semibold break-words">
          {tool.name}
        </h2>
        <ToolStatusBadge isAvailable={tool.isAvailable} />
      </div>
      <p className="text-sm text-muted-foreground">
        {capitalize(tool.category)} · {capitalize(tool.condition)}
      </p>
      {tool.description && <p className="mt-3 break-words">{tool.description}</p>}
      <div className="mt-3 mb-4 text-sm">
        Lender: <PersonName person={tool.owner} />
      </div>
      <div className="mt-auto flex min-h-13 items-end justify-end border-t pt-4">{children}</div>
    </li>
  );
}
