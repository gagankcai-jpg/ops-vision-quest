import { useParams, Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Helmet } from "react-helmet-async";
import { allCategories } from "@/data/marketData";
import { DATA_TERMS_URL } from "@/data/offers";
import { useMarketData } from "@/hooks/useMarketData";
import { LAST_UPDATED } from "@/data/lastUpdated";
import { AdvisoryCTA } from "@/components/AdvisoryCTA";
import { ComparisonLinks } from "@/components/ComparisonLinks";
import { PageShell } from "@/components/layout/PageShell";
import { SectionHeader } from "@/components/layout/SectionHeader";
import CategorySection from "@/components/presentation/CategorySection";
import { PageMeta, shareImage } from "@/components/seo/PageMeta";
import { comparisonsIn } from "@/lib/comparisons";

const SLUG_ORDER = ["aiops", "itom", "rpa", "agentops", "secops"];

const BASE_URL = "https://aienterpriseit.com/market-intelligence";

const ORG = { "@type": "Organization", "name": "AI Enterprise IT", "url": "https://aienterpriseit.com" };

const MARKET_JSONLD: Record<string, object> = {
  aiops: {
    "@context": "https://schema.org", "@type": "Dataset",
    "name": "AIOps & Observability Market 2025–2030",
    "description": "Market sizing, CAGR projections, and vendor profiles for 100+ AIOps and observability vendors. TAM reaches $53B by 2030 at 13.6% CAGR.",
    "url": `${BASE_URL}/market/aiops`,
    "creator": ORG, "provider": ORG, "license": DATA_TERMS_URL,
  },
  itom: {
    "@context": "https://schema.org", "@type": "Dataset",
    "name": "IT Service, Operations & Asset Management Market 2025–2030",
    "description": "Market sizing, CAGR projections, and vendor profiles for 100+ ITSM, ITAM, and Cloud FinOps vendors. TAM reaches $94B by 2030 at 13% CAGR.",
    "url": `${BASE_URL}/market/itom`,
    "creator": ORG, "provider": ORG, "license": DATA_TERMS_URL,
  },
  rpa: {
    "@context": "https://schema.org", "@type": "Dataset",
    "name": "Intelligent Automation & Process Intelligence Market 2025–2030",
    "description": "Market sizing, CAGR projections, and vendor profiles for 100 intelligent automation and process intelligence vendors (RPA, process & task mining, orchestration, document AI). TAM reaches $49.7B by 2030 at 25.4% CAGR.",
    "url": `${BASE_URL}/market/rpa`,
    "creator": ORG, "provider": ORG, "license": DATA_TERMS_URL,
  },
  agentops: {
    "@context": "https://schema.org", "@type": "Dataset",
    "name": "Agentic Operations Market 2025–2030",
    "description": "Market sizing, CAGR projections, and vendor profiles for 100+ agentic IT vendors — AI service agents, ops orchestration, and enterprise agent platforms. TAM reaches $8B by 2030 at 45% CAGR — the fastest-growing autonomous IT segment.",
    "url": `${BASE_URL}/market/agentops`,
    "creator": ORG, "provider": ORG, "license": DATA_TERMS_URL,
  },
  secops: {
    "@context": "https://schema.org", "@type": "Dataset",
    "name": "Security Operations Market 2025–2030",
    "description": "Market sizing, CAGR projections, and vendor profiles for 100+ SecOps vendors including SIEM, SOAR, XDR, and threat intelligence. TAM reaches $54B by 2030 at 21% CAGR.",
    "url": `${BASE_URL}/market/secops`,
    "creator": ORG, "provider": ORG, "license": DATA_TERMS_URL,
  },
};

// Copied in scripts/generate-route-meta.js; a test keeps the two the same. No years: they go stale.
const MARKET_META: Record<string, { title: string; description: string }> = {
  aiops:    { title: "AIOps & Observability Market: 100 Vendors Ranked", description: "100 AIOps and observability vendors and startups, ranked. Compare Datadog, Dynatrace, Splunk, New Relic and more on pricing, SWOT and market position." },
  itom:     { title: "ITSM, ITOM & Asset Management: 100 Vendors Ranked", description: "100 ITSM, ITOM, asset management and FinOps vendors, ranked. Compare ServiceNow, BMC, Flexera, Tanium and more on pricing and SWOT." },
  rpa:      { title: "RPA & Process Intelligence: 100 Vendors Ranked", description: "100 RPA, process mining and automation vendors, ranked. Compare Celonis, UiPath, SAP Signavio, Pega and more on pricing and SWOT." },
  agentops: { title: "AI Agents for IT Operations: 100 Vendors Ranked", description: "100 vendors of AI agents for IT, ranked: service desk agents, operations orchestration and enterprise agent platforms, with pricing and SWOT." },
  secops:   { title: "Security Operations (SecOps): 100+ Vendors Ranked", description: "100+ SecOps vendors and startups, ranked. Compare CrowdStrike, Palo Alto Networks, SentinelOne and more across SIEM, XDR and SOAR on pricing and SWOT." },
};

const MarketPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: markets, status, lastRefresh } = useMarketData();

  const staticData = allCategories.find((c) => c.id === slug);
  const liveData = markets?.[slug ?? ""];

  // Merge live TAM/chart data over static structure data
  const data = staticData ? { ...staticData, ...(liveData ?? {}) } : null;

  const displayDate =
    status === "live" && lastRefresh
      ? new Date(lastRefresh).toLocaleDateString("en-US", { month: "long", year: "numeric" })
      : LAST_UPDATED;

  if (!data) {
    return (
      <PageShell footerLogoId="market-404">
        <div className="container flex min-h-[60vh] items-center justify-center px-6">
          <div className="text-center">
            <p className="mb-4 text-muted-foreground">Market not found.</p>
            <Link to="/" className="text-primary hover:underline">
              ← Back to Overview
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  const slugIndex = SLUG_ORDER.indexOf(slug ?? "");
  const prevSlug = slugIndex > 0 ? SLUG_ORDER[slugIndex - 1] : null;
  const nextSlug = slugIndex < SLUG_ORDER.length - 1 ? SLUG_ORDER[slugIndex + 1] : null;
  const prevData = prevSlug ? allCategories.find((c) => c.id === prevSlug) : null;
  const nextData = nextSlug ? allCategories.find((c) => c.id === nextSlug) : null;

  const meta = MARKET_META[slug ?? ""];

  return (
    <PageShell
      dataDate={displayDate}
      isLive={status === "live"}
      footerLogoId="market-footer"
    >
      {meta && (
        <PageMeta
          title={meta.title}
          description={meta.description}
          canonical={`${BASE_URL}/market/${slug}`}
          bareTitle
          ogImage={shareImage(slug)}
        />
      )}
      {slug && MARKET_JSONLD[slug] && (
        <Helmet>
          <script type="application/ld+json">{JSON.stringify(MARKET_JSONLD[slug])}</script>
        </Helmet>
      )}
      {/* Breadcrumb / meta strip */}
      <div className="border-b border-border/60 bg-card/30">
        <div className="container flex items-center justify-between px-6 py-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to overview
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-xs text-muted-foreground">
              Data as of {displayDate}
              {status === "live" && (
                <span className="ml-2 text-success">● Live</span>
              )}
            </span>
            {nextData && (
              <Link
                to={`/market/${nextData.id}`}
                className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {nextData.title}
                <ChevronRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </div>

      <CategorySection data={data} index={0} />

      <section className="container px-6 pb-16 pt-12">
        <SectionHeader title="Popular comparisons" />
        <ComparisonLinks items={comparisonsIn(data.id)} />
      </section>

      <AdvisoryCTA variant="market" slug={data.id} market={data.title} className="container px-6 pb-16" />

      {/* Prev / Next navigation */}
      <nav
        aria-label="Adjacent markets"
        className="border-t border-border/60"
      >
        <div className="container flex items-center justify-between gap-4 px-6 py-10">
          {prevData ? (
            <Link
              to={`/market/${prevData.id}`}
              className="group inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
              <span>
                <span className="block text-xs uppercase tracking-wider text-muted-foreground">
                  Previous market
                </span>
                <span>{prevData.title}</span>
              </span>
            </Link>
          ) : (
            <span />
          )}
          {nextData ? (
            <Link
              to={`/market/${nextData.id}`}
              className="group ml-auto inline-flex items-center gap-2 text-right text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <span>
                <span className="block text-xs uppercase tracking-wider text-muted-foreground">
                  Next market
                </span>
                <span>{nextData.title}</span>
              </span>
              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          ) : (
            <span />
          )}
        </div>
      </nav>
    </PageShell>
  );
};

export default MarketPage;
