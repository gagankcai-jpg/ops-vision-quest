import { allCategories } from "@/data/marketData";

/* Shared TAM arithmetic. Every combined market figure on the site is derived from the
   per-category `tam2025` / `tam2030` / `cagr` strings in src/data, so a re-sized category
   can't leave a stale total behind. */

/** "$49.7B" → 49.7 (billions) */
export function parseBillions(v: string | number | undefined): number {
  if (v == null) return 0;
  if (typeof v === "number") return v;
  return parseFloat(v.replace(/[$B,]/g, "")) || 0;
}

/* Figures are shown in the currency the company published. These rough rates (Dec 2026) only place
   pounds and euros on the map and in sort order; they are never displayed. */
const USD_PER: Record<string, number> = { $: 1, "€": 1.07, "£": 1.28 };

/** First money amount in a string, in US$ billions: "€65.6M Rev (2025)" → 0.07 */
export function parseMoney(s: string): number {
  const m = s.match(/([$€£])(\d+(?:\.\d+)?)\s*([TBM])/i);
  if (!m) return 0;
  const scale = { T: 1000, B: 1, M: 0.001 }[m[3].toUpperCase() as "T" | "B" | "M"];
  return parseFloat(m[2]) * scale * USD_PER[m[1]];
}

export function formatBillions(n: number): string {
  if (n >= 1000) return `$${(n / 1000).toFixed(1)}T`;
  return `$${n % 1 === 0 ? n.toFixed(0) : n.toFixed(1)}B`;
}

/** Compound annual growth between two sizes, as a percentage. */
export function cagrPct(start: number, end: number, years = 5): number {
  if (start <= 0 || end <= 0) return 0;
  return (Math.pow(end / start, 1 / years) - 1) * 100;
}

/** Highest private valuations in the catalogue, one row per company. */
export function topPrivateValuations(limit: number): { name: string; valuation: string }[] {
  const best = new Map<string, { name: string; valuation: string; n: number }>();
  for (const cat of allCategories) {
    for (const v of [...(cat.vendors ?? []), ...(cat.startups ?? [])] as { name: string; marketCap?: string }[]) {
      const m = v.marketCap?.match(/^Private \$(\d+(?:\.\d+)?)B$/);
      if (!m) continue;
      const name = v.name.replace(/\s*\([^)]*\)$/, "");
      const n = parseFloat(m[1]);
      if (!best.has(name) || best.get(name)!.n < n) best.set(name, { name, valuation: `$${m[1]}B`, n });
    }
  }
  return [...best.values()].sort((a, b) => b.n - a.n).slice(0, limit);
}
