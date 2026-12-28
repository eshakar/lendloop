import type { Metadata } from "next";
import { AdminTabs } from "@/components/admin/admin-tabs";

export const metadata: Metadata = { title: "Admin" };

export default function Page() {
  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">Admin</h1>
      <AdminTabs />
    </>
  );
}
