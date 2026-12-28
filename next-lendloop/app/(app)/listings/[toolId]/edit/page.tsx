import type { Metadata } from "next";
import { AppPage } from "@/components/app/app-page";
import { EditTool } from "@/components/tools/edit-tool";

export const metadata: Metadata = { title: "Edit tool" };

export default async function Page({ params }: PageProps<"/listings/[toolId]/edit">) {
  const { toolId } = await params;
  return (
    <AppPage title="Edit tool" backHref="/listings">
      <EditTool toolId={toolId} />
    </AppPage>
  );
}
