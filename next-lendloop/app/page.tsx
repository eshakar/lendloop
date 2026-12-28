import { Show } from "@clerk/nextjs";
import { CalendarDays, PackagePlus, Undo2 } from "lucide-react";
import dynamic from "next/dynamic";
import { LinkButton } from "@/components/app/link-button";
import { Logo } from "@/components/app/logo";
import { AvailableTools } from "@/components/landing/available-tools";

// Loaded separately, so the animation library stays out of every other page.
const RevealText = dynamic(() =>
  import("@/components/landing/reveal-text").then((module) => module.RevealText),
);
const HoverCards = dynamic(() =>
  import("@/components/landing/hover-cards").then((module) => module.HoverCards),
);

const STEPS = [
  {
    title: "List",
    description: "Share tools sitting idle in your garage.",
    icon: <PackagePlus aria-hidden="true" className="size-5" />,
  },
  {
    title: "Request",
    description: "Pick your dates and send a quick request.",
    icon: <CalendarDays aria-hidden="true" className="size-5" />,
  },
  {
    title: "Return",
    description: "Bring it back clean and ready for the next neighbor.",
    icon: <Undo2 aria-hidden="true" className="size-5" />,
  },
];

export default function LandingPage() {
  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <Logo href="/" />
          <Show when="signed-out">
            <LinkButton href="/sign-in" variant="outline">
              Sign in
            </LinkButton>
          </Show>
          <Show when="signed-in">
            <LinkButton href="/browse" variant="outline">
              Browse
            </LinkButton>
          </Show>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-14 px-4 py-12 sm:py-16">
        <section>
          <h1 className="text-4xl leading-tight font-semibold sm:text-5xl sm:leading-tight">
            <RevealText text="Borrow what you need." />
            <RevealText text="Lend what you don't." delay={0.25} />
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            A tidy neighborhood tool shed, shared by neighbors.
          </p>
          <div className="mt-6">
            <Show when="signed-out">
              <LinkButton href="/sign-in" size="lg" className="h-12 px-6 text-base">
                Sign in to lend or borrow
              </LinkButton>
            </Show>
            <Show when="signed-in">
              <LinkButton href="/browse" size="lg" className="h-12 px-6 text-base">
                Browse tools
              </LinkButton>
            </Show>
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-semibold">How it works</h2>
          <HoverCards items={STEPS} />
        </section>

        <section>
          <h2 className="mb-5 text-2xl font-semibold">Available tools</h2>
          <AvailableTools />
        </section>
      </main>
    </>
  );
}
