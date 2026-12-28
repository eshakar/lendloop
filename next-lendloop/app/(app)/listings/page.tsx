import type { Metadata } from "next";
import { MyListings } from "@/components/tools/my-listings";

export const metadata: Metadata = { title: "My listings" };

export default function Page() {
  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">My listings</h1>
      <MyListings />
    </>
  );
}
