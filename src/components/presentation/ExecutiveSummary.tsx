import { ComparisonChart } from "./MarketChart";
import { Lightbulb, Globe, Zap, Shield } from "lucide-react";
import { allCategories } from "@/data/marketData";
import type { MarketData } from "@/data/marketData";
import { parseBillions, formatBillions, cagrPct, topPrivateValuations } from "@/lib/marketSizing";

interface ExecutiveSummaryProps {
  markets?: Record<string, MarketData>;
}

function getChartValue(market: MarketData | undefined, year: string): number {
  const entry = market?.chartData?.find((c) => c.year === year);
  return entry?.value ?? 0;
}

// Static data is the fallback when no live `markets` prop is supplied — same
// source of truth as the live path, so the two can never drift apart.
const STATIC_MARKETS: Record<string, MarketData> = Object.fromEntries(
  allCategories.map((c) => [c.id, c])
);

const SLUGS = ["aiops", "itom", "rpa", "agentops", "secops"] as const;

const ExecutiveSummary = ({ markets }: ExecutiveSummaryProps) => {
  const source: Record<string, MarketData> =
    markets && Object.keys(markets).length > 0 ? markets : STATIC_MARKETS;

  const combined2025 = SLUGS.reduce((sum, s) => sum + parseBillions(source[s]?.tam2025 as string), 0);
  const combined2030 = SLUGS.reduce((sum, s) => sum + parseBillions(source[s]?.tam2030), 0);
  // Growth of the combined total — not a mean of the five category rates, which would let the
  // smallest (fastest-growing) market skew the headline.
  const combinedCAGR = cagrPct(combined2025, combined2030);

  const growthPct = combined2025 > 0
    ? Math.round(((combined2030 - combined2025) / combined2025) * 100)
    : 0;

  const comparisonData = ["2025", "2026", "2028", "2030"].map((year) => ({
    name: year,
    aiops:    getChartValue(source.aiops, year),
    itom:     getChartValue(source.itom, year),
    rpa:      getChartValue(source.rpa, year),
    agentops: getChartValue(source.agentops, year),
    secops:   getChartValue(source.secops, year),
  }));

  const tam2030Str = formatBillions(combined2030);

  const topValuations = topPrivateValuations(5)
    .map((v) => `${v.name} (${v.valuation})`)
    .join(", ");

  const keyInsights = [
    {
      icon: <Zap className="w-6 h-6" />,
      title: "AI-First Transformation",
      description: `GenAI is now standard across all five markets. Agentic AI is the fastest-growing segment at ${source.agentops?.cagr} CAGR. Gartner forecasts 70% of enterprises using agentic AI in IT infrastructure operations by 2029.`,
      color: "hsl(199 89% 48%)",
    },
    {
      icon: <Globe className="w-6 h-6" />,
      title: "Cloud Leads IT Service",
      description: "Cloud held about 60% of ITSM spending in 2025, and spending by small and mid-size firms is growing about 18% a year (Mordor Intelligence).",
      color: "hsl(262 83% 74%)",
    },
    {
      icon: <Shield className="w-6 h-6" />,
      title: "Autonomous IT Ops Convergence",
      description: `AIOps, ITOM, RPA, Agentic Ops, and SecOps are converging into unified self-healing platforms — the ${tam2030Str} Autonomous IT Ops stack by 2030.`,
      color: "hsl(142 71% 45%)",
    },
    {
      icon: <Lightbulb className="w-6 h-6" />,
      title: "Where Private Capital Sits",
      description: `Highest private valuations we track: ${topValuations}. M&A is moving too — CrowdStrike agreed in November 2026 to buy Zscaler for $43.9B.`,
      color: "hsl(38 92% 50%)",
    },
  ];

  return (
    <section className="py-14 sm:py-24 bg-background relative">
      <div className="container px-6">
        {/* Section Header */}
        <div
          className="text-center mb-8 sm:mb-16"
        >
          <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl mb-4">Executive Summary</h2>
          <p className="text-base sm:text-xl text-muted-foreground max-w-3xl mx-auto">
            The Autonomous IT Ops stack is converging — AIOps, ITOM, intelligent automation, Agentic Operations, and Security Ops are merging into unified, self-healing enterprise platforms.
          </p>
        </div>

        {/* Combined Market TAM */}
        <div
          className="bg-gradient-to-r from-primary/10 via-accent/10 to-executive-green/10 p-5 sm:p-8 rounded-3xl border border-border mb-8 sm:mb-12"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-3 gap-y-6 sm:gap-8 text-center">
            <div>
              <div className="text-sm text-muted-foreground mb-2">Combined TAM 2025</div>
              <div className="text-2xl sm:text-4xl font-bold text-foreground">{formatBillions(combined2025)}</div>
              <div className="text-xs text-muted-foreground mt-1">5 markets</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground mb-2">Combined TAM 2030</div>
              <div className="text-2xl sm:text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">{tam2030Str}</div>
              <div className="text-xs text-muted-foreground mt-1">projected</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground mb-2">Total Growth</div>
              <div className="text-2xl sm:text-4xl font-bold text-executive-green">+{growthPct}%</div>
              <div className="text-xs text-muted-foreground mt-1">2025–2030</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground mb-2">Combined CAGR</div>
              <div className="text-2xl sm:text-4xl font-bold text-executive-amber">{combinedCAGR.toFixed(1)}%</div>
              <div className="text-xs text-muted-foreground mt-1">2025–2030, all markets</div>
            </div>
          </div>
        </div>

        {/* Comparison Chart */}
        <div className="mb-8 sm:mb-12">
          <ComparisonChart data={comparisonData} />
        </div>

        {/* Key Insights */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {keyInsights.map((insight, index) => (
            <div
              key={insight.title}
              className="p-5 sm:p-6 rounded-2xl bg-card border border-border hover:border-primary/30 transition-all"
            >
              <div
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center mb-3 sm:mb-4"
                style={{ backgroundColor: `${insight.color}20`, color: insight.color }}
              >
                {insight.icon}
              </div>
              <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-2">{insight.title}</h3>
              <p className="text-sm sm:text-base text-muted-foreground">{insight.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ExecutiveSummary;
