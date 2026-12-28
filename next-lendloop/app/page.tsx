import { Show, SignInButton } from "@clerk/nextjs";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start justify-center gap-6 px-4 py-16">
      <h1 className="text-5xl font-bold text-primary">LendLoop</h1>
      <p className="text-xl">
        Borrow what you need. Lend what you don&apos;t.
      </p>
      <Show when="signed-out">
        <SignInButton mode="modal" forceRedirectUrl="/browse">
          <Button size="lg">Sign in to lend or borrow</Button>
        </SignInButton>
      </Show>
      <Show when="signed-in">
        <Link href="/browse" className={buttonVariants({ size: "lg" })}>
          Browse tools
        </Link>
      </Show>
    </main>
  );
}
