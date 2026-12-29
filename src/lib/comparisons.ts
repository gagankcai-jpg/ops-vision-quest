import data from "@/data/comparisons.json";

export interface Comparison {
  slug: string;
  /** Market whose page lists this comparison. */
  market: string;
  a: { key: string; name: string };
  b: { key: string; name: string };
  /** Hand-written answer to "which should I choose?". No figures or dates: they go stale. */
  answer: string;
  chooseA: string[];
  chooseB: string[];
}

export const comparisons = data as Comparison[];

export const comparisonsIn = (market: string) => comparisons.filter((c) => c.market === market);

export const comparisonsFor = (vendorKey: string) =>
  comparisons.filter((c) => c.a.key === vendorKey || c.b.key === vendorKey);

/** Other comparisons to read next: those sharing a vendor first, then the same market. */
export function relatedComparisons(current: Comparison, count = 6): Comparison[] {
  const keys = [current.a.key, current.b.key];
  const shared = comparisons.filter((c) => c !== current && (keys.includes(c.a.key) || keys.includes(c.b.key)));
  const sameMarket = comparisonsIn(current.market).filter((c) => c !== current && !shared.includes(c));
  return [...shared, ...sameMarket].slice(0, count);
}
