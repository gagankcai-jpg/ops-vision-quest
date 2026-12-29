import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import {
  buildReport, renderDraft, validateConfig, validateSources,
  type ClientConfig, type Snapshot, type SourceRecord,
} from "../../scripts/competitor-watch";
import { watchSample } from "@/data/watchSample";

const config: ClientConfig = { name: "Test client", about: "Sells tests", rivals: ["secops/a", "secops/b"], topics: ["funding"], start_date: "2026-11-01" };
const snap = (event: string | undefined, fields: Record<string, string> = {}): Snapshot =>
  new Map([["secops/a", { name: "A", recentEvent: event, fields }], ["secops/b", { name: "B", fields: {} }]]);
const source = (extra: Partial<SourceRecord> = {}): SourceRecord =>
  ({ vendor: "secops/a", date: "2026-11-10", text: "Raised $80M Series B", url: "https://example.com/a", ...extra });
const run = (snaps: Snapshot[], sources: SourceRecord[]) => buildReport(config, "2026-11", snaps, sources);

describe("competitor watch", () => {
  it("keeps sourced items and matches the client's topics", () => {
    const { rivals, dropped } = run([snap(undefined), snap("Nov 2026: Raised $80M")], [source({ site_event: "Nov 2026: Raised $80M" })]);
    expect(rivals[0].items).toMatchObject([{ date: "2026-11-10", kind: "funding", topics: ["funding"], url: "https://example.com/a" }]);
    expect(dropped).toEqual([]);
  });

  it("drops unsourced events, including ones replaced later in the month", () => {
    const { rivals, dropped } = run([snap("Oct 2026: Old"), snap("Nov 2026: First"), snap("Nov 2026: Second")], []);
    expect(rivals[0].items).toEqual([]);
    expect(dropped.map((d) => [d.what, d.reason])).toEqual([
      ["Nov 2026: First", "no source link"],
      ["Nov 2026: Second", "no source link"],
    ]);
  });

  it("never uses analyst or review-site content, even with a source", () => {
    const { rivals, dropped } = run([snap(undefined), snap("Nov 2026: Leader in Gartner MQ")], [source({ text: "Named a Leader by Forrester" })]);
    expect(rivals[0].items).toEqual([]);
    expect(dropped.map((d) => d.reason)).toEqual(Array(2).fill("analyst or review-site content"));
  });

  it("reports a price or valuation change only when a source backs that field", () => {
    const snaps = [snap(undefined, { startingPrice: "$10", marketCap: "$1B" }), snap(undefined, { startingPrice: "$12", marketCap: "$2B" })];
    const { rivals, dropped } = run(snaps, [source({ text: "Raised its list price", fields: ["startingPrice"] })]);
    expect(rivals[0].items[0]).toMatchObject({ kind: "pricing", text: "Raised its list price. List price: $10 → $12" });
    expect(dropped.map((d) => d.what)).toEqual(["Valuation: $1B → $2B"]);
  });

  it("ignores sources from other months, and says when nothing changed", () => {
    const report = run([snap(undefined), snap(undefined)], [source({ date: "2026-10-31" })]);
    const draft = renderDraft(config, "2026-11", report);
    expect(draft).toContain("We found no change we could source for A this month.");
    expect(draft).toContain("NEEDS REVIEW. Do not send yet.");
    expect(draft).toContain("0 dropped");
  });

  it("rejects bad client files", () => {
    const keys = new Set(["secops/a", "secops/b"]);
    expect(validateConfig(config, "2026-11", keys)).toEqual([]);
    expect(validateConfig({ ...config, rivals: ["secops/zzz"] }, "2026-11", keys).join()).toContain("not a vendor");
    expect(validateConfig({ ...config, rivals: Array(6).fill("secops/a") }, "2026-11", keys).join()).toContain("1 to 5");
    expect(validateConfig(config, "2026-10", keys).join()).toContain("before the client's start date");
  });
});

it("the public sample cites only stored sources, with matching vendor and date", () => {
  const sources = JSON.parse(readFileSync("src/data/eventSources.json", "utf8")) as SourceRecord[];
  for (const r of watchSample.rivals) {
    expect(r.items.length > 0 || !!r.quiet).toBe(true);
    for (const i of r.items) expect(sources, i.what).toContainEqual(expect.objectContaining({ vendor: r.key, date: i.date, url: i.source.url }));
  }
});

it("every stored source is complete and belongs to a real vendor", () => {
  const read = (f: string) => JSON.parse(readFileSync(f, "utf8"));
  expect(validateSources(read("src/data/eventSources.json"), new Set(read("public/vendor-slugs.json")))).toEqual([]);
});
