import { UserButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import type { ReactNode } from "react";

export default async function AppLayout({ children }: { children: ReactNode }) {
  // Signed-out visitors are sent to sign in. Convex still checks every request.
  await auth.protect();

  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link href="/browse" className="font-heading text-2xl font-bold text-primary">
            LendLoop
          </Link>
          <UserButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </>
  );
}
