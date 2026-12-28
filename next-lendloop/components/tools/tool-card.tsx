import type { FunctionReturnType } from "convex/server";
import type { ReactNode } from "react";
import { PersonName } from "@/components/app/person-name";
import { Badge } from "@/components/ui/badge";
import type { api } from "@/convex/_generated/api";
import { capitalize } from "./tool-options";

export type Tool = FunctionReturnType<typeof api.tools.listMine>[number];

export function ToolCard({
  tool,
  showOwner = true,
  children,
}: {
  tool: Tool;
  showOwner?: boolean;
  children: ReactNode;
}) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-xl leading-tight font-semibold break-words">{tool.name}</h2>
        <Badge variant={tool.isAvailable ? "default" : "outline"}>
          {tool.isAvailable ? "Available" : "On loan"}
        </Badge>
      </div>
      <p className="text-sm text-muted-foreground">
        {capitalize(tool.category)}, {tool.condition}
      </p>
      {tool.description && <p className="break-words">{tool.description}</p>}
      {showOwner && (
        <p className="text-sm">
          Lent by <PersonName person={tool.owner} />
        </p>
      )}
      <div className="mt-auto flex flex-wrap gap-2 pt-1">{children}</div>
    </li>
  );
}
