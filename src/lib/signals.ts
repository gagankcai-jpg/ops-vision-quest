import { toVendorSlug } from "@/lib/vendorSlug";
import { profiledVendorKeys } from "@/data/profileKeys";
import type { VendorEntry } from "@/components/presentation/CategorySection";

/* Shared signal-feed builder used by SignalsPage and SignalsTeaser. */

export type SignalType = "acquisition" | "funding" | "launch" | "ipo" | "partnership" | "update";

export type DatePrecision = "month" | "year" | "none";

export interface SignalEntry {
  vendorName: string;
  vendorSlug: string;
  categoryId: string;
  categoryTitle: string;
  categoryColor: string;
  type: string;
  event: string;
  parsedDate: number;
  datePrecision: DatePrecision;
  hasProfile: boolean;
  signalType: SignalType;
}

const MONTHS: Record<string, number> = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
  Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
};

const MONTH_YEAR_RE = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})\b/;
const BARE_YEAR_RE = /\b(20\d{2})\b/;

/* Year-only events ("2025: …") sort at Jan 15 of that year: they stay in the
   timeline (not "Undated") but land near the bottom of their year, so a vague
   year-only event never outranks concretely-dated recent months. */
export function parseEventDate(event: string): { ts: number; precision: DatePrecision } {
  const m = event.match(MONTH_YEAR_RE);
  if (m) return { ts: new Date(+m[2], MONTHS[m[1]], 1).getTime(), precision: "month" };
  const y = event.match(BARE_YEAR_RE);
  if (y) return { ts: new Date(+y[1], 0, 15).getTime(), precision: "year" };
  if (import.meta.env.DEV) console.warn(`[signals] Undated event string: "${event}"`);
  return { ts: 0, precision: "none" };
}

export function formatSignalGroup(s: Pick<SignalEntry, "parsedDate" | "datePrecision">): string {
  if (s.datePrecision === "none") return "Undated";
  const d = new Date(s.parsedDate);
  if (s.datePrecision === "year") return String(d.getFullYear());
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

/* Order matters: "acquires X after raising $50M" is M&A. A bare dollar amount is never enough
   to call something funding — earnings and deal prices contain "$126M" too. */
export function inferSignalType(event: string): SignalType {
  if (/\bipo\b|went public|\bnasdaq\b|\bnyse\b/i.test(event)) return "ipo";
  if (/\bacq\.|\bacquir(e|ed|es|ing)\b|\bacquisitions?\b|acqui-hire|\bmerge[rd]?\b|\b(to|will) buy\b|\bbuys\b|\bbought\b|\bbuyout\b/i.test(event)) return "acquisition";
  if (/\bseries (pre-)?[a-h]\b|\b(pre-)?seed\b|\brais(e|ed|es|ing)\b|\bfunding\b|\bround\b|\bled by\b|\b(strategic |growth )?investment\b/i.test(event)) return "funding";
  if (/\bpartner(s|ed|ship)?\b|\balliance\b|\bintegration\b/i.test(event)) return "partnership";
  if (/\blaunch(ed|es)?\b|\breleased?\b|\bintroduced\b|\bannounced\b|\bunveil(ed|s)?\b/i.test(event)) return "launch";
  return "update";
}

interface SignalSourceCategory {
  id: string;
  title: string;
  [key: string]: unknown;
}

export function buildSignals(categories: readonly SignalSourceCategory[]): SignalEntry[] {
  const seen = new Set<string>();
  return categories
    .flatMap((cat) => {
      const color = (cat as { color?: string }).color ?? "#0EA5E9";
      const entries: VendorEntry[] = [
        ...((cat.vendors as VendorEntry[] | undefined) ?? []),
        ...((cat.startups as VendorEntry[] | undefined) ?? []),
      ];
      return entries
        .filter((v) => !!v.recentEvent)
        .map((v): SignalEntry | null => {
          const slug = toVendorSlug(v.name);
          const key = `${cat.id}/${slug}`;
          if (seen.has(key)) return null;
          seen.add(key);
          const { ts, precision } = parseEventDate(v.recentEvent!);
          return {
            vendorName: v.name,
            vendorSlug: slug,
            categoryId: cat.id,
            categoryTitle: cat.title,
            categoryColor: color,
            type: v.type,
            event: v.recentEvent!,
            parsedDate: ts,
            datePrecision: precision,
            hasProfile: profiledVendorKeys.has(key),
            signalType: inferSignalType(v.recentEvent!),
          };
        })
        .filter((x): x is SignalEntry => x !== null);
    })
    .sort((a, b) => b.parsedDate - a.parsedDate || a.vendorName.localeCompare(b.vendorName));
}

/** Start of the 12-month window ending at the newest dated signal. Anchored to the data, not
    the clock, so prerendered HTML and the hydrated page always agree. */
export function recentCutoff(signals: Pick<SignalEntry, "parsedDate">[]): number {
  const newest = signals.reduce((m, s) => Math.max(m, s.parsedDate), 0);
  if (!newest) return 0;
  const d = new Date(newest);
  return new Date(d.getFullYear() - 1, d.getMonth(), 1).getTime();
}
