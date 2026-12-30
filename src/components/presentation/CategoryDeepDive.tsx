import { Link } from "react-router-dom";
import { BarChart3, Bot, Cpu, ShieldCheck, Sparkles, type LucideIcon } from "lucide-react";
import { PhoneDisclosure } from "@/components/PhoneDisclosure";
import { allCategories } from "@/data/marketData";
import { cagrPct, formatBillions, parseBillions } from "@/lib/marketSizing";

// ──────────────────────────────────────────────────────────────────────────
// Narrow vs. broad scope analysis + per-category deep dives.
// Ported verbatim from the retired SSR landing page (files/page-market-intelligence.php)
// to preserve its unique scope-arbitrage editorial + analyst source citations.
// ──────────────────────────────────────────────────────────────────────────

interface ScopeRow {
  cat: string;
  tam25: number;
  tam30: number;
  cagr: number;
  basis: string;
}

const sum = (rows: ScopeRow[], k: "tam25" | "tam30") => rows.reduce((s, r) => s + r[k], 0);

interface DeepDiveCategory {
  slug: string;
  title: string;
  /** Short name used in the scope tables and the "Explore" link. */
  short: string;
  scopeName: string;
  icon: LucideIcon;
  /** Broad cut, $B. The narrow cut always comes from the category data (tam2025 / tam2030 / cagr). */
  broad25: number;
  broad30: number;
  narrowBasis: string;
  broadBasis: string;
  scopeNote: string;
  description: string;
  keySignals: string[];
  sources: string;
}

const CATEGORIES: DeepDiveCategory[] = [
  {
    slug: "aiops",
    title: "AIOps & Observability Platforms",
    short: "AIOps",
    scopeName: "AIOps & Observability",
    icon: BarChart3,
    broad25: 46, broad30: 103,
    narrowBasis: "AIOps platforms + observability tools",
    broadBasis: "Same scope, with a wider observability estimate",
    scopeNote: "Both cuts add AIOps platforms (Grand View) to observability tools: APM, log management, tracing and infrastructure monitoring. Narrow uses MarketsandMarkets and Precedence Research for observability. Broad uses Research Nester, whose estimate is more than twice as large.",
    description: "The most contested category because analysts draw the boundary differently. For AIOps alone, Grand View Research has $17.8B in 2025 growing to $45.3B by 2033, and Mordor Intelligence has $18.95B in 2026 growing to $37.79B by 2031. For observability tools, MarketsandMarkets has $10.5B in 2025 growing to $20.7B by 2031, Precedence Research has $11.8B in 2025 growing to $49.6B by 2035, and Research Nester has $28.5B in 2025 growing to $172.1B by 2035. The gap comes from what each firm counts, and some AIOps tools appear in both groups.",
    keySignals: [
      "Security and observability are converging: Palo Alto Networks bought Chronosphere (Jan 2026), then Embrace for digital experience monitoring (Aug 2026)",
      "AI SRE startups are now unicorns: Resolve.AI ($1.5B, Apr 2026) and Traversal ($1B, Nov 2026)",
      "OpenTelemetry becoming the de facto collection standard, shifting TAM toward OTel-native platforms",
      "Incumbents are adding AI monitoring: LogicMonitor closed its Openlayer acquisition in Dec 2026",
    ],
    sources: "Grand View Research, MarketsandMarkets, Precedence Research, Research Nester, Mordor Intelligence",
  },
  {
    slug: "itom",
    title: "IT Service, Operations & Asset Management",
    short: "ITOM",
    scopeName: "ITSM · ITAM · FinOps",
    icon: Cpu,
    broad25: 43, broad30: 79,
    narrowBasis: "ITSM + ITOM + ITAM + Cloud FinOps, without monitoring",
    broadBasis: "Stable — same envelope (ITSM, ITOM, ITAM, FinOps) in both cuts",
    scopeNote: "Built from ITSM (~$13B), IT operations without monitoring (~$21B), ITAM (~$2B) and Cloud FinOps (~$14B). FinOps partly overlaps IT operations, so the 2025 total falls between $36B and $50B. We use the middle, $43B. APM and observability are counted in AIOps.",
    description: "The most stable and concentrated category. Mordor Intelligence sizes ITSM at $14.85B in 2026 growing to $31.71B by 2031 at 16.38% CAGR. It sizes ITOM at $36.3B in 2025 growing to $71.8B by 2031, but that figure includes AIOps and observability. ITAM reaches $3.01B by 2031 at 6.28% CAGR. ServiceNow held 45% of the ITSM applications market in 2025 (Apps Run The World). FinOps Foundation State of FinOps 2026 (1,192 respondents, $83B+ cloud spend) reports AI cost management at 98% of FinOps teams, up from 63% in 2025, with nine in ten now asked to manage SaaS spend, expanding FinOps from cloud to total technology value.",
    keySignals: [
      "ServiceNow keeps widening ITSM: Armis closed at $7.75B (Apr 2026), Moveworks folded into Otto (May 2026), a reported deal for Sweep (Sep 2026)",
      "Flexera, which bought Snow Software in 2024, is a Leader in Gartner's 2026 SaaS management report",
      "FinOps Foundation 2026: 98% of teams now manage AI spend",
      "ITAM + ITSM convergence: enterprises consolidating asset data into CMDB for AI-driven lifecycle decisions",
    ],
    sources: "Mordor Intelligence (ITSM, ITOM, ITAM and Cloud FinOps, 2026), FinOps Foundation State of FinOps 2026, Apps Run The World (Dec 2026), Gartner Market Guide: Hardware & Software Asset Management Tools (2026)",
  },
  {
    slug: "rpa",
    title: "Intelligent Automation & Process Intelligence",
    short: "Automation & PI",
    scopeName: "Automation & Process Intelligence",
    icon: Bot,
    broad25: 28, broad30: 84,
    narrowBasis: "Automation + process intelligence, including services",
    broadBasis: "Precedence Research's wider RPA estimate, including services",
    scopeNote: "Narrow = intelligent process automation (Grand View, over half of it services) + process intelligence (~$1.4B, Gartner-anchored). Broad = Precedence Research RPA incl. services, 2030 interpolated from its 2035 forecast.",
    description: "Automation is converging on process intelligence. Gartner sized process mining software at $1.1B in 2024 (+32%), with Celonis holding ~47% share, and in May 2026 replaced its Process Mining Magic Quadrant with a broader Process Intelligence one (Leaders: Celonis, SAP Signavio, Pega). The thesis: before agents can automate work safely they need a live map of how work actually runs. Celonis (Context Model), Skan AI and ARIS now pitch process data as the context layer for enterprise AI, while UiPath and Automation Anywhere reposition RPA as agent orchestration.",
    keySignals: [
      "Gartner's first MQ under the Process Intelligence name (May 2026): Celonis, SAP Signavio and Pega named Leaders",
      "Process/task mining repositioned as the context layer for AI agents (Celonis Context Model, Skan AI, ARIS)",
      "Consolidation: Salesforce bought Apromore; SAP owns Signavio; Microsoft folded Minit into Power Automate",
      "Rule-based RPA morphing into agentic orchestration (UiPath Maestro, Automation Anywhere)",
    ],
    sources: "Grand View Research (IPA, Dec 2026), Gartner (Process Mining market share Aug 2025; Process Intelligence MQ May 2026), Precedence Research",
  },
  {
    slug: "agentops",
    title: "Agentic AI for IT Operations",
    short: "AgentOps",
    scopeName: "Agentic AI for IT Ops",
    icon: Sparkles,
    broad25: 3.7, broad30: 24.5,
    narrowBasis: "AI agents for IT teams only",
    broadBasis: "All enterprise AI agents",
    scopeNote: "Narrow = agents built for IT work, rounded from the closest published estimates. Broad = agentic AI across all enterprise functions, from Grand View Research.",
    description: "The newest and fastest-growing category. Grand View sizes enterprise agentic AI across all functions at $2.6B in 2024, growing to $24.5B by 2030 at 46.2% CAGR. The IT slice is much smaller: DataM Intelligence puts AI agents for IT operations at $0.98B in 2025, and Menlo Ventures counts $0.7B spent on AI tools for IT operations that year. In a PwC survey of 300 US executives (May 2025), 88% said they plan to raise AI budgets because of agentic AI.",
    keySignals: [
      "Fastest-growing category at 32% CAGR (narrow) — did not exist as a named line item two years ago",
      "Narrow vs. broad spread is the widest (about 6x by 2030) — reflects whether you count just IT agents or all enterprise agents",
      "Vendor taxonomies will keep shifting through 2027 as category boundaries settle",
    ],
    sources: "Grand View Research, DataM Intelligence, Menlo Ventures, PwC",
  },
  {
    slug: "secops",
    title: "Security Operations (SecOps) Platform",
    short: "SecOps",
    scopeName: "SecOps Platform",
    icon: ShieldCheck,
    broad25: 28, broad30: 70,
    narrowBasis: "SIEM + SOAR + XDR, including services",
    broadBasis: "+ threat intelligence",
    scopeNote: "Narrow = SIEM + SOAR + XDR. Broad = adds threat intelligence. Vulnerability management is in neither. The threat intelligence figure includes some managed detection services.",
    description: "The scope question matters most here. In 2025, SIEM was $5.8B and SOAR $2.3B (Grand View Research), and XDR was $7.9B (MarketsandMarkets). Firms that size the whole market differ: Global Growth Insights has $34.6B in 2026 growing to $109.7B by 2036, and Business Research Insights has $31.0B in 2026 growing to $59.7B by 2035. The category is being re-segmented: SIEM, SOAR, EDR, XDR and UEBA are collapsing into unified platforms.",
    keySignals: [
      "SIEM, XDR and SOAR are collapsing into unified platforms",
      "AI SOC startups (Exaforce, Daylight, Simbian) compete in the narrow SIEM+SOAR+XDR cut; Cribl bought Radiant Security's AI SOC technology in Aug 2026",
      "Use narrow for AI SOC disruption thesis; broad for enterprise buyer budget framing",
      "CrowdStrike agreed to buy Zscaler for $43.9B (Nov 2026) — a combined $10B+ ARR platform, expected to close between August 2027 and January 2028",
    ],
    sources: "Grand View Research, MarketsandMarkets, Global Growth Insights, Business Research Insights",
  },
];

const narrowOf = (slug: string) => {
  const c = allCategories.find((x) => x.id === slug)!;
  return { tam25: parseBillions(c.tam2025 as string), tam30: parseBillions(c.tam2030), cagr: parseFloat(c.cagr) };
};

const NARROW: ScopeRow[] = CATEGORIES.map((c) => ({ cat: c.scopeName, ...narrowOf(c.slug), basis: c.narrowBasis }));

const BROAD: ScopeRow[] = CATEGORIES.map((c) => ({
  cat: c.scopeName,
  tam25: c.broad25,
  tam30: c.broad30,
  cagr: Math.round(cagrPct(c.broad25, c.broad30)),
  basis: c.broadBasis,
}));

const fmt = formatBillions;

function ScopeTable({ title, rows, headLast }: { title: string; rows: ScopeRow[]; headLast: string }) {
  return (
    <div>
      <h3 className="text-base font-semibold text-muted-foreground mt-8 mb-3">{title}</h3>
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-card text-muted-foreground">
              <th className="text-left font-medium px-2.5 sm:px-4 py-3">Category</th>
              <th className="text-right font-medium px-2.5 sm:px-4 py-3">2025 TAM</th>
              <th className="text-right font-medium px-2.5 sm:px-4 py-3">2030 TAM</th>
              <th className="text-right font-medium px-2.5 sm:px-4 py-3">CAGR</th>
              <th className="hidden sm:table-cell text-left font-medium px-4 py-3">{headLast}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.cat} className="border-t border-border">
                <td className="px-2.5 sm:px-4 py-3 text-foreground font-medium sm:whitespace-nowrap">{r.cat}</td>
                <td className="px-2.5 sm:px-4 py-3 text-right text-foreground">{fmt(r.tam25)}</td>
                <td className="px-2.5 sm:px-4 py-3 text-right text-foreground">{fmt(r.tam30)}</td>
                <td className="px-2.5 sm:px-4 py-3 text-right text-foreground">{Math.round(r.cagr)}%</td>
                <td className="hidden sm:table-cell px-4 py-3 text-left text-xs text-muted-foreground">{r.basis}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-border bg-card/50 font-semibold">
              <td className="px-2.5 sm:px-4 py-3 text-foreground">Combined</td>
              <td className="px-2.5 sm:px-4 py-3 text-right text-foreground">{fmt(sum(rows, "tam25"))}</td>
              <td className="px-2.5 sm:px-4 py-3 text-right text-foreground">{fmt(sum(rows, "tam30"))}</td>
              <td className="px-2.5 sm:px-4 py-3 text-right text-foreground">{Math.round(cagrPct(sum(rows, "tam25"), sum(rows, "tam30")))}%</td>
              <td className="hidden sm:table-cell px-4 py-3" />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

const CategoryDeepDive = () => {
  const arbitrageDelta = Math.round(sum(BROAD, "tam30") - sum(NARROW, "tam30"));

  return (
    <section id="deep-dive" className="py-14 sm:py-24 bg-background relative">
      <div className="container px-6 max-w-6xl">
        {/* ── Narrow vs. broad scope ── */}
        <div
          className="text-center mb-12"
        >
          <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl mb-4">Narrow vs. broad scope</h2>
          <p className="text-base sm:text-xl text-muted-foreground max-w-3xl mx-auto">
            Every TAM number in Autonomous IT Ops depends on where you draw the category boundary.
            We present both cuts so you can choose the right framing for your audience.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
          <div className="p-6 rounded-2xl bg-card border border-border">
            <p className="text-sm font-semibold text-primary mb-2">Narrow cut — when to use</p>
            <p className="text-muted-foreground">
              AI SOC disruption thesis, vendor competitive analysis, isolating the displaceable market.
              Leaves out neighbouring markets such as threat intelligence and general-purpose AI agents.
            </p>
          </div>
          <div className="p-6 rounded-2xl bg-card border border-border">
            <p className="text-sm font-semibold text-executive-purple mb-2">Broad cut — when to use</p>
            <p className="text-muted-foreground">
              Buyer-budget framing, CIO decks, platform consolidation narratives.
              Reflects how enterprises actually line-item spend across telemetry, security, and service management.
            </p>
          </div>
        </div>

        <ScopeTable title="Narrow scope" rows={NARROW} headLast="Scope basis" />
        <ScopeTable title="Broad scope (full envelope)" rows={BROAD} headLast="What changes" />

        {/* ── Category deep dives ── */}
        <div
          className="text-center mt-14 sm:mt-20 mb-8 sm:mb-12"
        >
          <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl mb-4">Category deep dives</h2>
          <p className="text-base sm:text-xl text-muted-foreground max-w-3xl mx-auto">
            Each category includes narrow and broad TAM, key market signals, and source citations.
          </p>
        </div>

        <div className="space-y-8">
          {CATEGORIES.map((cat) => {
            const narrow = narrowOf(cat.slug);
            const color = allCategories.find((c) => c.id === cat.slug)!.color;
            return (
            <article
              key={cat.slug}
              className="p-5 md:p-8 rounded-3xl bg-card border border-border hover:border-primary/30 transition-all"
            >
              <div className="flex items-center gap-3 mb-6">
                <span
                  aria-hidden
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
                  style={{ color, borderColor: color }}
                >
                  <cat.icon className="h-5 w-5" />
                </span>
                <h3 className="text-xl sm:text-2xl font-semibold text-foreground">{cat.title}</h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-4 mb-5 sm:mb-6">
                {[
                  { label: "Narrow 2025", value: fmt(narrow.tam25) },
                  { label: "Narrow 2030", value: fmt(narrow.tam30) },
                  { label: "Broad 2025", value: fmt(cat.broad25) },
                  { label: "Broad 2030", value: fmt(cat.broad30) },
                  { label: "CAGR (narrow)", value: `${Math.round(narrow.cagr)}%` },
                ].map((kpi) => (
                  <div key={kpi.label} className="rounded-xl bg-background border border-border px-3 py-3 text-center">
                    <p className="text-xs text-muted-foreground mb-1">{kpi.label}</p>
                    <p className="text-xl font-bold text-foreground">{kpi.value}</p>
                  </div>
                ))}
              </div>

              <PhoneDisclosure label="Read the details">
                <div className="rounded-xl bg-primary/5 border border-primary/20 px-4 py-3 text-sm text-muted-foreground mb-4">
                  {cat.scopeNote}
                </div>

                <p className="text-muted-foreground mb-5">{cat.description}</p>

                <h4 className="text-sm font-semibold text-primary mb-2">Key market signals</h4>
                <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground mb-5">
                  {cat.keySignals.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </PhoneDisclosure>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 md:mt-0">
                <p className="text-xs text-muted-foreground">Sources: {cat.sources}</p>
                <Link
                  to={`/market/${cat.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-accent transition-colors"
                >
                  Explore {cat.short} →
                </Link>
              </div>
            </article>
            );
          })}
        </div>

        {/* ── Scope arbitrage ── */}
        <div
          className="mt-14 sm:mt-20"
        >
          <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl mb-4">The scope arbitrage zone</h2>
          <p className="text-base sm:text-xl text-muted-foreground mb-6 max-w-3xl">
            The ~${arbitrageDelta}B delta between narrow and broad 2030 TAM is where category definitions
            are actively shifting.
          </p>
          <PhoneDisclosure label="Why the boundary matters">
            <div className="p-6 md:p-8 rounded-3xl bg-card border border-border">
              <h3 className="text-lg font-semibold text-foreground mb-3">Why scope cuts matter</h3>
              <p className="text-muted-foreground">
                Observability platforms are absorbing AIOps. SecOps is absorbing telemetry pipelines.
                Agentic AI is absorbing RPA. ITSM is extending into ITOM and AIOps via ServiceNow's AI Agent Orchestrator.
                The clean TAM charts are a 2024-era artifact — by 2027 the analyst houses will be forced to re-cut.
                Whichever platforms own "AI-native ITOM" and "unified SecOps" by 2027 capture both pools.
              </p>
            </div>
          </PhoneDisclosure>
        </div>

        {/* ── Methodology ── */}
        <div
          className="mt-16"
        >
          <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl mb-4">Methodology</h2>
          <PhoneDisclosure label="How we size each market">
            <div className="p-6 md:p-8 rounded-3xl bg-card border border-border">
              <h3 className="text-lg font-semibold text-foreground mb-3">Source triangulation</h3>
              <p className="text-muted-foreground">
                We size each category from published analyst estimates, and name the sources beside it. Where one
                firm covers our scope we use its figure. Where none does, we add the closest parts and allow for
                overlap, or take the middle of the range. Narrow and broad cuts draw the boundary differently, and
                they can use different publishers. Most published figures include related services.
                All figures are in USD. 2025 is the base year; 2030 is the projection year, and we calculate 2030
                when a publisher gives a different end year. Numbers are rounded and should be treated as
                order-of-magnitude guidance, not precision forecasts.
              </p>
            </div>
          </PhoneDisclosure>
        </div>
      </div>
    </section>
  );
};

export default CategoryDeepDive;
