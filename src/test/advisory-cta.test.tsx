import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AdvisoryCTA } from "@/components/AdvisoryCTA";

const URL = "https://aienterpriseit.com/market-intelligence/vendor/secops/xbow";
const show = (el: JSX.Element) => render(<MemoryRouter>{el}</MemoryRouter>);
const win = window as unknown as { gtag?: unknown };

afterEach(() => {
  cleanup();
  delete win.gtag;
});

describe("AdvisoryCTA", () => {
  it("offers the free correction first on vendor pages, with vendor and URL filled in", () => {
    show(<AdvisoryCTA variant="vendor" slug="secops/xbow" vendor="XBOW" pageUrl={URL} />);
    const [first, second] = screen.getAllByRole("link");
    expect(first).toHaveTextContent("Correct a fact (free)");
    expect(second).toHaveTextContent("See vendor services");
    const mail = decodeURIComponent(first.getAttribute("href")!);
    expect(mail).toContain("Correction: XBOW");
    expect(mail).toContain(URL);
  });

  it("sends GA4 events with page type and slug", () => {
    const gtag = vi.fn();
    win.gtag = gtag;
    show(<AdvisoryCTA variant="vendor" slug="secops/xbow" vendor="XBOW" pageUrl={URL} />);
    for (const link of screen.getAllByRole("link")) fireEvent.click(link);
    const params = { page_type: "vendor", page_slug: "secops/xbow" };
    expect(gtag.mock.calls).toEqual([
      ["event", "correction_click", params],
      ["event", "advisory_click", params],
    ]);
  });

  it("still works when analytics is blocked", () => {
    show(<AdvisoryCTA variant="market" slug="secops" market="Security Operations (SecOps)" />);
    expect(screen.getByRole("heading")).toHaveTextContent("Building in Security Operations?");
    expect(() => fireEvent.click(screen.getByRole("link"))).not.toThrow();
  });
});
