import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import { PageShell } from "@/components/layout/PageShell";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { PageMeta } from "@/components/seo/PageMeta";
import { Surface } from "@/components/ui/surface";
import { CONTACT_EMAIL, DISCLOSURE_LINE, POLICY_LINE } from "@/data/offers";
import { TYPE_BADGE, TYPE_LABEL } from "@/lib/pricingHelpers";
import { cn } from "@/lib/utils";

/*
  The public ranking method. It must describe what we really do: if the criteria change,
  change this page in the same commit.
*/

const LISTS = [
  {
    title: "Established vendors",
    intro: "Ranked by how much they matter in this market today.",
    criteria: [
      { name: "Size", text: "Revenue, customers and company value, judged in this market and not across the whole company." },
      { name: "Recognition", text: "Where independent analysts such as Gartner and Forrester place them." },
      { name: "Importance", text: "How often buyers in this market will need to consider them." },
    ],
  },
  {
    title: "Startups",
    intro: "Ranked by momentum, since most don't publish their revenue.",
    criteria: [
      { name: "Funding", text: "The size of the latest round or valuation, and how recent it is." },
      { name: "Evidence of growth", text: "Named customers, and revenue when we can find a source for it." },
      { name: "Independence", text: "Startups that have been bought usually move down the list." },
    ],
  },
];

const LABELS = [
  { type: "leader", text: "Large, widely used and recognized by analysts. Most buyers will consider them." },
  { type: "challenger", text: "A strong option with a smaller share, or strong in part of the market." },
  { type: "niche", text: "Focused on one need, region, industry or company size." },
  { type: "startup", text: "A younger company, usually funded by investors." },
  { type: "emerging", text: "An early company with little public evidence so far." },
];

const LIMITS = [
  "A high rank doesn't mean a product is right for you. A niche vendor can be the better choice.",
  "We don't test the products ourselves.",
  "The two lists are separate, so first among startups doesn't mean first in the market.",
  "Large companies can appear in several markets, with a different rank in each.",
];

const SOURCES = [
  "Company reports, stock market filings and press releases.",
  "Published analyst reports, news coverage and public user reviews.",
  "Prices come from vendors' own pricing pages or marketplace listings.",
  "“Est.” in front of a figure means it is an estimate and not a published number.",
  "We use AI for much of the research and writing. It can make mistakes, so please tell us when you find one.",
];

const CHANGES = [
  "News and figures are updated every week.",
  "The order changes only when we review it, and a person approves each change.",
  "A vendor is replaced when it closes, stops selling the product or leaves the market.",
  "When a product is renamed, we keep the old name beside the new one.",
];

/* Linked from the datasets' licence field (DATA_TERMS_URL). Keep the id "using-our-data". */
const DATA_TERMS = [
  "You're welcome to quote a few facts or figures. Please credit AI Enterprise IT and link to the page.",
  "You need our permission to republish or resell our lists, rankings or profiles, or to copy them in bulk.",
  "Some figures come from analyst firms and other sources we name. Their own terms apply to those.",
  "To ask for permission, email us at the address below.",
];

const LINK = "underline underline-offset-4 transition-colors hover:text-primary";

const correction = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Ranking question")}&body=${encodeURIComponent(
  "Vendor:\nMarket:\n\nWhat looks wrong:\n\nLink to a source:\n",
)}`;

function Points({ items }: { items: string[] }) {
  return (
    <ul className="max-w-3xl space-y-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-base leading-relaxed text-muted-foreground">
          <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70" aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  );
}

const HowWeRankPage = () => (
  <PageShell footerLogoId="how-we-rank-footer">
    {/* Mirrored in scripts/generate-route-meta.js */}
    <PageMeta
      title="How We Rank Vendors"
      description="How AI Enterprise IT ranks 500+ IT vendors: what we look at, what the labels mean, where our facts come from, and why nobody can pay for a place."
      canonical="https://aienterpriseit.com/market-intelligence/how-we-rank"
    />

    <div className="container max-w-5xl px-6">
      <header className="pt-16 pb-12 sm:pt-20">
        <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">How we rank vendors</h1>
        <p className="mt-5 max-w-3xl text-lg leading-relaxed text-foreground/90">
          We rank vendors by how important they are in each market. The order is our judgment, based on public
          evidence. It isn't a calculated score, and nobody can pay to change it.
        </p>
      </header>

      <section className="border-t border-border/60 py-12">
        <SectionHeader title="What we look at" description="Each market has two lists, because a public company and a two-year-old startup can't be judged the same way." />
        <div className="grid gap-4 md:grid-cols-2">
          {LISTS.map((list) => (
            <Surface key={list.title} padding="lg">
              <h3 className="font-display text-lg font-semibold text-foreground">{list.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{list.intro}</p>
              <dl className="mt-5 space-y-4">
                {list.criteria.map((c) => (
                  <div key={c.name}>
                    <dt className="text-sm font-semibold text-foreground">{c.name}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{c.text}</dd>
                  </div>
                ))}
              </dl>
            </Surface>
          ))}
        </div>
      </section>

      <section className="border-t border-border/60 py-12">
        <SectionHeader title="What the labels mean" />
        <dl className="max-w-3xl space-y-4">
          {LABELS.map(({ type, text }) => (
            <div key={type} className="flex flex-col gap-2 sm:flex-row sm:gap-5">
              <dt className="w-28 shrink-0">
                <span className={cn("inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold", TYPE_BADGE[type])}>
                  {TYPE_LABEL[type]}
                </span>
              </dt>
              <dd className="text-base leading-relaxed text-muted-foreground">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border-t border-border/60 py-12">
        <SectionHeader title="What a rank doesn't tell you" />
        <Points items={LIMITS} />
        <p className="mt-6 text-base text-muted-foreground">
          To choose between two vendors, <Link to="/compare" className={LINK}>compare them side by side</Link>.
        </p>
      </section>

      <section className="border-t border-border/60 py-12">
        <SectionHeader title="Where our facts come from" />
        <Points items={SOURCES} />
      </section>

      <section className="border-t border-border/60 py-12">
        <SectionHeader title="When things change" />
        <Points items={CHANGES} />
      </section>

      <section className="border-t border-border/60 py-12">
        <SectionHeader title="Money and rankings" />
        <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">
          {POLICY_LINE} {DISCLOSURE_LINE}
        </p>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground">
          We do sell research services to vendors, and we{" "}
          <Link to="/advisory" className={LINK}>publish what they include and cost</Link>.
        </p>
      </section>

      <section id="using-our-data" className="scroll-mt-24 border-t border-border/60 py-12">
        <SectionHeader title="Using our data" />
        <Points items={DATA_TERMS} />
      </section>

      <section className="border-t border-border/60 py-12 pb-20">
        <SectionHeader title="Think we got something wrong?" />
        <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">
          Email us the vendor, what looks wrong and a link to a source. Corrections are free. You can also suggest a
          vendor we've missed.
        </p>
        <a
          href={correction}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <Mail className="h-4 w-4" aria-hidden="true" />
          Email {CONTACT_EMAIL}
        </a>
      </section>
    </div>
  </PageShell>
);

export default HowWeRankPage;
