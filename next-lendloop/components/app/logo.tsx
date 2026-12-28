import { Wrench } from "lucide-react";
import Link from "next/link";

export function LogoMark() {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
      <Wrench aria-hidden="true" className="size-4.5" />
    </span>
  );
}

export function Logo({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 rounded-md font-heading text-2xl font-semibold text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <LogoMark />
      LendLoop
      <span aria-hidden="true" className="-ml-0.5 size-2 rounded-full bg-highlight" />
    </Link>
  );
}
