import { auth } from "@clerk/nextjs/server";
import type { ReactNode } from "react";
import { BottomNav, SidebarNav } from "@/components/app/app-nav";
import { Logo } from "@/components/app/logo";

export default async function AppLayout({ children }: { children: ReactNode }) {
  // Signed-out visitors are sent to sign in. Convex still checks every request.
  await auth.protect();

  return (
    <div className="flex flex-1">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3"
      >
        Skip to content
      </a>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 overflow-y-auto border-r bg-card md:block">
        <div className="flex h-16 items-center border-b px-6">
          <Logo href="/browse" />
        </div>
        <SidebarNav />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      <BottomNav />
    </div>
  );
}
