import type { Metadata } from "next";
import { AppPage } from "@/components/app/app-page";
import { BrowseTools } from "@/components/tools/browse-tools";

export const metadata: Metadata = { title: "Browse" };

export default function Page() {
  return (
    <AppPage title="Browse">
      <BrowseTools />
    </AppPage>
  );
}
