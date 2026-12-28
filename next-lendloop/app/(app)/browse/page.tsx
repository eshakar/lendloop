import type { Metadata } from "next";
import { ConnectionStatus } from "@/components/connection-status";

export const metadata: Metadata = { title: "Browse tools" };

export default function BrowsePage() {
  return (
    <>
      <h1 className="mb-4 text-3xl font-bold">Browse tools</h1>
      <ConnectionStatus />
    </>
  );
}
