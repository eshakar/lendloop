import { SignIn } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/app/logo";

export const metadata: Metadata = { title: "Sign in" };

/** Clerk draws the form. Its dashboard decides which sign-in methods appear. */
export default function Page() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-12">
      <Logo href="/" />
      <Suspense>
        <SignIn withSignUp fallbackRedirectUrl="/browse" signUpFallbackRedirectUrl="/browse" />
      </Suspense>
    </main>
  );
}
