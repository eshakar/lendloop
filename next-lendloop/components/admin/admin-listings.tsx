"use client";

import { useQuery } from "convex/react";
import { ConfirmButton } from "@/components/app/confirm-button";
import { EmptyState, LoadingState } from "@/components/app/states";
import { PersonName } from "@/components/app/person-name";
import { capitalize } from "@/components/tools/tool-options";
import type { Tool } from "@/components/tools/tool-card";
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

export function AdminListings() {
  const tools = useQuery(api.admin.listTools, {});

  if (tools === undefined) return <LoadingState />;
  if (tools.length === 0) {
    return <EmptyState title="No listings" description="Tools appear here once someone lists one." />;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Tool</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Owner</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tools.map((tool) => (
          <TableRow key={tool._id}>
            <TableCell className="font-medium">{tool.name}</TableCell>
            <TableCell>{capitalize(tool.category)}</TableCell>
            <TableCell>
              <PersonName person={tool.owner} />
            </TableCell>
            <TableCell>{tool.isAvailable ? "Available" : "On loan"}</TableCell>
            <TableCell className="text-right">
              <RemoveToolButton tool={tool} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function RemoveToolButton({ tool }: { tool: Tool }) {
  const remove = useToastMutation(api.admin.removeTool, `${tool.name} removed`);
  return (
    <ConfirmButton
      label="Remove"
      accessibleLabel={`Remove ${tool.name}`}
      title={`Remove ${tool.name}?`}
      description="Pending requests will be declined. A loan in progress stays active until the owner marks it as returned."
      isPending={remove.isPending}
      onConfirm={() => remove.run({ toolId: tool._id })}
    />
  );
}
