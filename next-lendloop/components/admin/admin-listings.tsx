"use client";

import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ConfirmButton } from "@/components/app/confirm-button";
import { EmptyState, LoadingState } from "@/components/app/states";
import { Switch } from "@/components/ui/switch";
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

type AdminTool = FunctionReturnType<typeof api.admin.listTools>[number];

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
          <TableHead>Lender</TableHead>
          <TableHead>Trusted Lender</TableHead>
          <TableHead className="text-right">Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tools.map((tool) => (
          <TableRow key={tool._id}>
            <TableCell className="font-semibold">{tool.name}</TableCell>
            <TableCell>{tool.owner.displayName}</TableCell>
            <TableCell>
              <TrustSwitch tool={tool} />
            </TableCell>
            <TableCell className="text-right">
              <RemoveToolButton tool={tool} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** Trust belongs to the person, so it changes on all of their listings at once. */
function TrustSwitch({ tool }: { tool: AdminTool }) {
  const { displayName, isTrustedLender } = tool.owner;
  const setTrusted = useToastMutation(
    api.admin.setTrustedLender,
    isTrustedLender ? "Trusted badge removed" : `${displayName} is now a trusted lender`,
  );
  return (
    <Switch
      aria-label={`${displayName} is a trusted lender`}
      checked={isTrustedLender}
      disabled={setTrusted.isPending}
      onCheckedChange={(checked) =>
        setTrusted.run({ userId: tool.ownerId, isTrustedLender: checked })
      }
    />
  );
}

function RemoveToolButton({ tool }: { tool: AdminTool }) {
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
