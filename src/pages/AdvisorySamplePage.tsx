import { ArrowLeft, ExternalLink, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { PageShell } from "@/components/layout/PageShell";
import { PageMeta } from "@/components/seo/PageMeta";
import { Surface } from "@/components/ui/surface";
import { offerMailto, offers } from "@/data/offers";
import { watchSample } from "@/data/watchSample";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (iso: string) => `${Number(iso.slice(8))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const watch = offers.find((o) => o.id === "competitor-watch")!;

const AdvisorySamplePage = () => (
  <PageShell footerLogoId="advisory-sample-footer">
    {/* Mirrored in scripts/generate-route-meta.js */}
    <PageMeta
      title="Sample Competitor Watch Report"
      description="A sample monthly Competitor Watch report on five AI security vendors: what changed, why it matters and what to consider, with a source link for every item."
      canonical="https://aienterpriseit.com/market-intelligence/advisory/sample"
    />

    <article className="container max-w-3xl px-6 pb-20 pt-10 sm:pt-14">
      <Link
        to="/advisory"
        className={`inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground ${FOCUS}`}
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Advisory
      </Link>

      <p className="mt-8 w-fit rounded-md border border-warning/40 bg-warning/10 px-2.5 py-1 text-sm font-semibold text-warning">
        Sample
      </p>
      <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Competitor Watch: {watchSample.month}
      </h1>
      <p className="mt-4 text-base leading-relaxed text-muted-foreground">
        Written from public information for an imaginary reader: {watchSample.reader}. It was not
        prepared for a client, and none of the companies named here paid for it or reviewed it.
      </p>

      <Surface variant="accent" padding="lg" className="mt-8">
        <h2 className="font-display text-lg font-semibold text-foreground">The month in brief</h2>
        <p className="mt-2 text-base leading-relaxed text-foreground">{watchSample.summary}</p>
      </Surface>

      {watchSample.rivals.map((rival) => (
        <section key={rival.key} className="mt-12">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            <Link to={`/vendor/${rival.key}`} className={`rounded-sm underline-offset-4 hover:text-primary hover:underline ${FOCUS}`}>
              {rival.name}
            </Link>
          </h2>
          {rival.quiet ? <p className="mt-3 text-base text-muted-foreground">{rival.quiet}</p> : null}
          {rival.items.map((item) => (
            <div key={item.source.url} className="mt-4 border-t border-border/60 pt-4">
              <h3 className="text-base font-semibold leading-relaxed text-foreground">{item.what}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {day(item.date)} ·{" "}
                <a
                  href={item.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 rounded-sm text-primary underline underline-offset-4 ${FOCUS}`}
                >
                  {item.source.name}
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </p>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">Why it matters:</span> {item.why}
              </p>
              <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">What to consider:</span> {item.consider}
              </p>
            </div>
          ))}
        </section>
      ))}

      <Surface variant="muted" padding="lg" className="mt-14">
        <h2 className="font-display text-lg font-semibold text-foreground">Want this for your own rivals?</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {watch.name} is {watch.price} {watch.priceNote} for up to five rivals you name.
        </p>
        <a
          href={offerMailto(watch)}
          className={`mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 ${FOCUS}`}
        >
          <Mail className="h-4 w-4" aria-hidden="true" />
          Email us about {watch.name}
        </a>
      </Surface>
    </article>
  </PageShell>
);

export default AdvisorySamplePage;
