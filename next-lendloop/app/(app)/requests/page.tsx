import type { Metadata } from "next";
import { MyRequests } from "@/components/loans/my-requests";

export const metadata: Metadata = { title: "My requests" };

export default function Page() {
  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">My requests</h1>
      <MyRequests />
    </>
  );
}
