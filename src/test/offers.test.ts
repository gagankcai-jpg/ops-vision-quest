import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { allCategories } from "@/data";
import { activeOffers, offerMailto, offers } from "@/data/offers";
import routeMeta from "../../public/route-meta.json";

describe("advisory offers", () => {
  it("shows only active offers, each with a price and a prefilled email", () => {
    expect(activeOffers.length).toBeGreaterThan(0);
    expect(activeOffers.every((o) => o.active && o.price && o.deliverables.length)).toBe(true);
    for (const o of activeOffers) expect(decodeURIComponent(offerMailto(o))).toContain(o.name);
    expect(new Set(offers.map((o) => o.id)).size).toBe(offers.length);
  });

  it("keeps commercial fields out of the market data", () => {
    const allowed = new Set(["name", "segment", "type", "marketCap", "revenue", "growth", "highlight", "description", "recentEvent", "metric"]);
    for (const c of allCategories)
      for (const v of [...c.vendors, ...c.startups])
        for (const k of Object.keys(v)) expect(allowed.has(k), `${c.id}/${v.name} has unexpected field "${k}"`).toBe(true);
  });

  it("uses the same title and description on the page and in the server metadata", () => {
    for (const [route, file] of [["advisory", "AdvisoryPage"], ["advisory/sample", "AdvisorySamplePage"], ["how-we-rank", "HowWeRankPage"]]) {
      const page = readFileSync(`src/pages/${file}.tsx`, "utf8");
      const { title, description } = (routeMeta as Record<string, { title: string; description: string }>)[route];
      expect(page).toContain(`title="${title.replace(" | AI Enterprise IT", "")}"`);
      expect(page).toContain(`description="${description}"`);
    }
  });
});
