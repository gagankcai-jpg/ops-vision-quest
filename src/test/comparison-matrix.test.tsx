import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import VendorComparisonMatrix from "@/components/presentation/VendorComparisonMatrix";
import { allCategories } from "@/data/marketData";

type V = { name: string; type: string; revenue?: string; growth?: string };
const vendors = allCategories.flatMap((c) => [...(c.vendors ?? []), ...(c.startups ?? [])] as V[]);
const published = vendors.filter((v) => /\d/.test(v.revenue ?? "") && /\d/.test(v.growth ?? ""));

beforeAll(() => {
  // recharts and the slider measure themselves; jsdom has no ResizeObserver
  globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as never;
});
afterEach(cleanup);

const show = () => render(<MemoryRouter><VendorComparisonMatrix /></MemoryRouter>);
const text = () => document.body.textContent ?? "";

describe("vendor comparison matrix", () => {
  it("shows every vendor before any filter is used", () => {
    show();
    expect(text()).toContain(`${vendors.length} of ${vendors.length}`);
  });

  it("finds vendors whose parent is worth several trillion dollars", () => {
    show();
    for (const q of ["Microsoft", "Google"]) {
      const n = vendors.filter((v) => v.name.includes(q)).length;
      expect(n).toBeGreaterThan(1);
      fireEvent.change(screen.getByPlaceholderText("Search vendors…"), { target: { value: q } });
      expect(text()).toContain(`${n} of ${vendors.length}`);
    }
  });

  it("reports median growth, not an average pulled up by a few startups", () => {
    show();
    const g = vendors.filter((v) => /\d/.test(v.growth ?? ""))
      .map((v) => parseFloat(v.growth!.match(/[+-]?\d+(?:\.\d+)?/)![0])).sort((a, b) => a - b);
    const mid = Math.floor(g.length / 2);
    const median = Math.round(g.length % 2 ? g[mid] : (g[mid - 1] + g[mid]) / 2);
    expect(text()).toContain(`Median growth+${median}%`);
    expect(text()).not.toContain("Avg growth");
  });

  it("maps only published figures until estimates are switched on", () => {
    show();
    expect(text()).toContain(`${published.length} shown`);
    expect(text()).not.toContain("Dashed");
    fireEvent.click(screen.getByRole("button", { name: "+ Estimates" }));
    expect(text()).toContain("Dashed = position estimated");
    expect(text()).not.toContain(`${published.length} shown`);
  });
});
