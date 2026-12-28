import type { Metadata } from "next";
import { AppPage } from "@/components/app/app-page";
import { IncomingRequests } from "@/components/loans/incoming-requests";

export const metadata: Metadata = { title: "Incoming requests" };

export default function Page() {
  return (
    <AppPage title="Incoming requests">
      <IncomingRequests />
    </AppPage>
  );
}
