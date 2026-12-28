import type { Metadata } from "next";
import { AdminGate } from "@/components/admin/admin-gate";
import { AdminListings } from "@/components/admin/admin-listings";
import { AppPage } from "@/components/app/app-page";

export const metadata: Metadata = { title: "Admin, Listings" };

export default function Page() {
  return (
    <AppPage title="Admin, Listings">
      <AdminGate>
        <AdminListings />
      </AdminGate>
    </AppPage>
  );
}
