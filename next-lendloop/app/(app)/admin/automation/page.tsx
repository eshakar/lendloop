import type { Metadata } from "next";
import { AdminGate } from "@/components/admin/admin-gate";
import { AutomationIssues } from "@/components/admin/automation-issues";
import { AppPage } from "@/components/app/app-page";

export const metadata: Metadata = { title: "Admin, Automation" };

export default function Page() {
  return (
    <AppPage title="Admin, Automation">
      <AdminGate>
        <AutomationIssues />
      </AdminGate>
    </AppPage>
  );
}
