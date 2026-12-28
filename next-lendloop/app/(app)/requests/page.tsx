import type { Metadata } from "next";
import { AppPage } from "@/components/app/app-page";
import { MyRequests } from "@/components/loans/my-requests";

export const metadata: Metadata = { title: "My requests" };

export default function Page() {
  return (
    <AppPage title="My requests">
      <MyRequests />
    </AppPage>
  );
}
