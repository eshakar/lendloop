"use client";

import { useConvexAuth, useQuery } from "convex/react";
import {
  Archive,
  Inbox,
  type LucideIcon,
  MailPlus,
  ShieldCheck,
  Table2,
  Wrench,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/utils";

type NavLink = { href: string; label: string; shortLabel: string; icon: LucideIcon };

const LINKS: NavLink[] = [
  { href: "/browse", label: "Browse", shortLabel: "Browse", icon: Wrench },
  { href: "/listings", label: "My listings", shortLabel: "Listings", icon: Archive },
  { href: "/requests", label: "My requests", shortLabel: "Requests", icon: MailPlus },
  { href: "/incoming", label: "Incoming requests", shortLabel: "Incoming", icon: Inbox },
];

export const ADMIN_LINKS: NavLink[] = [
  { href: "/admin/listings", label: "Listings", shortLabel: "Listings", icon: ShieldCheck },
  { href: "/admin/loans", label: "All loans", shortLabel: "Loans", icon: Table2 },
  { href: "/admin/automation", label: "Automation", shortLabel: "Automation", icon: Zap },
];

/** Only decides which links to show. Convex refuses admin requests from anyone else. */
function useIsAdmin() {
  const { isAuthenticated } = useConvexAuth();
  const user = useQuery(api.users.current, isAuthenticated ? {} : "skip");
  return user?.role === "admin";
}

const isWithin = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/** Desktop navigation. */
export function SidebarNav() {
  const isAdmin = useIsAdmin();
  return (
    <nav aria-label="Main" className="p-3">
      <SidebarLinks links={LINKS} />
      {isAdmin && (
        <div className="mt-4 border-t pt-4">
          <p className="px-3 pb-2 text-sm text-muted-foreground">Admin</p>
          <SidebarLinks links={ADMIN_LINKS} />
        </div>
      )}
    </nav>
  );
}

function SidebarLinks({ links }: { links: NavLink[] }) {
  const pathname = usePathname();
  return (
    <ul className="space-y-1">
      {links.map(({ href, label, icon: Icon }) => {
        const isCurrent = isWithin(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={isCurrent ? "page" : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-3 py-2 font-semibold text-muted-foreground outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                isCurrent && "bg-primary text-primary-foreground hover:bg-primary",
              )}
            >
              <Icon aria-hidden="true" className="size-4.5" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Mobile navigation, fixed to the bottom of the screen. */
export function BottomNav() {
  const pathname = usePathname();
  const isAdmin = useIsAdmin();
  const links = isAdmin
    ? [...LINKS, { href: "/admin", label: "Admin", shortLabel: "Admin", icon: ShieldCheck }]
    : LINKS;

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="flex">
        {links.map(({ href, label, shortLabel, icon: Icon }) => {
          const isCurrent = isWithin(pathname, href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-label={label}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-xs text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                  isCurrent && "font-semibold text-primary",
                )}
              >
                <span className={cn("rounded-full px-4 py-1", isCurrent && "bg-secondary")}>
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                {shortLabel}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
