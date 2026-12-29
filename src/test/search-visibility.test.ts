import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "fs";
import { allCategories } from "@/data";
import { pricingData } from "@/data/pricingData";
import { shareImage } from "@/components/seo/PageMeta";
import type { VendorEntry } from "@/components/presentation/CategorySection";
import { relatedVendors } from "@/lib/relatedVendors";
import { vendorMeta } from "@/lib/vendorMeta.js";
import { toVendorSlug } from "@/lib/vendorSlug";
import routeMeta from "../../public/route-meta.json";

const routes = routeMeta as Record<string, { title: string; description: string }>;
const lists = (c: (typeof allCategories)[number]) => [c.vendors, c.startups] as VendorEntry[][];

describe("search titles and descriptions", () => {
  it("gives each vendor a short, unique title that matches the server metadata", () => {
    const titles = new Set<string>();
    let vendors = 0;
    for (const c of allCategories)
      for (const v of lists(c).flat()) {
        const key = `${c.id}/${toVendorSlug(v.name)}`;
        const pricing = pricingData[key];
        const meta = vendorMeta({ name: v.name, description: v.description, hasPricing: !!pricing, startingPrice: pricing?.startingPrice });
        const { title, description } = routes[`vendor/${key}`];
        expect({ title, description }, key).toEqual(meta);
        expect(title.length, title).toBeLessThanOrEqual(60);
        expect(description.length, description).toBeLessThanOrEqual(155);
        titles.add(title);
        vendors++;
      }
    expect(titles.size).toBe(vendors);
  });

  it("uses the same market titles and descriptions on the page and in the server metadata", () => {
    const page = readFileSync("src/pages/MarketPage.tsx", "utf8");
    for (const c of allCategories) {
      const { title, description } = routes[`market/${c.id}`];
      expect(page).toContain(`title: ${JSON.stringify(title)}, description: ${JSON.stringify(description)}`);
      expect(title.length).toBeLessThanOrEqual(60);
      expect(description.length).toBeLessThanOrEqual(155);
    }
    expect(readFileSync("src/pages/Index.tsx", "utf8")).toContain(routes.overview.description);
  });

  it("has a share image file for every market and a default", () => {
    for (const id of [undefined, ...allCategories.map((c) => c.id)])
      expect(existsSync(`public/og/${shareImage(id).split("/").pop()}`), id).toBe(true);
  });
});

describe("alternatives on vendor pages", () => {
  it("links to four others and leaves no vendor without a link", () => {
    for (const c of allCategories) {
      const linked = new Set<string>();
      for (const v of lists(c).flat()) {
        const peers = relatedVendors(lists(c), v.name);
        expect(new Set(peers.map((p) => p.name)).size, v.name).toBe(4);
        expect(peers.some((p) => p.name === v.name)).toBe(false);
        peers.forEach((p) => linked.add(p.name));
      }
      expect(lists(c).flat().filter((v) => !linked.has(v.name)).map((v) => v.name)).toEqual([]);
    }
  });

  it("stays in the vendor's segment when it is large enough", () => {
    const v = (name: string, segment: string) => ({ name, segment });
    const list = ["a", "b", "c", "d", "e", "f"].map((n) => v(n, "x"));
    list.splice(3, 0, v("z", "y"));
    expect(relatedVendors([list], "d").map((p) => p.name)).toEqual(["b", "c", "e", "f"]);
    expect(relatedVendors([list], "missing")).toEqual([]);
  });
});

it("never lazy-loads homepage sections, since one failed file would blank the page", () => {
  expect(readFileSync("src/pages/Index.tsx", "utf8")).not.toMatch(/\blazy\(/);
});
