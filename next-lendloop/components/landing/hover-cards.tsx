import type { ReactNode } from "react";

type Step = { title: string; description: string; icon: ReactNode };

/** The steps in order. On hover, the card's border and icon fill with green. */
export function HoverCards({ items }: { items: Step[] }) {
  return (
    <ol className="grid gap-4 sm:grid-cols-3">
      {items.map(({ title, description, icon }) => (
        <li
          key={title}
          className="group rounded-lg border bg-card p-5 transition-colors hover:border-primary motion-reduce:transition-none"
        >
          <div className="mb-3 inline-flex rounded-md bg-accent p-2 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground motion-reduce:transition-none">
            {icon}
          </div>
          <h3 className="font-sans text-lg font-semibold">{title}</h3>
          <p className="mt-1 text-muted-foreground">{description}</p>
        </li>
      ))}
    </ol>
  );
}
