"use client";

import { useQuery } from "convex/react";
import { Plus } from "lucide-react";
import { ConfirmButton } from "@/components/app/confirm-button";
import { LinkButton } from "@/components/app/link-button";
import { EmptyState, LoadingState } from "@/components/app/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/convex/_generated/api";
import { useToastMutation } from "@/lib/use-toast-mutation";
import type { Tool } from "./tool-card";
import { capitalize } from "./tool-options";
import { ToolStatusBadge } from "./tool-status-badge";

export function MyListings() {
  const tools = useQuery(api.tools.listMine, {});

  if (tools === undefined) return <LoadingState />;
  if (tools.length === 0) {
    return (
      <EmptyState
        title="You have not listed anything"
        description="List a tool you rarely use, and approve each request yourself."
        action={<AddToolLink />}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <AddToolLink />
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tool</TableHead>
            <TableHead className="max-sm:hidden">Category</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tools.map((tool) => (
            <TableRow key={tool._id}>
              <TableCell className="font-semibold break-words whitespace-normal">
                {tool.name}
              </TableCell>
              <TableCell className="max-sm:hidden">{capitalize(tool.category)}</TableCell>
              <TableCell>
                <ToolStatusBadge isAvailable={tool.isAvailable} />
              </TableCell>
              <TableCell>
                <div className="flex justify-end gap-2 max-sm:flex-col">
                  <LinkButton
                    href={`/listings/${tool._id}/edit`}
                    aria-label={`Edit ${tool.name}`}
                    variant="outline"
                  >
                    Edit
                  </LinkButton>
                  <DeleteToolButton tool={tool} />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function AddToolLink() {
  return (
    <LinkButton href="/listings/new" size="lg">
      <Plus aria-hidden="true" />
      Add tool
    </LinkButton>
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
