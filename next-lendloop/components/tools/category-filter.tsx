import { cn } from "@/lib/utils";
import { capitalize, CATEGORIES, type Category } from "./tool-options";

const OPTIONS = [
  { value: undefined, label: "All" },
  ...CATEGORIES.map((category) => ({ value: category, label: capitalize(category) })),
];

export function CategoryFilter({
  selected,
  onSelect,
}: {
  selected: Category | undefined;
  onSelect: (category: Category | undefined) => void;
}) {
  return (
    <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
      {OPTIONS.map(({ value, label }) => (
        <button
          key={label}
          type="button"
          aria-pressed={selected === value}
          onClick={() => onSelect(value)}
          className={cn(
            "h-9 rounded-full border bg-card px-4 text-sm font-semibold outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            selected === value &&
              "border-primary bg-primary text-primary-foreground hover:bg-primary",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
