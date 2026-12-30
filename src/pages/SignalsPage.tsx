import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageMeta } from "@/components/seo/PageMeta";
import { motion } from "framer-motion";
import { Radio, BarChart3, Cpu, Bot, Sparkles, ShieldCheck, TrendingUp, Search, X, User } from "lucide-react";
import { PageShell } from "@/components/layout/PageShell";
import { Surface } from "@/components/ui/surface";
import { Stat } from "@/components/ui/stat";
import { useMarketData } from "@/hooks/useMarketData";
import { TYPE_BADGE, TYPE_LABEL } from "@/lib/pricingHelpers";
import { LAST_UPDATED } from "@/data/lastUpdated";
import { cn } from "@/lib/utils";
import { buildSignals, formatSignalGroup, recentCutoff, type SignalEntry, type SignalType } from "@/lib/signals";

const SIGNAL_TYPE_CONFIG: Record<SignalType, { label: string; className: string }> = {
  acquisition: { label: "M&A",         className: "bg-orange-500/15 text-orange-400 border-orange-500/30" },
  funding:     { label: "Funding",      className: "bg-sky-500/15 text-sky-400 border-sky-500/30" },
  launch:      { label: "Launch",       className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  ipo:         { label: "IPO",          className: "bg-violet-500/15 text-violet-400 border-violet-500/30" },
  partnership: { label: "Partnership",  className: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
  update:      { label: "Update",       className: "bg-slate-500/15 text-slate-400 border-slate-500/30" },
};

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  aiops:    <BarChart3 className="w-3.5 h-3.5" />,
  itom:     <Cpu className="w-3.5 h-3.5" />,
  rpa:      <Bot className="w-3.5 h-3.5" />,
  agentops: <Sparkles className="w-3.5 h-3.5" />,
  secops:   <ShieldCheck className="w-3.5 h-3.5" />,
};

const FILTER_ITEMS = [
  { id: "all",      label: "All" },
  { id: "aiops",    label: "AIOps" },
  { id: "itom",     label: "ITOM" },
  { id: "rpa",      label: "Automation & PI" },
  { id: "agentops", label: "AgentOps" },
  { id: "secops",   label: "SecOps" },
];

const PAGE_SIZE = 40;

/** The month is already the heading: "Dec 2026: Raised $10M" → "Raised $10M". */
const withoutDate = (event: string) => event.replace(/^[A-Z][a-z]{2} \d{4}:\s*/, "");

/* ─── Main component ─────────────────────────────────────────────────────── */

const SignalsPage = () => {
  const [activeFilter, setActiveFilter]   = useState<string>("all");
  const [searchQuery, setSearchQuery]     = useState<string>("");
  const { data: liveData }                = useMarketData();
  const [showOlder, setShowOlder]         = useState(false);
  const [limit, setLimit]                 = useState(PAGE_SIZE);
  const navigate                          = useNavigate();

  const allSignals = useMemo(() => buildSignals(Object.values(liveData)), [liveData]);

  const cutoff = useMemo(() => recentCutoff(allSignals), [allSignals]);
  // Search always covers the full history; browsing defaults to the last 12 months.
  const includeOlder = showOlder || searchQuery.trim() !== "";
  const pool = useMemo(
    () => (includeOlder ? allSignals : allSignals.filter((s) => s.parsedDate >= cutoff)),
    [allSignals, includeOlder, cutoff]
  );
  const recentCount = useMemo(() => allSignals.filter((s) => s.parsedDate >= cutoff).length, [allSignals, cutoff]);
  const olderCount = allSignals.length - recentCount;

  const filtered = useMemo(() => {
    let results = activeFilter === "all"
      ? pool
      : pool.filter((s) => s.categoryId === activeFilter);

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      results = results.filter(
        (s) => s.vendorName.toLowerCase().includes(q) || s.event.toLowerCase().includes(q)
      );
    }
    return results;
  }, [activeFilter, searchQuery, pool]);

  // Group by month — "Undated" always last
  const grouped = useMemo(() => {
    const groups = new Map<string, { ts: number; items: SignalEntry[] }>();
    for (const s of filtered.slice(0, limit)) {
      const key = formatSignalGroup(s);
      if (!groups.has(key)) groups.set(key, { ts: s.parsedDate, items: [] });
      groups.get(key)!.items.push(s);
    }
    return Array.from(groups.entries())
      .map(([label, { ts, items }]) => ({ label, ts, items }))
      .sort((a, b) => {
        if (a.label === "Undated") return 1;
        if (b.label === "Undated") return -1;
        return b.ts - a.ts;
      });
  }, [filtered, limit]);

  // Month totals count every match, not only those on screen.
  const monthTotals = useMemo(() => {
    const totals = new Map<string, number>();
    for (const s of filtered) totals.set(formatSignalGroup(s), (totals.get(formatSignalGroup(s)) ?? 0) + 1);
    return totals;
  }, [filtered]);

  return (
    <PageShell dataDate={LAST_UPDATED} footerLogoId="signals-footer">
      <PageMeta
        title="Autonomous IT Market Signals"
        description="Weekly signals across AIOps, ITOM, RPA, Agentic Operations, and SecOps — acquisitions, funding rounds, product launches, and analyst updates."
        canonical="https://aienterpriseit.com/market-intelligence/signals"
      />
      <div>
        {/* ── Hero ───────────────────────────────────────────────────────── */}
        <section className="container px-6 pt-10 pb-8">
          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              Refreshed weekly
            </p>
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
              <div>
                <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                  Market Signals
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Recent moves, acquisitions, and funding rounds across the Autonomous IT Ops landscape.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Stat icon={<TrendingUp className="h-3.5 w-3.5" />} label="in the last 12 months" value={recentCount} />
                <Stat icon={<Radio className="h-3.5 w-3.5" />} label="categories" value="5" />
              </div>
            </div>

            {/* Search + Filter row */}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative max-w-sm flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setLimit(PAGE_SIZE); }}
                  placeholder="Search vendors or events…"
                  aria-label="Search vendors or events"
                  className="w-full rounded-full border border-border bg-card py-2 pl-9 pr-8 text-base sm:py-1.5 sm:text-xs text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {FILTER_ITEMS.map((f) => {
                  const count = f.id === "all"
                    ? pool.length
                    : pool.filter((s) => s.categoryId === f.id).length;
                  const active = activeFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => { setActiveFilter(f.id); setLimit(PAGE_SIZE); }}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                      )}
                    >
                      {f.label}
                      <span className="ml-1.5 tabular-nums opacity-80">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {searchQuery && (
              <p className="mt-3 text-xs text-muted-foreground">
                Showing <span className="font-semibold text-foreground">{filtered.length}</span> result{filtered.length !== 1 ? "s" : ""} for &ldquo;{searchQuery}&rdquo;
              </p>
            )}
          </motion.div>
        </section>

        {/* ── Timeline feed ─────────────────────────────────────────────── */}
        <section className="container px-6 pb-16">
          {grouped.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">No signals for this filter.</p>
          ) : (
            <div className="relative">
              {/* Continuous timeline rail */}
              <div
                aria-hidden
                className="absolute bottom-0 left-[6px] top-3 w-px bg-gradient-to-b from-border via-border/60 to-transparent sm:left-[7px]"
              />

              <div className="space-y-12">
                {grouped.map(({ label, items }, gi) => (
                  <motion.div
                    key={label}
                    initial={false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: gi * 0.04 }}
                    className="relative pl-8"
                  >
                    {/* Month dot */}
                    <span
                      aria-hidden
                      className="absolute left-0 top-1 flex h-3.5 w-3.5 items-center justify-center"
                    >
                      <span className="h-3.5 w-3.5 rounded-full border-2 border-primary bg-background" />
                    </span>

                    {/* Month header */}
                    <div className="mb-4 flex items-baseline gap-3">
                      <h2 className="font-display text-base font-semibold tracking-tight text-foreground">
                        {label}
                      </h2>
                      <span className="rounded-full border border-border bg-muted/30 px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
                        {monthTotals.get(label)} event{monthTotals.get(label) !== 1 ? "s" : ""}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {items.map((s, i) => {
                        const vendorLink = s.hasProfile
                          ? `/vendor/${s.categoryId}/${s.vendorSlug}`
                          : `/market/${s.categoryId}`;
                        const sig = SIGNAL_TYPE_CONFIG[s.signalType];
                        return (
                          <Surface
                            key={`${s.categoryId}/${s.vendorSlug}/${i}`}
                            variant="default"
                            padding="md"
                            interactive
                            onClick={() => navigate(vendorLink)}
                            className="group flex items-start gap-3 sm:gap-4"
                          >
                            <div
                              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
                              style={{
                                color: s.categoryColor,
                                borderColor: `${s.categoryColor}40`,
                                backgroundColor: `${s.categoryColor}12`,
                              }}
                            >
                              {CATEGORY_ICONS[s.categoryId] ?? <Radio className="h-3.5 w-3.5" />}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                                <Link
                                  to={vendorLink}
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-sm font-semibold text-foreground transition-colors hover:text-primary"
                                >
                                  {s.vendorName}
                                </Link>
                                <span className={cn("rounded-full border px-1.5 py-0.5 text-xs font-semibold", sig.className)}>
                                  {sig.label}
                                </span>
                                <span className={cn("hidden rounded-full border px-1.5 py-0.5 text-xs font-semibold sm:inline", TYPE_BADGE[s.type] ?? "")}>
                                  {TYPE_LABEL[s.type] ?? s.type}
                                </span>
                                <span
                                  className="hidden rounded-full border px-1.5 py-0.5 text-xs font-semibold sm:inline"
                                  style={{
                                    color: s.categoryColor,
                                    borderColor: `${s.categoryColor}40`,
                                    backgroundColor: `${s.categoryColor}15`,
                                  }}
                                >
                                  {s.categoryTitle}
                                </span>
                              </div>
                              <p className="text-sm leading-snug text-muted-foreground">{withoutDate(s.event)}</p>
                            </div>

                            {s.hasProfile && (
                              <div className="mt-0.5 hidden shrink-0 items-center gap-1 text-xs font-medium text-primary opacity-0 sm:flex transition-opacity group-hover:opacity-100">
                                <User className="h-3 w-3" />
                                Profile
                              </div>
                            )}
                          </Surface>
                        );
                      })}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
          {filtered.length > limit && (
            <button
              type="button"
              onClick={() => setLimit((n) => n + PAGE_SIZE)}
              className="mx-auto mt-10 flex items-center gap-2 rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Show {Math.min(PAGE_SIZE, filtered.length - limit)} more
              <span className="font-normal text-muted-foreground">({limit} of {filtered.length})</span>
            </button>
          )}
          {filtered.length <= limit && olderCount > 0 && !searchQuery.trim() && (
            <button
              type="button"
              aria-expanded={showOlder}
              onClick={() => setShowOlder((v) => !v)}
              className="mx-auto mt-12 flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {showOlder ? "Hide signals older than 12 months" : `Show ${olderCount} older signals`}
            </button>
          )}
        </section>
      </div>
    </PageShell>
  );
};

export default SignalsPage;
