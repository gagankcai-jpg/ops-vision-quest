import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Check, ChevronLeft } from "lucide-react";
import { ComparisonLinks } from "@/components/ComparisonLinks";
import { DisclosureNote } from "@/components/DisclosureNote";
import { PageShell } from "@/components/layout/PageShell";
import { SectionHeader } from "@/components/layout/SectionHeader";
import type { VendorEntry } from "@/components/presentation/CategorySection";
import { PageMeta, shareImage } from "@/components/seo/PageMeta";
import { Surface } from "@/components/ui/surface";
import { LAST_UPDATED } from "@/data/lastUpdated";
import { allCategories } from "@/data/marketData";
import { pricingData, type PricingModel } from "@/data/pricingData";
import { vendorProfiles } from "@/data/vendorProfiles";
import { compareMeta } from "@/lib/compareMeta.js";
import { comparisons, relatedComparisons } from "@/lib/comparisons";
import { DEPLOY_LABELS, SEGMENT_LABELS } from "@/lib/pricingHelpers";
import { toVendorSlug } from "@/lib/vendorSlug";
import NotFound from "./NotFound";

const BASE_URL = "https://aienterpriseit.com/market-intelligence";

/** Everything the page shows about one vendor, taken from the same data as its profile. */
function loadVendor({ key, name }: { key: string; name: string }) {
  const [marketId, slug] = key.split("/");
  const market = allCategories.find((c) => c.id === marketId);
  const profile = vendorProfiles[key];
  const pricing = pricingData[key];
  if (!market || !profile || !pricing) return null;
  const lists = [
    { label: "established vendors", vendors: market.vendors as VendorEntry[] },
    { label: "startups", vendors: market.startups as VendorEntry[] },
  ];
  for (const { label, vendors } of lists) {
    const at = vendors.findIndex((v) => toVendorSlug(v.name) === slug);
    if (at >= 0)
      return { key, name, entry: vendors[at], profile, pricing, rank: `${at + 1} of ${vendors.length} ${label} in ${market.title}` };
  }
  return null;
}

type Vendor = NonNullable<ReturnType<typeof loadVendor>>;

const known = (value?: string) => (value && value !== "—" ? value : "Not published");
const labels = (keys: string[], names: Record<string, string>) => keys.map((k) => names[k] ?? k).join(", ");

const HOW_YOU_PAY: Record<PricingModel, string> = {
  consumption: "By usage",
  "per-seat": "Per user or device",
  "enterprise-license": "Yearly company license",
  "module-based": "By the modules you choose",
  freemium: "Free plan, then paid plans",
  "open-source-plus": "Free to self-host, or paid cloud",
  "platform-license": "One license for the platform",
};

const FACTS: { label: string; value: (v: Vendor) => ReactNode }[] = [
  { label: "What it is", value: (v) => v.entry.description },
  { label: "Our ranking", value: (v) => v.rank },
  { label: "Starting price", value: (v) => <strong className="font-semibold text-foreground">{v.pricing.startingPrice ?? "By quote only"}</strong> },
  { label: "How you pay", value: (v) => HOW_YOU_PAY[v.pricing.pricingModel] },
  { label: "Typical yearly cost (our estimate)", value: (v) => known(v.pricing.typicalACV) },
  { label: "Free plan or trial", value: (v) => (v.pricing.freeTrialOrTier ? "Yes" : "No") },
  { label: "Hosting", value: (v) => labels(v.pricing.deploymentModel, DEPLOY_LABELS) },
  { label: "Company size", value: (v) => labels(v.pricing.marketSegment, SEGMENT_LABELS) },
  { label: "Usual buyer", value: (v) => v.profile.customerProfile.typicalBuyer },
  { label: "Company value", value: (v) => known(v.entry.marketCap) },
  { label: "Revenue", value: (v) => known(v.entry.revenue) },
  { label: "Growth", value: (v) => known(v.entry.growth) },
  { label: "Latest news", value: (v) => v.entry.recentEvent ?? "None recorded" },
];

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/60" aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  );
}

/** The same block for both vendors, side by side on wide screens. */
function SideBySide({ title, description, vendors, items }: {
  title: string;
  description?: string;
  vendors: Vendor[];
  items: (v: Vendor) => string[];
}) {
  return (
    <section className="border-t border-border/60 py-10">
      <SectionHeader title={title} description={description} />
      <div className="grid gap-4 md:grid-cols-2">
        {vendors.map((v) => (
          <Surface key={v.key} padding="lg">
            <h3 className="mb-4 text-base font-semibold text-foreground">{v.name}</h3>
            <Bullets items={items(v)} />
          </Surface>
        ))}
      </div>
    </section>
  );
}

const ComparePairPage = () => {
  const { pair } = useParams<{ pair: string }>();
  const comparison = comparisons.find((c) => c.slug === pair);
  const a = comparison && loadVendor(comparison.a);
  const b = comparison && loadVendor(comparison.b);
  if (!comparison || !a || !b) return <NotFound />;

  const vendors = [a, b];
  const heading = `${a.name} vs ${b.name}`;
  const canonical = `${BASE_URL}/compare/${comparison.slug}`;
  const meta = compareMeta(comparison);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": canonical,
        url: canonical,
        name: meta.title,
        description: meta.description,
        about: vendors.map((v) => ({ "@type": "Organization", name: v.name, description: v.entry.description })),
        publisher: { "@type": "Organization", name: "AI Enterprise IT", url: "https://aienterpriseit.com" },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Market Intelligence", item: `${BASE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Vendor Comparison", item: `${BASE_URL}/compare` },
          { "@type": "ListItem", position: 3, name: heading, item: canonical },
        ],
      },
    ],
  };

  return (
    <PageShell dataDate={LAST_UPDATED} footerLogoId="compare-pair-footer">
      <PageMeta {...meta} canonical={canonical} bareTitle ogImage={shareImage(comparison.market)} jsonLd={jsonLd} />
      <div className="border-b border-border/60 bg-card/30">
        <div className="container px-6 py-4">
          <Link to="/compare" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            All comparisons
          </Link>
        </div>
      </div>

      <div className="container max-w-5xl px-6">
        <header className="py-10">
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{heading}</h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-foreground/90 sm:text-lg">{comparison.answer}</p>
          <p className="mt-4 text-sm text-muted-foreground">
            Updated {LAST_UPDATED}. Vendors can't pay to change what we write.{" "}
            <Link to="/how-we-rank" className="underline underline-offset-4 hover:text-foreground">How we rank</Link>
          </p>
          {vendors.map((v) => <DisclosureNote key={v.key} vendorKey={v.key} className="mt-4 max-w-3xl" />)}
        </header>

        <section className="border-t border-border/60 py-10">
          <SectionHeader title={`Should you choose ${a.name} or ${b.name}?`} />
          <div className="grid gap-4 md:grid-cols-2">
            {[{ v: a, reasons: comparison.chooseA }, { v: b, reasons: comparison.chooseB }].map(({ v, reasons }) => (
              <Surface key={v.key} padding="lg" className="flex flex-col">
                <h3 className="mb-4 text-base font-semibold text-foreground">Choose {v.name} if:</h3>
                <ul className="mb-6 space-y-3">
                  {reasons.map((reason) => (
                    <li key={reason} className="flex gap-2.5 text-sm leading-relaxed text-foreground/90">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                      {reason}
                    </li>
                  ))}
                </ul>
                <Link to={`/vendor/${v.key}`} className="mt-auto inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80">
                  {v.name} profile
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Surface>
            ))}
          </div>
        </section>

        <section className="border-t border-border/60 py-10">
          <SectionHeader title="Pricing and key facts" description="Prices are the lowest published ones. Check with the vendor before you decide." />
          <div className="overflow-hidden rounded-xl border border-border bg-card/40">
            <table className="w-full table-fixed text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <td className="w-[29%] sm:w-1/4" />
                  {vendors.map((v) => (
                    <th key={v.key} scope="col" className="px-3 py-3 font-semibold text-foreground sm:px-4">{v.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FACTS.map(({ label, value }) => (
                  <tr key={label} className="border-b border-border/50 align-top last:border-b-0">
                    <th scope="row" className="break-words px-3 py-3 font-medium text-foreground sm:px-4">{label}</th>
                    {vendors.map((v) => (
                      <td key={v.key} className="break-words px-3 py-3 leading-relaxed text-muted-foreground sm:px-4">{value(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <SideBySide title="What makes the bill go up" vendors={vendors} items={(v) => v.pricing.keyPricingDrivers} />
        <SideBySide title="Strengths" vendors={vendors} items={(v) => v.profile.swot.strengths.slice(0, 4)} />
        <SideBySide title="Weaknesses" vendors={vendors} items={(v) => v.profile.swot.weaknesses.slice(0, 4)} />
        <SideBySide title="Common uses" vendors={vendors} items={(v) => v.profile.customerProfile.topUseCases} />

        <section className="border-t border-border/60 py-10">
          <SectionHeader title="More comparisons" />
          <ComparisonLinks items={relatedComparisons(comparison)} />
          <p className="mt-6 text-sm text-muted-foreground">
            <Link to={`/compare?v=${a.key},${b.key}`} className="underline underline-offset-4 hover:text-foreground">
              Add a third vendor to this comparison
            </Link>
          </p>
        </section>
      </div>
    </PageShell>
  );
};

export default ComparePairPage;
