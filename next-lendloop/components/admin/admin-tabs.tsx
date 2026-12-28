"use client";

import { useQuery } from "convex/react";
import { EmptyState, LoadingState } from "@/components/app/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/convex/_generated/api";
import { AdminListings } from "./admin-listings";
import { AdminLoans } from "./admin-loans";
import { AdminMembers } from "./admin-members";

export function AdminTabs() {
  const user = useQuery(api.users.current, {});

  if (user === undefined) return <LoadingState />;
  // Convex enforces this too. The check here only avoids an error page.
  if (user?.role !== "admin") {
    return <EmptyState title="Admins only" description="Your account cannot open this page." />;
  }

  return (
    <Tabs defaultValue="listings" className="gap-4">
      <TabsList>
        <TabsTrigger value="listings">Listings</TabsTrigger>
        <TabsTrigger value="loans">Loans</TabsTrigger>
        <TabsTrigger value="members">Trusted lenders</TabsTrigger>
      </TabsList>
      <TabsContent value="listings">
        <AdminListings />
      </TabsContent>
      <TabsContent value="loans">
        <AdminLoans />
      </TabsContent>
      <TabsContent value="members">
        <AdminMembers />
      </TabsContent>
    </Tabs>
  );
}
