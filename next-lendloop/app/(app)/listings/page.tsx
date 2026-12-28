import type { Metadata } from "next";
import { AppPage } from "@/components/app/app-page";
import { MyListings } from "@/components/tools/my-listings";

export const metadata: Metadata = { title: "My listings" };

export default function Page() {
  return (
    <AppPage title="My listings">
      <MyListings />
    </AppPage>
  );
}
