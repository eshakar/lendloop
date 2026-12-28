"use client";

import { useQuery } from "convex/react";
import { ConfirmButton } from "@/components/app/confirm-button";
import { EmptyState, LoadingState } from "@/components/app/states";
import { api } from "@/convex/_generated/api";
import { useToastMutation } from "@/lib/use-toast-mutation";
import { type Tool, ToolCard } from "./tool-card";
import { ToolFormDialog } from "./tool-form-dialog";

export function MyListings() {
  const tools = useQuery(api.tools.listMine, {});

  if (tools === undefined) return <LoadingState />;
  if (tools.length === 0) {
    return (
      <EmptyState
        title="You have not listed anything"
        description="List a tool you rarely use, and approve each request yourself."
        action={<ToolFormDialog />}
      />
    );
  }

  return (
    <div className="space-y-6">
      <ToolFormDialog />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <ToolCard key={tool._id} tool={tool} showOwner={false}>
            <ToolFormDialog tool={tool} />
            <DeleteToolButton tool={tool} />
          </ToolCard>
        ))}
      </ul>
    </div>
  );
}

function DeleteToolButton({ tool }: { tool: Tool }) {
  const remove = useToastMutation(api.tools.remove, `${tool.name} deleted`);
  return (
    <ConfirmButton
      label="Delete"
      accessibleLabel={`Delete ${tool.name}`}
      title={`Delete ${tool.name}?`}
      description="Neighbors will no longer see it, and any pending requests for it will be declined."
      isPending={remove.isPending}
      onConfirm={() => remove.run({ toolId: tool._id })}
    />
  );
}
