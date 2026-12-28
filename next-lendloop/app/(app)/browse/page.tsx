import type { Metadata } from "next";
import { BrowseTools } from "@/components/tools/browse-tools";

export const metadata: Metadata = { title: "Browse tools" };

export default function Page() {
  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">Browse tools</h1>
      <BrowseTools />
    </>
  );
}
