import { UserButton } from "@clerk/nextjs";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { AccountGate } from "./account-gate";
import { AdminBadge } from "./admin-badge";
import { LinkButton } from "./link-button";
import { LogoMark } from "./logo";

/** The top bar and content area that every signed-in page shares. */
export function AppPage({
  title,
  backHref,
  children,
}: {
  title: string;
  backHref?: string;
  children: ReactNode;
}) {
  return (
    <>
      <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b bg-card px-4 md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          {backHref ? (
            <LinkButton
              href={backHref}
              aria-label="Back"
              variant="ghost"
              size="icon"
              className="-ml-2"
            >
              <ArrowLeft aria-hidden="true" />
            </LinkButton>
          ) : (
            <span className="md:hidden">
              <LogoMark />
            </span>
          )}
          <h1 className="truncate text-xl font-semibold md:text-2xl">{title}</h1>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <AdminBadge />
          <UserButton
            showName
            appearance={{ elements: { userButtonOuterIdentifier: "max-sm:hidden!" } }}
          />
        </div>
      </header>
      <main id="main" className="flex-1 px-4 pt-6 pb-28 md:p-8">
        <div className="mx-auto max-w-5xl">
          <AccountGate>{children}</AccountGate>
        </div>
      </main>
    </>
  );
}
