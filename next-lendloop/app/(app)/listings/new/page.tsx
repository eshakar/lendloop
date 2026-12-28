import type { Metadata } from "next";
import { AppPage } from "@/components/app/app-page";
import { ToolForm } from "@/components/tools/tool-form";

export const metadata: Metadata = { title: "Add tool" };

export default function Page() {
  return (
    <AppPage title="Add tool" backHref="/listings">
      <ToolForm />
    </AppPage>
  );
}
