import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import CategoryDeepDive from "@/components/presentation/CategoryDeepDive";
import ExecutiveSummary from "@/components/presentation/ExecutiveSummary";
import HeroSection from "@/components/presentation/HeroSection";
import SignalsTeaser from "@/components/presentation/SignalsTeaser";
import VendorComparisonMatrix from "@/components/presentation/VendorComparisonMatrix";
import { AdvisoryCTA } from "@/components/AdvisoryCTA";
import { PageShell } from "@/components/layout/PageShell";
import { shareImage } from "@/components/seo/PageMeta";
import { LAST_UPDATED } from "@/data/lastUpdated";
import { DATA_TERMS_URL } from "@/data/offers";
import { useMarketData } from "@/hooks/useMarketData";

/* Import sections directly, never with React.lazy. When one lazy section failed to load, the
   whole page became "Something went wrong", which Google recorded as a soft 404. The route
   itself is lazy (App.tsx): if that file fails, the prerendered page simply stays as it is. */

const Index = () => {
  const location = useLocation();
  const { data: markets, status, lastRefresh } = useMarketData();

  // Scroll to section when navigated here from another page
  useEffect(() => {
    const scrollTo = (location.state as { scrollTo?: string } | null)?.scrollTo;
    if (!scrollTo) return;
    const timer = setTimeout(() => {
      const el = document.getElementById(scrollTo);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }, 300);
    return () => clearTimeout(timer);
  }, [location.state]);

  const displayDate =
    status === "live" && lastRefresh
      ? new Date(lastRefresh).toLocaleDateString("en-US", { month: "long", year: "numeric" })
      : LAST_UPDATED;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "DataCatalog",
    "name": "Autonomous IT Market Intelligence",
    "description": "Analyst-grade coverage of AIOps, ITOM, RPA, Agentic Operations, and SecOps markets 2025–2030. 500+ vendors. Refreshed weekly.",
    "url": "https://aienterpriseit.com/market-intelligence/",
    "provider": { "@type": "Organization", "name": "AI Enterprise IT", "url": "https://aienterpriseit.com" },
    "creator": { "@type": "Organization", "name": "AI Enterprise IT", "url": "https://aienterpriseit.com" },
    "dataset": [
      {
        "@type": "Dataset",
        "name": "AIOps & Observability Market 2025–2030",
        "description": "Market sizing, CAGR projections, and vendor profiles for 100+ AIOps and observability vendors. TAM reaches $53B by 2030 at 13.6% CAGR.",
        "url": "https://aienterpriseit.com/market-intelligence/market/aiops",
        "creator": { "@type": "Organization", "name": "AI Enterprise IT", "url": "https://aienterpriseit.com" },
        "license": DATA_TERMS_URL,
      },
      {
        "@type": "Dataset",
        "name": "IT Service, Operations & Asset Management Market 2025–2030",
        "description": "Market sizing, CAGR projections, and vendor profiles for 100+ ITSM, ITAM, and Cloud FinOps vendors. TAM reaches $94B by 2030 at 13% CAGR.",
        "url": "https://aienterpriseit.com/market-intelligence/market/itom",
        "creator": { "@type": "Organization", "name": "AI Enterprise IT", "url": "https://aienterpriseit.com" },
        "license": DATA_TERMS_URL,
      },
      {
        "@type": "Dataset",
        "name": "Intelligent Automation & Process Intelligence Market 2025–2030",
        "description": "Market sizing, CAGR projections, and vendor profiles for 100 intelligent automation and process intelligence vendors (RPA, process & task mining, orchestration, document AI). TAM reaches $49.7B by 2030 at 25.4% CAGR.",
        "url": "https://aienterpriseit.com/market-intelligence/market/rpa",
        "creator": { "@type": "Organization", "name": "AI Enterprise IT", "url": "https://aienterpriseit.com" },
        "license": DATA_TERMS_URL,
      },
      {
        "@type": "Dataset",
        "name": "Agentic Operations Market 2025–2030",
        "description": "Market sizing, CAGR projections, and vendor profiles for 100+ agentic IT operations vendors. TAM reaches $8B by 2030 at 45% CAGR — the fastest-growing autonomous IT segment.",
        "url": "https://aienterpriseit.com/market-intelligence/market/agentops",
        "creator": { "@type": "Organization", "name": "AI Enterprise IT", "url": "https://aienterpriseit.com" },
        "license": DATA_TERMS_URL,
      },
      {
        "@type": "Dataset",
        "name": "Security Operations Market 2025–2030",
        "description": "Market sizing, CAGR projections, and vendor profiles for 100+ SecOps vendors including SIEM, SOAR, XDR, and threat intelligence. TAM reaches $54B by 2030 at 21% CAGR.",
        "url": "https://aienterpriseit.com/market-intelligence/market/secops",
        "creator": { "@type": "Organization", "name": "AI Enterprise IT", "url": "https://aienterpriseit.com" },
        "license": DATA_TERMS_URL,
      },
    ],
  };

  return (
    <PageShell noTopPadding dataDate={displayDate} isLive={status === "live"}>
      <Helmet>
        <title>Autonomous IT Market Intelligence 2025–2030 | AI Enterprise IT</title>
        <meta name="description" content="Compare 500+ vendors in AIOps, IT service management, automation, AI agents and security operations. Rankings, pricing, SWOT and weekly market news." />
        <link rel="canonical" href="https://aienterpriseit.com/market-intelligence/" />
        <meta property="og:title" content="Autonomous IT Market Intelligence 2025–2030 | AI Enterprise IT" />
        <meta property="og:description" content="Free analyst-grade coverage of the five pillars of the autonomous enterprise stack. AIOps, ITOM, RPA, AgentOps, SecOps. 500+ vendors. Weekly refresh." />
        <meta property="og:url" content="https://aienterpriseit.com/market-intelligence/" />
        <meta property="og:type" content="website" />
        <meta property="og:image" content={shareImage()} />
        <meta name="twitter:image" content={shareImage()} />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>
      <HeroSection markets={markets} dataDate={displayDate} />
      <SignalsTeaser />

      <div id="summary">
        <ExecutiveSummary markets={markets} />
      </div>
      <div id="comparison">
        <VendorComparisonMatrix />
      </div>
      <AdvisoryCTA variant="home" className="container px-6 py-12" />
      <CategoryDeepDive />
    </PageShell>
  );
};

export default Index;
