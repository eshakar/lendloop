import type { Metadata } from "next";
import { AdminGate } from "@/components/admin/admin-gate";
import { AdminLoans } from "@/components/admin/admin-loans";
import { AppPage } from "@/components/app/app-page";

export const metadata: Metadata = { title: "Admin, All loans" };

export default function Page() {
  return (
    <AppPage title="Admin, All loans">
      <AdminGate>
        <AdminLoans />
      </AdminGate>
    </AppPage>
  );
}
