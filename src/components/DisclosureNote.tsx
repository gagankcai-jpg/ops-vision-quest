import { Info } from "lucide-react";
import { disclosures, type Disclosure, type DisclosureType } from "@/data/disclosures";
import { cn } from "@/lib/utils";

const LABEL: Record<DisclosureType, string> = {
  client: "Advisory client",
  investment: "Financial interest",
  former_client: "Former advisory client",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const month = (ym: string) => `${MONTHS[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`;

interface DisclosureNoteProps {
  /** "category/vendor-slug" */
  vendorKey: string;
  className?: string;
  /** Defaults to the published list; tests pass their own. */
  entries?: Disclosure[];
}

/** Says when we advise, or hold an interest in, the vendor being shown. Renders nothing otherwise. */
export function DisclosureNote({ vendorKey, className, entries = disclosures }: DisclosureNoteProps) {
  const matches = entries.filter((d) => d.key === vendorKey);
  if (matches.length === 0) return null;

  return (
    <div
      role="note"
      aria-label="Disclosure"
      className={cn("space-y-1.5 rounded-lg border border-info/30 bg-info/10 px-3 py-2.5 text-sm leading-relaxed text-foreground", className)}
    >
      {matches.map((d) => (
        <p key={`${d.type}-${d.from}`} className="flex gap-2">
          <Info className="mt-1 h-3.5 w-3.5 shrink-0 text-info" aria-hidden="true" />
          <span>
            <span className="font-semibold">
              Disclosure: {LABEL[d.type]}, {d.to ? `${month(d.from)} to ${month(d.to)}` : `since ${month(d.from)}`}.
            </span>{" "}
            {d.public_note}
          </span>
        </p>
      ))}
    </div>
  );
}
