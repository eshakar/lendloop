import type { Metadata } from "next";
import { IncomingRequests } from "@/components/loans/incoming-requests";

export const metadata: Metadata = { title: "Incoming requests" };

export default function Page() {
  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">Incoming requests</h1>
      <IncomingRequests />
    </>
  );
}
