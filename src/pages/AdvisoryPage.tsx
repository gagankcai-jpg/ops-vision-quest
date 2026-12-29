import { Check, Linkedin, Mail, X } from "lucide-react";
import { Link } from "react-router-dom";
import { PageShell } from "@/components/layout/PageShell";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { PageMeta } from "@/components/seo/PageMeta";
import { Surface } from "@/components/ui/surface";
import { activeOffers, CONTACT_EMAIL, DISCLOSURE_LINE, offerMailto, POLICY_LINE } from "@/data/offers";

const NOT_FOR_SALE = [
  "A place in our coverage, or a higher rank or tier",
  "A spot on the market map or in the featured vendor cards",
  "Removing or softening a weakness or threat in your profile",
];

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const AdvisoryPage = () => (
  <PageShell footerLogoId="advisory-footer">
    {/* Mirrored in scripts/generate-route-meta.js */}
    <PageMeta
      title="Advisory for Vendors"
      description="Positioning teardowns, monthly competitor tracking and custom market briefs for autonomous IT vendors. Published prices. No paid coverage or rankings."
      canonical="https://aienterpriseit.com/market-intelligence/advisory"
    />

    <section className="border-b border-border/60 pt-16 pb-12 sm:pt-20">
      <div className="container px-6">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
          Advisory for vendors
        </p>
        <h1 className="max-w-4xl font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          See your market the way buyers do
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          We cover more than 500 vendors across AIOps, ITOM, automation, agentic operations and
          security. If you build in one of these markets, you can hire us to show where you stand
          and what your rivals are doing.
        </p>
      </div>
    </section>

    <section className="py-16">
      <div className="container px-6">
        <SectionHeader className="items-start" title="What you can buy" description="Prices are in US dollars." />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {activeOffers.map((offer) => (
            <Surface key={offer.id} id={offer.id} padding="lg" className="flex scroll-mt-24 flex-col">
              <h3 className="font-display text-xl font-semibold text-foreground">{offer.name}</h3>
              <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
                <span className="font-display text-2xl font-bold text-foreground">{offer.price}</span>
                <span className="text-sm text-muted-foreground">{offer.priceNote}</span>
              </p>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{offer.audience}</p>

              <ul className="mt-5 space-y-2.5">
                {offer.deliverables.map((item) => (
                  <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-5 space-y-1 text-sm leading-relaxed text-muted-foreground">
                <p>
                  <span className="font-medium text-foreground">Timing:</span> {offer.turnaround}
                </p>
                {offer.note ? <p>{offer.note}</p> : null}
                {offer.sample ? (
                  <p>
                    <Link to={offer.sample.to} className={`rounded-sm text-primary underline underline-offset-4 ${FOCUS}`}>
                      {offer.sample.label}
                    </Link>
                  </p>
                ) : null}
              </div>

              <div className="mt-auto pt-6">
                <a
                  href={offerMailto(offer)}
                  aria-label={`Email us about the ${offer.name}`}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 ${FOCUS}`}
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Email us about this
                </a>
              </div>
            </Surface>
          ))}
        </div>
      </div>
    </section>

    <section className="border-t border-border/60 bg-card/30 py-16">
      <div className="container grid grid-cols-1 gap-12 px-6 lg:grid-cols-2">
        <div>
          <SectionHeader className="items-start" title="What payment does not buy" description={POLICY_LINE} />
          <ul className="space-y-2.5">
            {NOT_FOR_SALE.map((item) => (
              <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-foreground">
                <X className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground">{DISCLOSURE_LINE}</p>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Correcting a fact is free for any vendor, client or not. Email{" "}
            <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Correction")}`} className={`rounded-sm text-primary underline underline-offset-4 ${FOCUS}`}>
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </div>

        <div>
          <SectionHeader
            className="items-start"
            title="Who does the work"
            description="Gagan Chawla runs this research and does the advisory work personally."
          />
          <a
            href="https://www.linkedin.com/in/gagankchawla/"
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-2.5 rounded-lg border border-border bg-card/40 px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary ${FOCUS}`}
          >
            <Linkedin className="h-4 w-4" aria-hidden="true" />
            Gagan Chawla on LinkedIn
          </a>
          <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
            Buying IT rather than selling it?{" "}
            <Link to="/about" className={`rounded-sm text-primary underline underline-offset-4 ${FOCUS}`}>
              See our advice for enterprises
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  </PageShell>
);

export default AdvisoryPage;
