import { allCategories, type MarketData } from "@/data/marketData";
import { cagrPct, formatBillions, parseBillions } from "@/lib/marketSizing";

/* Shared content for the PDF and PowerPoint exports. Everything is derived from the market
   data, so the reports always cover every market and can't quote figures the site doesn't. */

/** Print-friendly accent per market (hex, no #). */
const ACCENTS: Record<string, string> = {
  aiops: "0EA5E9",
  itom: "A78BFA",
  rpa: "22C55E",
  agentops: "F59E0B",
  secops: "FB7185",
};

export const reportMarkets: { data: MarketData; accent: string }[] = allCategories.map((data) => ({
  data,
  accent: ACCENTS[data.id] ?? "0EA5E9",
}));

export const COVER_MARKETS = ["AIOps", "ITOM", "Automation & Process Intelligence", "Agentic Operations", "SecOps"];

const total = (k: "tam2025" | "tam2030") => allCategories.reduce((s, c) => s + parseBillions(c[k]), 0);

/** Executive-summary rows (category, TAM 2025, TAM 2030, CAGR), ending with the combined total. */
export function marketSummaryRows(): string[][] {
  const t25 = total("tam2025");
  const t30 = total("tam2030");
  return [
    ...allCategories.map((c) => [c.title, c.tam2025, c.tam2030, c.cagr]),
    ["Combined Total", formatBillions(t25), formatBillions(t30), `${cagrPct(t25, t30).toFixed(1)}%`],
  ];
}

export function reportInsights(): string[] {
  const t25 = total("tam2025");
  const t30 = total("tam2030");
  const fastest = [...allCategories].sort((a, b) => parseFloat(b.cagr) - parseFloat(a.cagr))[0];
  const largest = [...allCategories].sort((a, b) => parseBillions(b.tam2030) - parseBillions(a.tam2030))[0];
  const vendors = allCategories.reduce((s, c) => s + c.vendors.length, 0);
  const startups = allCategories.reduce((s, c) => s + c.startups.length, 0);
  return [
    `Combined TAM grows from ${formatBillions(t25)} in 2025 to ${formatBillions(t30)} by 2030 (${cagrPct(t25, t30).toFixed(1)}% a year)`,
    `${fastest.title} is the fastest-growing market at ${fastest.cagr} CAGR`,
    `${largest.title} is the largest market by 2030 at ${largest.tam2030}`,
    `${vendors + startups} companies tracked: ${vendors} established vendors and ${startups} startups`,
  ];
}

/** The top `limit` companies of a list, in catalogue rank order. */
export function topCompanies(data: MarketData, list: "vendors" | "startups", limit = 10) {
  return data[list].slice(0, limit).map((v, i) => ({
    rank: String(i + 1),
    name: v.name,
    cap: v.marketCap ?? "—",
    revenue: v.revenue ?? "—",
    highlight: v.highlight ?? "—",
    description: v.description,
  }));
}
