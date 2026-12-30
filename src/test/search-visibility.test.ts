import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "fs";
import { allCategories } from "@/data";
import { pricingData } from "@/data/pricingData";
import { shareImage } from "@/components/seo/PageMeta";
import { DATA_TERMS_URL } from "@/data/offers";
import type { VendorEntry } from "@/components/presentation/CategorySection";
import { compareMeta } from "@/lib/compareMeta.js";
import { comparisons, comparisonsIn, relatedComparisons } from "@/lib/comparisons";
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

describe("comparison pages", () => {
  const vendors = new Map<string, VendorEntry>(allCategories.flatMap((c) => lists(c).flat().map((v) => [`${c.id}/${toVendorSlug(v.name)}`, v] as const)));

  it("compares two real, different vendors with pricing, once per pair", () => {
    const pairs = new Set<string>();
    for (const c of comparisons) {
      for (const { key } of [c.a, c.b]) {
        expect(vendors.has(key), key).toBe(true);
        expect(pricingData[key], key).toBeDefined();
      }
      expect(c.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*-vs-[a-z0-9]+(-[a-z0-9]+)*$/);
      pairs.add([c.a.key, c.b.key].sort().join());
    }
    expect(pairs.size).toBe(comparisons.length);
    expect(new Set(comparisons.map((c) => c.slug)).size).toBe(comparisons.length);
  });

  it("keeps figures that go stale out of the written answers", () => {
    for (const c of comparisons)
      expect([c.answer, ...c.chooseA, ...c.chooseB].join(" ").replace(/S\/4HANA|Microsoft 365/g, ""), c.slug).not.toMatch(/[$€%]|\b\d/);
  });

  it("has short, unique titles that match the server metadata", () => {
    for (const c of comparisons) {
      const { title, description } = routes[`compare/${c.slug}`];
      expect({ title, description }).toEqual(compareMeta(c));
      expect(title.length, title).toBeLessThanOrEqual(60);
      expect(description.length).toBeLessThanOrEqual(155);
    }
    expect(new Set(comparisons.map((c) => compareMeta(c).title)).size).toBe(comparisons.length);
  });

  it("lists every pair under a market and suggests others to read", () => {
    expect(allCategories.flatMap((c) => comparisonsIn(c.id))).toHaveLength(comparisons.length);
    for (const c of comparisons) {
      const next = relatedComparisons(c);
      expect(next.length).toBeGreaterThanOrEqual(4);
      expect(next).not.toContain(c);
    }
  });
});

it("shows content without waiting for a scroll animation, which left cards blank on phones", () => {
  const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => f.endsWith(".tsx") && !f.startsWith("test"));
  expect(files.length).toBeGreaterThan(50);
  expect(files.filter((f) => readFileSync(`src/${f}`, "utf8").includes("whileInView"))).toEqual([]);
});

it("gives every dataset a licence that points to our own terms, never an open licence", () => {
  const page = readFileSync("src/pages/HowWeRankPage.tsx", "utf8");
  expect(page).toContain(`id="${DATA_TERMS_URL.split("#")[1]}"`);
  const meta = routeMeta as Record<string, { jsonld?: { license?: string } }>;
  for (const c of allCategories) expect(meta[`market/${c.id}`].jsonld?.license, c.id).toBe(DATA_TERMS_URL);
  for (const f of ["MarketPage", "Index"]) {
    const src = readFileSync(`src/pages/${f}.tsx`, "utf8");
    expect(src.match(/"@type": "Dataset"/g)).toHaveLength(5);
    expect(src.match(/"license": DATA_TERMS_URL/g)).toHaveLength(5);
    expect(src).not.toContain("creativecommons");
  }
});
