"use client";

import { useQuery } from "convex/react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ADMIN_LINKS } from "@/components/app/app-nav";
import { LinkButton } from "@/components/app/link-button";
import { EmptyState, LoadingState } from "@/components/app/states";
import { api } from "@/convex/_generated/api";

/** Convex enforces the admin role too. The check here only avoids an error page. */
export function AdminGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const user = useQuery(api.users.current, {});

  if (user === undefined) return <LoadingState />;
  if (user?.role !== "admin") {
    return <EmptyState title="Admins only" description="Your account cannot open this page." />;
  }

  return (
    <>
      {/* The sidebar has these links on larger screens. */}
      <nav aria-label="Admin" className="mb-4 flex flex-wrap gap-2 md:hidden">
        {ADMIN_LINKS.map(({ href, label }) => (
          <LinkButton
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            variant={pathname === href ? "default" : "outline"}
          >
            {label}
          </LinkButton>
        ))}
      </nav>
      {children}
    </>
  );
}
