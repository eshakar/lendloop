import { UserButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import type { ReactNode } from "react";
import { AccountGate } from "@/components/app/account-gate";
import { AppNav } from "@/components/app/app-nav";

export default async function AppLayout({ children }: { children: ReactNode }) {
  // Signed-out visitors are sent to sign in. Convex still checks every request.
  await auth.protect();

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3"
      >
        Skip to content
      </a>
      <header className="border-b bg-card">
        <div className="mx-auto max-w-5xl px-4 pt-3">
          <div className="flex items-center justify-between pb-1">
            <Link href="/browse" className="font-heading text-2xl font-bold text-primary">
              LendLoop
            </Link>
            <UserButton />
          </div>
          <AppNav />
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <AccountGate>{children}</AccountGate>
      </main>
    </>
  );
}
