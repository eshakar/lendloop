"use client";

import { useQuery } from "convex/react";
import { EmptyState, LoadingState } from "@/components/app/states";
import { api } from "@/convex/_generated/api";
import { ToolForm } from "./tool-form";

/** Looks only among the person's own listings, so nobody else's tool can open here. */
export function EditTool({ toolId }: { toolId: string }) {
  const tools = useQuery(api.tools.listMine, {});
  const tool = tools?.find(({ _id }) => _id === toolId);

  if (tools === undefined) return <LoadingState />;
  if (!tool) {
    return <EmptyState title="Listing not found" description="It may have been deleted." />;
  }
  return <ToolForm tool={tool} />;
}
