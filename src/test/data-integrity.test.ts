import { describe, it, expect } from "vitest";
import { allCategories } from "@/data";
import { vendorProfiles } from "@/data/vendorProfiles";
import baseline from "../../scripts/data-baseline.json";
import { parseMoney } from "@/lib/marketSizing";

// TS-level mirror of scripts/check-data-invariants.js (which parses the .ts source with
// regex at build time). This runs against the *imported* data objects, so it also catches
// runtime/shape drift the regex can't see. Driven by the same pinned baseline.

const EST_TYPES = new Set(baseline.types.established);
const STARTUP_TYPES = new Set(baseline.types.startups);
const ALL_TYPES = new Set([...EST_TYPES, ...STARTUP_TYPES]);

describe("market data coverage", () => {
  it("exposes exactly the five expected markets", () => {
    const ids = allCategories.map((c) => c.id).sort();
    expect(ids).toEqual(["agentops", "aiops", "itom", "rpa", "secops"]);
  });

  for (const [slug, rule] of Object.entries(baseline.markets)) {
    describe(slug, () => {
      const cat = allCategories.find((c) => c.id === slug)!;

      it("exists with vendors + startups arrays", () => {
        expect(cat, `category ${slug} missing`).toBeTruthy();
        expect(Array.isArray(cat.vendors)).toBe(true);
        expect(Array.isArray(cat.startups)).toBe(true);
      });

      it(`carries >= ${rule.establishedMin} established vendors`, () => {
        expect(cat.vendors.length).toBeGreaterThanOrEqual(rule.establishedMin);
      });

      it(`carries >= ${baseline.startupsMin} startups`, () => {
        expect(cat.startups.length).toBeGreaterThanOrEqual(baseline.startupsMin);
      });

      it("uses only valid established / startup types", () => {
        for (const v of cat.vendors) expect(EST_TYPES.has(v.type), `${slug} vendor "${v.name}" has non-established type "${v.type}"`).toBe(true);
        for (const s of cat.startups) expect(STARTUP_TYPES.has(s.type), `${slug} startup "${s.name}" has non-startup type "${s.type}"`).toBe(true);
      });

      it("meets per-tier minimums among established vendors", () => {
        const n = (t: string) => cat.vendors.filter((v) => v.type === t).length;
        expect(n("leader")).toBeGreaterThanOrEqual(rule.leaderMin);
        expect(n("challenger")).toBeGreaterThanOrEqual(rule.challengerMin);
        expect(n("niche")).toBeGreaterThanOrEqual(rule.nicheMin);
      });

      it("retains all anchor vendors as leader|challenger", () => {
        const top = cat.vendors
          .filter((v) => v.type === "leader" || v.type === "challenger")
          .map((v) => v.name.toLowerCase());
        for (const anchor of rule.anchors) {
          expect(top.some((name) => name.includes(anchor)), `${slug} lost anchor "${anchor}"`).toBe(true);
        }
      });

      it("has non-empty name + description on every entry", () => {
        for (const e of [...cat.vendors, ...cat.startups]) {
          expect(e.name?.trim().length, `empty name in ${slug}`).toBeGreaterThan(0);
          expect(e.description?.trim().length, `empty description for "${e.name}" in ${slug}`).toBeGreaterThan(0);
          expect(ALL_TYPES.has(e.type)).toBe(true);
        }
      });
    });
  }

  it("totals at least 504 vendor profiles across all markets", () => {
    const total = allCategories.reduce((sum, c) => sum + c.vendors.length + c.startups.length, 0);
    expect(total).toBeGreaterThanOrEqual(504);
  });
});

describe("vendor profile text", () => {
  // A June 2026 bulk edit replaced percentages with "a significant share", leaving broken sentences.
  it("has no broken placeholder phrases", () => {
    const text = JSON.stringify(vendorProfiles);
    expect(text.match(/.{0,40}(\+\s?a significant share|a significant share (YoY|growth|savings|lower|deflection)).{0,20}/g) ?? []).toEqual([]);
  });

  it("keeps at least two strengths and one weakness, opportunity and threat per vendor", () => {
    for (const [key, { swot }] of Object.entries(vendorProfiles)) {
      expect(swot.strengths.length, `${key} strengths`).toBeGreaterThanOrEqual(2);
      for (const part of ["weaknesses", "opportunities", "threats"] as const) expect(swot[part].length, `${key} ${part}`).toBeGreaterThanOrEqual(1);
    }
  });
});

it("lists tiers in order, as the How we rank page says", () => {
  const tier: Record<string, number> = { leader: 0, challenger: 1, niche: 2 };
  for (const c of allCategories) {
    const tiers = c.vendors.map((v) => tier[v.type]);
    expect(tiers, c.id).toEqual([...tiers].sort());
  }
});

describe("market insights (use cases, trends, opportunities)", () => {
  const items = allCategories.flatMap((c) => [
    ...[...c.useCases, ...c.trends].map((t) => ({ id: `${c.id}: ${t.title}`, title: t.title, text: t.description })),
    ...c.opportunities.map((o) => ({ id: `${c.id}: ${o}`, title: "", text: o })),
  ]);

  it("names a source next to every percentage", () => {
    const unsourced = items.filter((i) => /\d%/.test(i.text) && !/Gartner|Flexera|State of FinOps|Apps Run The World/.test(i.text));
    expect(unsourced.map((i) => i.id)).toEqual([]);
  });

  it("stays short enough to read on a phone and fit the exports", () => {
    for (const i of items) {
      expect(i.title.length, i.id).toBeLessThanOrEqual(60);
      expect(i.text.length, i.id).toBeLessThanOrEqual(215);
    }
  });
});

it("reads dollars, euros and pounds for sorting and the map", () => {
  expect(parseMoney("$2.1B Rev")).toBeCloseTo(2.1);
  expect(parseMoney("Est. $42M ARR")).toBeCloseTo(0.042);
  expect(parseMoney("£120M ARR (all Halo)")).toBeCloseTo(0.1536);
  expect(parseMoney("€100M+ ARR")).toBeCloseTo(0.107);
  expect(parseMoney("—")).toBe(0);
});
