import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { readdirSync, readFileSync } from "fs";
import { join } from "path";
import { DisclosureNote } from "@/components/DisclosureNote";
import type { Disclosure } from "@/data/disclosures";
import { validateDisclosures } from "../../scripts/validate-disclosures.js";

afterEach(cleanup);

const KEYS = new Set(["secops/tines", "agentops/tines", "secops/xbow"]);
const check = (entries: object[]) =>
  validateDisclosures(`export const disclosures: Disclosure[] = ${JSON.stringify(entries)};\n`, KEYS);
const ok = { key: "secops/xbow", type: "client", from: "2027-01", public_note: "We advise this company." };

describe("disclosure note", () => {
  const entries: Disclosure[] = [
    { ...ok, type: "client" },
    { key: "secops/tines", type: "former_client", from: "2026-01", to: "2026-06", public_note: "Work has ended." },
  ];

  it("shows the type, dates and note for that vendor only", () => {
    render(<DisclosureNote vendorKey="secops/xbow" entries={entries} />);
    expect(screen.getByRole("note")).toHaveTextContent("Disclosure: Advisory client, since Jan 2027. We advise this company.");
    cleanup();
    render(<DisclosureNote vendorKey="secops/tines" entries={entries} />);
    expect(screen.getByRole("note")).toHaveTextContent("Former advisory client, Jan 2026 to Jun 2026. Work has ended.");
  });

  it("renders nothing for other vendors", () => {
    const { container } = render(<DisclosureNote vendorKey="aiops/datadog" entries={entries} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("disclosure build check", () => {
  it("accepts an empty list and a valid entry", () => {
    expect(check([]).errors).toEqual([]);
    expect(check([ok])).toEqual({ errors: [], warnings: [], count: 1 });
  });

  it("rejects bad entries", () => {
    for (const [bad, message] of [
      [{ ...ok, key: "secops/not-a-vendor" }, "no such vendor"],
      [{ ...ok, type: "sponsor" }, "invalid type"],
      [{ ...ok, from: "Jan 2027" }, "YYYY-MM"],
      [{ ...ok, to: "2027-03" }, "former_client"],
      [{ ...ok, type: "former_client" }, 'needs "to"'],
      [{ ...ok, public_note: " " }, "public_note is empty"],
      [{ ...ok, client: "x" }, "unknown field"],
    ] as const) expect(check([bad]).errors.join(), JSON.stringify(bad)).toContain(message);
    expect(validateDisclosures("export const disclosures = load();", KEYS).errors).toHaveLength(1);
  });

  it("warns when the same company may have a second, unmarked profile", () => {
    expect(check([{ ...ok, key: "secops/tines" }]).warnings.join()).toContain("agentops/tines");
  });
});

it("only the vendor and compare pages can read disclosures, so they cannot affect ranking", () => {
  const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !f.startsWith("test"));
  const using = (re: RegExp) => files.filter((f) => re.test(readFileSync(join("src", f), "utf8"))).sort();
  expect(using(/data\/disclosures"/)).toEqual(["components/DisclosureNote.tsx"]);
  expect(using(/components\/DisclosureNote"/)).toEqual(["pages/ComparePairPage.tsx", "pages/ComparisonPage.tsx", "pages/VendorDetailPage.tsx"]);
});
