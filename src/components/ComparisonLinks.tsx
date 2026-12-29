import { Link } from "react-router-dom";
import type { Comparison } from "@/lib/comparisons";
import { cn } from "@/lib/utils";

/** Links to "A vs B" pages. Renders nothing when there are none. */
export function ComparisonLinks({ items, className }: { items: Comparison[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <ul className={cn("flex flex-wrap gap-2", className)}>
      {items.map((c) => (
        <li key={c.slug}>
          <Link
            to={`/compare/${c.slug}`}
            className="inline-flex items-center rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {c.a.name} vs {c.b.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
