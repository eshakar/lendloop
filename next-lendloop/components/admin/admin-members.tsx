"use client";

import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { LoadingState } from "@/components/app/states";
import { Button } from "@/components/ui/button";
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

type Member = FunctionReturnType<typeof api.admin.listUsers>[number];

export function AdminMembers() {
  const members = useQuery(api.admin.listUsers, {});

  // Never empty, because the admin looking at it is a member too.
  if (members === undefined) return <LoadingState />;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Member</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Trusted lender</TableHead>
          <TableHead>
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {members.map((member) => (
          <TableRow key={member._id}>
            <TableCell className="font-medium">{member.displayName}</TableCell>
            <TableCell>{member.role === "admin" ? "Admin" : "Member"}</TableCell>
            <TableCell>{member.isTrustedLender ? "Yes" : "No"}</TableCell>
            <TableCell className="text-right">
              <TrustButton member={member} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function TrustButton({ member }: { member: Member }) {
  const willTrust = !member.isTrustedLender;
  const label = willTrust ? "Mark as trusted" : "Remove trusted badge";
  const setTrusted = useToastMutation(
    api.admin.setTrustedLender,
    willTrust ? `${member.displayName} is now a trusted lender` : "Trusted badge removed",
  );
  return (
    <Button
      variant="outline"
      aria-label={`${label}: ${member.displayName}`}
      disabled={setTrusted.isPending}
      onClick={() => setTrusted.run({ userId: member._id, isTrustedLender: willTrust })}
    >
      {setTrusted.isPending ? "Saving..." : label}
    </Button>
  );
}
