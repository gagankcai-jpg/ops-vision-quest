import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useIsMobile } from "@/hooks/use-mobile";
import { motion, AnimatePresence } from "framer-motion";
import {
  Filter,
  SortAsc,
  SortDesc,
  TrendingUp,
  DollarSign,
  Building2,
  BarChart3,
  Cpu,
  Bot,
  X,
  Search,
  Sparkles,
  ShieldCheck,
  GitCompare,
  ArrowUpRight,
  Map as MapIcon,
  TableProperties,
  Radio,
  Crown,
  Activity,
} from "lucide-react";
import { toVendorSlug } from "@/lib/vendorSlug";
import { profiledVendorKeys } from "@/data/profileKeys";
import {
  ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid,
  Tooltip as RTooltip, ResponsiveContainer, Cell, ReferenceLine, LabelList,
} from "recharts";
import { ClientOnly } from "vite-react-ssg";
import { Surface } from "@/components/ui/surface";
import { Stat } from "@/components/ui/stat";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { allCategories } from "@/data/marketData";

// ── Parsers ──────────────────────────────────────────────────────────────────
function parseMarketCapNum(s?: string): number {
  if (!s || s === "—" || s.startsWith("Pre-") || s.startsWith("Early") || s === "Open Source") return 0;
  const m = s.match(/\$(\d+(?:\.\d+)?)\s*([TBM])/i);
  if (!m) return 0;
  const v = parseFloat(m[1]);
  const u = m[2].toUpperCase();
  if (u === "T") return v * 1000;
  if (u === "M") return v / 1000;
  return v; // B
}

function parseRevenueNum(s?: string): number {
  if (!s || s === "—" || s.startsWith("Pre-") || s.startsWith("Early")) return 0;
  const m = s.match(/\$(\d+(?:\.\d+)?)\s*([TBM])/i);
  if (!m) return 0;
  const v = parseFloat(m[1]);
  const u = m[2].toUpperCase();
  if (u === "T") return v * 1000;
  if (u === "M") return v / 1000;
  return v;
}

function parseGrowthNum(s?: string): number {
  if (!s || s === "—") return 0;
  const m = s.match(/([+-]?\d+(?:\.\d+)?)/);
  return m ? parseFloat(m[1]) : 0;
}

const MONTHS: Record<string, number> = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
  Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
};

function parseEventDate(event?: string): number {
  if (!event) return 0;
  const m = event.match(/(\w{3})\s+(\d{4})/);
  if (!m || !(m[1] in MONTHS)) return 0;
  return new Date(+m[2], MONTHS[m[1]], 1).getTime();
}

// ── Category mappings ─────────────────────────────────────────────────────────
const CATEGORY_LABELS: Record<string, string> = {
  aiops: "AIOps",
  itom: "ITOM",
  rpa: "Automation",
  agentops: "AgentOps",
  secops: "SecOps",
};

const categoryColors: Record<string, string> = {
  "AIOps":    "hsl(199 89% 48%)",
  "ITOM":     "hsl(262 83% 74%)",
  "Automation": "hsl(142 71% 45%)",
  "AgentOps": "hsl(38 92% 50%)",
  "SecOps":   "hsl(346 85% 66%)",
};

const categoryIcons: Record<string, typeof BarChart3> = {
  "AIOps":    BarChart3,
  "ITOM":     Cpu,
  "Automation": Bot,
  "AgentOps": Sparkles,
  "SecOps":   ShieldCheck,
};

// ── Build derived vendor rows from allCategories ──────────────────────────────
type VendorRow = {
  name: string;
  type: string;
  marketCap?: string;
  revenue?: string;
  growth?: string;
  highlight?: string;
  description: string;
  recentEvent?: string;
  recentEventTs: number;
  categoryId: string;
  categoryLabel: string;
  color: string;
  marketCapNum: number;
  revenueNum: number;
  growthNum: number;
};

const allVendorRows: VendorRow[] = allCategories.flatMap((cat) => {
  const label = CATEGORY_LABELS[cat.id] ?? cat.id;
  const toRow = (v: { name: string; type: string; marketCap?: string; revenue?: string; growth?: string; highlight?: string; description: string; recentEvent?: string }): VendorRow => ({
    name: v.name,
    type: v.type,
    marketCap: v.marketCap,
    revenue: v.revenue,
    growth: v.growth,
    highlight: v.highlight,
    description: v.description,
    recentEvent: v.recentEvent,
    recentEventTs: parseEventDate(v.recentEvent),
    categoryId: cat.id,
    categoryLabel: label,
    color: cat.color,
    marketCapNum: parseMarketCapNum(v.marketCap),
    revenueNum: parseRevenueNum(v.revenue),
    growthNum: parseGrowthNum(v.growth),
  });
  return [
    ...((cat.vendors ?? []) as Parameters<typeof toRow>[0][]).map(toRow),
    ...((cat.startups ?? []) as Parameters<typeof toRow>[0][]).map(toRow),
  ];
});

const ALL_CATEGORIES = ["AIOps", "ITOM", "Automation", "AgentOps", "SecOps"];
const ALL_TYPES = ["leader", "challenger", "niche", "startup", "emerging"];

// Growth-filter bounds derived from the data — must span negatives (e.g. OpenText -10%)
// and hypergrowth startups (>100%, up to +500%). A fixed [0,100] range excluded ~59 vendors
// AND made them unreachable (the slider couldn't reach below 0 or above 100).
const GROWTH_MIN = Math.min(0, ...allVendorRows.map((v) => v.growthNum));
const GROWTH_MAX = Math.max(100, ...allVendorRows.map((v) => v.growthNum));

// Growth (y) axis: log-compress like the revenue (x) axis. Plotted on a linear axis as
// log10(growth+1) so a few hypergrowth (+200–500%) outliers don't pancake the 0–60% bulk
// against the baseline; the densest low-growth band gets the most vertical room. The tick
// formatter inverts it back to "+N%". (g≤0 floors to 0 → bottom of the axis.)
const gToY = (g: number) => Math.log10(Math.max(0, g) + 1);
const GROWTH_TICKS = [0, 25, 50, 100, 200, 500];

/** Profile page, or the vendor's market page in the (unexpected) case it has no profile yet. */
function vendorPath(v: Pick<VendorRow, "categoryId" | "name">): string {
  const slug = toVendorSlug(v.name);
  return profiledVendorKeys.has(`${v.categoryId}/${slug}`) ? `/vendor/${v.categoryId}/${slug}` : `/market/${v.categoryId}`;
}

type SortField = "name" | "marketCap" | "revenue" | "growthRate";
type SortDirection = "asc" | "desc";

/* ── Helpers ──────────────────────────────────────────────────────────── */

function formatSignalDate(ts: number): string {
  if (!ts) return "—";
  const d = new Date(ts);
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function formatBubbleRevenue(v: number): string {
  if (v >= 1) return `$${v.toFixed(1)}B`;
  return `$${(v * 1000).toFixed(0)}M`;
}

function formatBubbleMarketCap(v: number): string {
  if (v >= 1000) return `$${(v / 1000).toFixed(1)}T`;
  if (v >= 1) return `$${v.toFixed(1)}B`;
  return `$${(v * 1000).toFixed(0)}M`;
}

/* ── Market Map (bubble plot) ─────────────────────────────────────────── */

interface MarketMapPoint extends VendorRow {
  // ScatterChart needs numeric fields under known keys
  x: number;
  y: number;
  z: number;
  /** true when revenue and/or growth was imputed (not disclosed) → render as an approximate position */
  approx?: boolean;
  approxNote?: string;
}

function MarketMapTooltip({ active, payload }: { active?: boolean; payload?: { payload: MarketMapPoint }[] }) {
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-lg border border-border bg-popover p-3 text-xs shadow-lg">
      <div className="mb-1 flex items-center gap-2">
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: categoryColors[p.categoryLabel] }}
        />
        <span className="font-semibold text-foreground">{p.name}</span>
      </div>
      <div className="space-y-0.5 text-muted-foreground">
        <div>{p.categoryLabel} · <span className="capitalize">{p.type}</span></div>
        <div>Revenue: <span className="text-foreground tabular-nums">{p.revenue ?? "—"}</span></div>
        <div>Growth: <span className="text-foreground tabular-nums">{p.growth ?? "—"}</span></div>
        <div>Mkt Cap: <span className="text-foreground tabular-nums">{p.marketCap ?? "—"}{p.marketCapNum === 0 ? " · size est. from revenue" : ""}</span></div>
      </div>
      {p.approx && p.approxNote && (
        <p className="mt-2 text-[11px] italic text-amber-400/80">{p.approxNote}</p>
      )}
      <p className="mt-2 border-t border-border pt-2 text-[11px] uppercase tracking-wider text-primary">
        Click to open profile
      </p>
    </div>
  );
}

/* Custom dot renderer — gives leaders a stronger ring; renders clickable circle.
   Bubble radius capped at 14 (9 on mobile via `compact`) so a few mega-cap names don't
   dominate the plot — on a ~390px canvas the desktop sizes overlap into a single blob.
   Leaders keep the largest minimum so important vendors are always visible. */
const MapDot = (props: { cx?: number; cy?: number; payload?: MarketMapPoint; fill?: string; compact?: boolean }) => {
  const { cx, cy, payload, fill, compact } = props;
  if (cx == null || cy == null || !payload) return null;
  const isLeader = payload.type === "leader";
  const isChallenger = payload.type === "challenger";
  const approx = !!payload.approx;
  const minR = (isLeader ? 5.5 : isChallenger ? 4.5 : 3.5) * (compact ? 0.75 : 1);
  const r = Math.max(minR, Math.min(compact ? 9 : 14, Math.sqrt(payload.z) * (compact ? 1.5 : 2.2)));
  return (
    <g style={{ cursor: "pointer" }}>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={fill}
        fillOpacity={approx ? 0.12 : isLeader ? 0.7 : 0.4}
        stroke={fill}
        strokeWidth={isLeader ? 1.5 : 0.75}
        strokeOpacity={approx ? 0.7 : isLeader ? 1 : 0.5}
        strokeDasharray={approx ? "3 2" : undefined}
      />
    </g>
  );
};

type ShowMode = "leaders" | "top50" | "all";

function MarketMap({
  data, totalCount, notPlotted, medians, navigate, selectedCategories, onToggleCategory,
}: {
  data: VendorRow[];
  totalCount: number;
  notPlotted: number;
  medians: { x: number; y: number };
  navigate: ReturnType<typeof useNavigate>;
  selectedCategories: string[];
  onToggleCategory: (cat: string) => void;
}) {
  const [showMode, setShowMode] = useState<ShowMode>("top50");
  const isMobile = useIsMobile();

  /* Apply show-mode declutter on top of upstream filters */
  const { visiblePoints, xDomainMin, xMax } = (() => {
    let rows = data;
    if (showMode === "leaders") {
      rows = data.filter((v) => v.type === "leader");
    } else if (showMode === "top50") {
      // Rank by whatever scale signal exists (revenue, else market-cap proxy) so growth-only
      // platform leaders aren't all sorted to the bottom and cut from the Top 50.
      rows = [...data]
        .sort((a, b) => (b.revenueNum || b.marketCapNum) - (a.revenueNum || a.marketCapNum))
        .slice(0, 50);
    }
    const realGro = rows.map((v) => v.growthNum).filter((g) => g > 0).sort((a, b) => a - b);
    const medGro = realGro.length ? realGro[Math.floor(realGro.length / 2)] : 20;

    // x placement (axis is LINEAR over log10 units — recharts ignores `ticks` on scale="log"):
    //  • disclosed revenue → log10(revenue)
    //  • undisclosed revenue but known market cap / valuation → log10(cap ÷ 8), the inverse of
    //    the z = revenue × 8 valuation proxy, so those vendors land at a plausible scale
    //    instead of piling into one fixed lane
    //  • neither metric → a compact "undisclosed" band just left of the real data, jittered by
    //    index (deterministic — SSG-safe) so entries never stack into a single pole
    const CAP_TO_REV = 1 / 8;
    const revLogs = rows.filter((v) => v.revenueNum > 0).map((v) => Math.log10(v.revenueNum));
    const revHi = revLogs.length ? Math.max(...revLogs) : 1;
    // Clamp the proxy to just past the largest DISCLOSED revenue — a $3T parent cap would
    // otherwise place its division decades beyond every real data point and stretch the axis.
    // Clamped entries (trillion-cap platform divisions) get a small index jitter spreading
    // LEFT into the chart so they don't restack into a pole at the right edge.
    const proxyX = (cap: number, i: number) => {
      const raw = Math.log10(cap * CAP_TO_REV);
      return raw <= revHi + 0.08 ? raw : revHi + 0.08 - (i % 4) * 0.07;
    };
    const realXs = rows
      .filter((v) => v.revenueNum > 0 || v.marketCapNum > 0)
      .map((v, i) => (v.revenueNum > 0 ? Math.log10(v.revenueNum) : proxyX(v.marketCapNum, i)));
    const xLo = realXs.length ? Math.min(...realXs) : -2;
    const xHi = realXs.length ? Math.max(...realXs) : 1;
    const gutterX = xLo - 0.45;

    // Growth strings are coarse (+60/+80/+100%), so identical values stack into horizontal
    // bands. Spread repeats deterministically by occurrence count, capped at ±2.4% — the
    // tooltip always shows the true disclosed string.
    const seenGrowth = new Map<number, number>();

    const pts: MarketMapPoint[] = rows.map((v, i) => {
      const hasRev = v.revenueNum > 0;
      const hasCap = v.marketCapNum > 0;
      const hasGro = v.growthNum > 0;
      const approx = !hasRev || !hasGro;
      const note = !hasRev
        ? (hasCap
          ? "Revenue not disclosed — position estimated from market cap / valuation"
          : "Revenue not disclosed — shown in the left undisclosed band")
        : "Growth not disclosed — vertical position approximate";
      const x = hasRev
        ? Math.log10(v.revenueNum)
        : hasCap
          ? proxyX(v.marketCapNum, i)
          : gutterX + ((i % 5) - 2) * 0.07;
      const gy = hasGro ? v.growthNum : medGro;
      const seen = seenGrowth.get(gy) ?? 0;
      seenGrowth.set(gy, seen + 1);
      const wiggle = seen === 0 ? 0 : (seen % 2 === 1 ? 1 : -1) * Math.min(Math.ceil(seen / 2) * 0.8, 2.4);
      return {
        ...v,
        x,
        y: gToY(Math.max(0.5, gy + wiggle)),
        // Use actual market cap if parseable; fall back to revenue × 8 as a valuation proxy
        // (typical SaaS/enterprise multiple) so bubble size is always meaningful.
        z: Math.max(v.marketCapNum > 0 ? v.marketCapNum : v.revenueNum * 8, 0.01),
        approx,
        approxNote: approx ? note : undefined,
      };
    });
    return {
      visiblePoints: pts,
      xDomainMin: gutterX - 0.25,
      xMax: Math.max(xHi, gutterX + 0.5),
    };
  })();

  const visibleMedians = (() => {
    if (visiblePoints.length === 0) return medians;
    // Median over DISCLOSED values only (ignore imputed zeros) so the quadrant lines
    // reflect the real distribution, not the left/baseline imputation lanes.
    const xs = visiblePoints.map((v) => v.revenueNum).filter((n) => n > 0).sort((a, b) => a - b);
    const ys = visiblePoints.map((v) => v.growthNum).filter((n) => n > 0).sort((a, b) => a - b);
    // x median is expressed in the same log10 units as the plotted points.
    return {
      x: xs.length ? Math.log10(xs[Math.floor(xs.length / 2)]) : (medians.x > 0 ? Math.log10(medians.x) : 0),
      y: gToY(ys.length ? ys[Math.floor(ys.length / 2)] : medians.y),
    };
  })();

  /* Labels: the largest (by bubble size) DISCLOSED vendor in each occupied quadrant —
     spatially spread by construction — then a greedy data-space pass drops any pair
     still close enough to collide near the median lines. */
  const labeledTop = (() => {
    const pool = visiblePoints.filter((p) => !p.approx);
    const source = pool.length >= 2 ? pool : visiblePoints;
    const byQuadrant = new Map<string, MarketMapPoint>();
    for (const p of [...source].sort((a, b) => b.z - a.z)) {
      const k = `${p.x >= visibleMedians.x ? "R" : "L"}${p.y >= visibleMedians.y ? "T" : "B"}`;
      if (!byQuadrant.has(k)) byQuadrant.set(k, p);
    }
    const xSpan = Math.max(xMax - xDomainMin, 0.001);
    const kept: MarketMapPoint[] = [];
    for (const p of [...byQuadrant.values()].sort((a, b) => b.z - a.z)) {
      if (kept.every((q) => Math.abs(q.x - p.x) / xSpan > 0.18 || Math.abs(q.y - p.y) > 0.3)) kept.push(p);
    }
    return kept;
  })();

  const handleClick = (point: MarketMapPoint) => {
    navigate(vendorPath(point));
  };

  const tokens = {
    grid: "hsl(217 24% 22% / 0.4)",
    axis: "hsl(215 20% 80%)",
    tick: "hsl(217 24% 30%)",
    median: "hsl(215 20% 70% / 0.45)",
    label: "hsl(210 40% 98%)",
    labelHalo: "hsl(222 47% 7%)",
  };

  /* Custom label renderer — adds a dark halo behind text + offsets to avoid bubble overlap.
     Used via LabelList content prop. recharts passes (x, y, value, index, ...) per element.
     `index` maps into `labeledTop`, so the data-space position drives edge-aware anchoring:
     points in the right 40% of the domain anchor "end" (text extends left, never clips the
     right edge); points near the top of the plot drop the label BELOW the bubble. */
  const renderTopLabel = (labelProps: { x?: number | string; y?: number | string; value?: string | number; index?: number }) => {
    const { x: rawX, y: rawY, value, index = 0 } = labelProps;
    const x = typeof rawX === "number" ? rawX : parseFloat(rawX ?? "");
    const y = typeof rawY === "number" ? rawY : parseFloat(rawY ?? "");
    if (!isFinite(x) || !isFinite(y) || !value) return <g key={`empty-${index}`} />;
    const point = labeledTop[index];
    const frac = point ? (point.x - xDomainMin) / Math.max(xMax - xDomainMin, 0.001) : 0.5;
    const anchor: "start" | "end" = frac > 0.6 ? "end" : "start";
    const offsetX = anchor === "end" ? -12 : 12;
    const nearTop = y < 48;
    const offsetY = nearTop ? 28 : index % 2 === 0 ? -24 : -38;
    return (
      <g pointerEvents="none" key={`label-${index}`}>
        {/* connector line */}
        <line
          x1={x}
          y1={nearTop ? y + 6 : y - 6}
          x2={x + offsetX}
          y2={y + offsetY + (nearTop ? -10 : 4)}
          stroke={tokens.label}
          strokeOpacity={0.5}
          strokeDasharray="2 2"
        />
        {/* halo */}
        <text
          x={x + offsetX}
          y={y + offsetY}
          textAnchor={anchor}
          fontSize={11}
          fontWeight={700}
          stroke={tokens.labelHalo}
          strokeWidth={4}
          strokeLinejoin="round"
          paintOrder="stroke"
          fill={tokens.label}
        >
          {String(value)}
        </text>
      </g>
    );
  };

  return (
    <Surface variant="default" padding="lg">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-semibold tracking-tight text-foreground sm:text-lg">
            Market map
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Revenue (x) × growth (y), bubble size = market cap. Click a bubble for the full profile.
          </p>
        </div>

        {/* Show-mode toggle (declutter the chart) */}
        <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-card p-0.5 text-[11px]">
          {([
            { id: "leaders", label: "Leaders" },
            { id: "top50",   label: "Top 50" },
            { id: "all",     label: "All" },
          ] as const).map((opt) => (
            <button
              key={opt.id}
              onClick={() => setShowMode(opt.id)}
              className={cn(
                "rounded-md px-2 py-1 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                showMode === opt.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
              aria-pressed={showMode === opt.id}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category legend — separate row so labels never collide with chart content */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
        <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Filter map
        </span>
        {Object.entries(categoryColors).map(([cat, color]) => {
          const active = selectedCategories.includes(cat);
          return (
            <button
              key={cat}
              onClick={() => onToggleCategory(cat)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-border/60 bg-card text-foreground"
                  : "border-dashed border-border/40 bg-transparent text-muted-foreground hover:text-muted-foreground"
              )}
              aria-pressed={active}
              title={active ? `Hide ${cat}` : `Show only ${cat}`}
            >
              <span
                className={cn("h-2 w-2 rounded-full transition-opacity", active ? "opacity-100" : "opacity-25")}
                style={{ backgroundColor: color }}
              />
              {cat}
            </button>
          );
        })}
      </div>

      {visiblePoints.length === 0 ? (
        <div className="flex h-[440px] items-center justify-center text-sm text-muted-foreground">
          No vendors with both revenue and growth in the current filter.
        </div>
      ) : (
        <div className="relative h-[500px] w-full">
          <ClientOnly fallback={<div className="h-full w-full" />}>
          {() => (
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 32, right: 36, bottom: 56, left: 56 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={tokens.grid} />
              <XAxis
                type="number"
                dataKey="x"
                name="Revenue"
                /* x is pre-log10'd onto a LINEAR axis. A numeric min with the "dataMax" KEYWORD
                   max (not a fully-numeric domain) is what lets recharts run its nice-tick
                   generator instead of emitting one tick per scatter point. No tickCount/ticks/
                   interval — same as the Y-axis. The min derives from the visible data (gutter
                   edge) so e.g. Leaders mode fills the canvas instead of wasting the left half. */
                domain={[xDomainMin, "dataMax"]}
                tickFormatter={(v: number) => formatBubbleRevenue(Math.pow(10, v))}
                stroke={tokens.axis}
                tick={{ fontSize: 11 }}
                axisLine={{ stroke: tokens.tick }}
                tickLine={false}
                label={{ value: "Revenue (log)", position: "insideBottom", offset: -36, fill: tokens.axis, fontSize: 10, fontWeight: 600 }}
              />
              <YAxis
                type="number"
                dataKey="y"
                name="Growth"
                domain={[0, "dataMax"]}
                ticks={GROWTH_TICKS.map(gToY)}
                tickFormatter={(v: number) => `+${Math.round(Math.pow(10, v) - 1)}%`}
                stroke={tokens.axis}
                tick={{ fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={56}
                label={{ value: "Growth YoY", angle: -90, position: "insideLeft", offset: 8, fill: tokens.axis, fontSize: 10, fontWeight: 600 }}
              />
              <ZAxis type="number" dataKey="z" range={[40, 600]} name="Market cap" />

              {/* Quadrant guides */}
              <ReferenceLine x={visibleMedians.x} stroke={tokens.median} strokeDasharray="4 4" />
              <ReferenceLine y={visibleMedians.y} stroke={tokens.median} strokeDasharray="4 4" />

              <RTooltip
                cursor={{ strokeDasharray: "3 3" }}
                content={<MarketMapTooltip />}
              />

              <Scatter
                data={visiblePoints}
                /* compact dots below the md breakpoint; animation off — recharts animating
                   350+ SVG nodes on every mode/filter switch is the main interaction jank */
                shape={((props: Record<string, unknown>) => (
                  <MapDot {...(props as object)} compact={isMobile} />
                )) as unknown as React.ComponentType<unknown>}
                isAnimationActive={false}
                onClick={(p) => handleClick(p as unknown as MarketMapPoint)}
              >
                {visiblePoints.map((p, i) => (
                  <Cell key={`cell-${i}`} fill={categoryColors[p.categoryLabel]} />
                ))}
              </Scatter>

              {/* Per-quadrant labeled vendors with custom halo + connector to bubble */}
              <Scatter
                data={labeledTop}
                shape={() => <g />}
                isAnimationActive={false}
              >
                <LabelList dataKey="name" content={renderTopLabel as never} />
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
          )}
          </ClientOnly>

          {/* Quadrant labels — diagonal corners, positioned inside the plot area clear of
              the axis tick rows (bottom-left previously collided with the first x tick) */}
          <div className="pointer-events-none absolute right-10 top-1 hidden items-center text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground sm:flex">
            High growth · Large scale ↗
          </div>
          <div className="pointer-events-none absolute bottom-24 left-32 hidden items-center text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground sm:flex">
            ↙ Slowing · Smaller
          </div>
        </div>
      )}

      {/* Footer: bubble-size legend + plot count */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[11px] text-muted-foreground">
        <span className="inline-flex flex-wrap items-center gap-3">
          <span className="font-medium uppercase tracking-wider text-muted-foreground">Bubble size</span>
          <span className="text-[11px] text-muted-foreground">(mkt cap · est. from revenue if undisclosed)</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="block h-1.5 w-1.5 rounded-full bg-muted-foreground/70" />
            <span className="tabular-nums">$1B</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="block h-2.5 w-2.5 rounded-full bg-muted-foreground/70" />
            <span className="tabular-nums">$10B</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="block h-4 w-4 rounded-full bg-muted-foreground/70" />
            <span className="tabular-nums">$100B+</span>
          </span>
          <span className="ml-2 inline-flex items-center gap-1.5">
            <span className="block h-2 w-2 rounded-full border border-foreground bg-foreground/40" />
            Leader (brighter ring)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="block h-2.5 w-2.5 rounded-full border border-dashed border-muted-foreground/70 bg-transparent" />
            Dashed = position estimated (rev/growth not disclosed)
          </span>
        </span>
        <span>
          <span className="font-semibold tabular-nums text-foreground">{visiblePoints.length}</span> shown of{" "}
          <span className="tabular-nums">{totalCount - notPlotted}</span> plottable
          {notPlotted > 0 && (
            <>
              {" · "}
              <span className="tabular-nums text-muted-foreground" title="Vendors with no disclosed revenue or growth — not enough data to place on the map">
                {notPlotted} lack rev/growth data
              </span>
            </>
          )}
          {" · "}
          <span className="tabular-nums">{totalCount}</span> in filter
        </span>
      </div>
    </Surface>
  );
}

/* ── Leaderboard card ─────────────────────────────────────────────────── */

function LeaderboardCard({
  title, icon, rows, valueFor, subtitleFor, navigate, max = 4,
}: {
  title: string;
  icon: React.ReactNode;
  rows: VendorRow[];
  valueFor: (v: VendorRow) => string;
  subtitleFor?: (v: VendorRow) => string | undefined;
  navigate: ReturnType<typeof useNavigate>;
  max?: number;
}) {
  const visible = rows.slice(0, max);
  return (
    <Surface variant="default" padding="sm">
      <div className="mb-2 flex items-center gap-1.5 px-1">
        {icon}
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
      </div>
      {visible.length === 0 ? (
        <p className="py-3 text-center text-xs text-muted-foreground">No data in current filter.</p>
      ) : (
        <ol className="space-y-0.5">
          {visible.map((v, i) => {
            const subtitle = subtitleFor?.(v);
            return (
              <li key={`${v.categoryId}/${v.name}`}>
                <button
                  onClick={() => navigate(vendorPath(v))}
                  className="group flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="w-3 shrink-0 text-[11px] font-mono font-semibold tabular-nums text-muted-foreground">
                    {i + 1}
                  </span>
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: categoryColors[v.categoryLabel] }}
                  />
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-foreground transition-colors group-hover:text-primary">
                      {v.name}
                    </span>
                    {subtitle && (
                      <span className="block truncate text-[11px] text-muted-foreground/80">
                        {subtitle}
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold tabular-nums text-foreground">
                    {valueFor(v)}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </Surface>
  );
}

const VendorComparisonMatrix = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(ALL_CATEGORIES);
  const [selectedTypes, setSelectedTypes] = useState<string[]>(ALL_TYPES);
  const [sortField, setSortField] = useState<SortField>("marketCap");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [marketCapRange, setMarketCapRange] = useState([0, 100]);
  const [revenueRange, setRevenueRange] = useState([0, 100]);
  const [growthRateRange, setGrowthRateRange] = useState([GROWTH_MIN, GROWTH_MAX]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"map" | "table">("map");

  const maxMarketCap = 3200;
  const maxRevenue = 65;
  const maxGrowth = 250;

  const normalizeValue = (value: number, max: number) => (Math.log10(value + 1) / Math.log10(max + 1)) * 100;
  const denormalizeValue = (normalized: number, max: number) => Math.pow(10, (normalized / 100) * Math.log10(max + 1)) - 1;

  const filteredAndSortedVendors = useMemo(() => {
    return allVendorRows
      .filter((vendor) => {
        if (searchQuery && !vendor.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
        if (!selectedCategories.includes(vendor.categoryLabel)) return false;
        if (!selectedTypes.includes(vendor.type)) return false;
        const normalizedMC = normalizeValue(vendor.marketCapNum, maxMarketCap);
        if (normalizedMC < marketCapRange[0] || normalizedMC > marketCapRange[1]) return false;
        const normalizedRev = normalizeValue(vendor.revenueNum, maxRevenue);
        if (normalizedRev < revenueRange[0] || normalizedRev > revenueRange[1]) return false;
        if (vendor.growthNum < growthRateRange[0] || vendor.growthNum > growthRateRange[1]) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortField === "name") {
          return sortDirection === "asc"
            ? a.name.localeCompare(b.name)
            : b.name.localeCompare(a.name);
        }
        if (sortField === "marketCap") {
          return sortDirection === "asc" ? a.marketCapNum - b.marketCapNum : b.marketCapNum - a.marketCapNum;
        }
        if (sortField === "revenue") {
          return sortDirection === "asc" ? a.revenueNum - b.revenueNum : b.revenueNum - a.revenueNum;
        }
        if (sortField === "growthRate") {
          return sortDirection === "asc" ? a.growthNum - b.growthNum : b.growthNum - a.growthNum;
        }
        return 0;
      });
  }, [searchQuery, selectedCategories, selectedTypes, sortField, sortDirection, marketCapRange, revenueRange, growthRateRange]);

  /* ── Aggregate stats over the filtered set ─────────────────────────── */
  const aggregateStats = useMemo(() => {
    const total = filteredAndSortedVendors.length;
    const leaders = filteredAndSortedVendors.filter((v) => v.type === "leader").length;
    const withGrowth = filteredAndSortedVendors.filter((v) => v.growthNum > 0);
    const avgGrowth = withGrowth.length > 0
      ? withGrowth.reduce((s, v) => s + v.growthNum, 0) / withGrowth.length
      : 0;
    const sixMonthsAgo = Date.now() - 1000 * 60 * 60 * 24 * 30 * 6;
    const recentSignals = filteredAndSortedVendors.filter((v) => v.recentEventTs >= sixMonthsAgo).length;
    return { total, leaders, avgGrowth, recentSignals };
  }, [filteredAndSortedVendors]);

  /* ── Top movers leaderboards (filtered) ────────────────────────────── */
  const topByGrowth = useMemo(
    () => filteredAndSortedVendors.filter((v) => v.growthNum > 0)
      .sort((a, b) => b.growthNum - a.growthNum)
      .slice(0, 5),
    [filteredAndSortedVendors]
  );

  const topByRevenue = useMemo(
    () => filteredAndSortedVendors.filter((v) => v.revenueNum > 0)
      .sort((a, b) => b.revenueNum - a.revenueNum)
      .slice(0, 5),
    [filteredAndSortedVendors]
  );

  const topBySignals = useMemo(
    () => filteredAndSortedVendors.filter((v) => v.recentEventTs > 0)
      .sort((a, b) => b.recentEventTs - a.recentEventTs)
      .slice(0, 5),
    [filteredAndSortedVendors]
  );

  /* ── Map data: vendors with at least one of revenue / growth ───────────
     (the missing axis is imputed + marked "approximate" in MarketMap). Vendors
     with NEITHER signal can't be placed honestly → counted as not-plotted. */
  const mapData = useMemo(
    () => filteredAndSortedVendors.filter((v) => v.revenueNum > 0 || v.growthNum > 0),
    [filteredAndSortedVendors]
  );
  const notPlottedCount = useMemo(
    () => filteredAndSortedVendors.filter((v) => v.revenueNum <= 0 && v.growthNum <= 0).length,
    [filteredAndSortedVendors]
  );

  /* Quadrant medians for the map's reference lines — disclosed values only */
  const mapMedians = useMemo(() => {
    const xs = mapData.map((v) => v.revenueNum).filter((n) => n > 0).sort((a, b) => a - b);
    const ys = mapData.map((v) => v.growthNum).filter((n) => n > 0).sort((a, b) => a - b);
    if (!xs.length || !ys.length) return { x: 0, y: 0 };
    return { x: xs[Math.floor(xs.length / 2)], y: ys[Math.floor(ys.length / 2)] };
  }, [mapData]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategories(ALL_CATEGORIES);
    setSelectedTypes(ALL_TYPES);
    setMarketCapRange([0, 100]);
    setRevenueRange([0, 100]);
    setGrowthRateRange([GROWTH_MIN, GROWTH_MAX]);
  };

  const activeFiltersCount =
    (selectedCategories.length < ALL_CATEGORIES.length ? 1 : 0) +
    (selectedTypes.length < ALL_TYPES.length ? 1 : 0) +
    (marketCapRange[0] > 0 || marketCapRange[1] < 100 ? 1 : 0) +
    (revenueRange[0] > 0 || revenueRange[1] < 100 ? 1 : 0) +
    (growthRateRange[0] > GROWTH_MIN || growthRateRange[1] < GROWTH_MAX ? 1 : 0);

  const ariaSort = (field: SortField): "ascending" | "descending" | "none" =>
    sortField !== field ? "none" : sortDirection === "asc" ? "ascending" : "descending";

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <SortAsc className="w-4 h-4 opacity-30" />;
    return sortDirection === "asc"
      ? <SortAsc className="w-4 h-4 text-primary" />
      : <SortDesc className="w-4 h-4 text-primary" />;
  };

  const formatMarketCap = (value: number) => {
    if (value >= 1000) return `$${(value / 1000).toFixed(1)}T`;
    if (value >= 1) return `$${value.toFixed(1)}B`;
    return `$${(value * 1000).toFixed(0)}M`;
  };

  const formatRevenue = (value: number) => {
    if (value >= 1) return `$${value.toFixed(2)}B`;
    return `$${(value * 1000).toFixed(0)}M`;
  };

  const typeLabel: Record<string, string> = {
    leader: "Leader",
    challenger: "Challenger",
    niche: "Niche",
    startup: "Startup",
    emerging: "Emerging",
  };

  const typeBadgeClass: Record<string, string> = {
    leader: "bg-primary/10 text-primary border-primary/30",
    challenger: "bg-executive-purple/10 text-executive-purple border-executive-purple/30",
    niche: "bg-muted text-muted-foreground border-border",
    startup: "bg-executive-amber/10 text-executive-amber border-executive-amber/30",
    emerging: "bg-executive-green/10 text-executive-green border-executive-green/30",
  };

  return (
    <section id="comparison" className="py-24 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-secondary/20 to-background" />

      <div className="container px-6 relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-6 text-center"
        >
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
            Market intelligence
          </p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Vendor Comparison Matrix
          </h2>
          <p className="mx-auto mt-3 max-w-3xl text-sm text-muted-foreground sm:text-base">
            Interactive analysis of {allVendorRows.length} vendors across all five Autonomous IT Ops markets — visualize the landscape, then drill in.
          </p>
        </motion.div>

        {/* Filter bar — predictable two-row layout: controls on top, chips below */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.05 }}
          className="mb-5 rounded-xl border border-border bg-card/40 p-3 sm:p-4"
        >
          {/* Row 1: search + advanced + clear */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[240px] flex-1 sm:flex-initial sm:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search vendors…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 border-border bg-card pl-9 text-sm"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:bg-secondary/50 hover:text-foreground"
                  aria-label="Clear search"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <Button
              variant={isFilterOpen ? "default" : "outline"}
              size="sm"
              className="h-9 gap-1.5"
              onClick={() => setIsFilterOpen(!isFilterOpen)}
            >
              <Filter className="h-3.5 w-3.5" />
              Advanced
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[11px]">
                  {activeFiltersCount}
                </Badge>
              )}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              className="h-9 text-muted-foreground hover:text-foreground"
              onClick={clearFilters}
              disabled={
                selectedCategories.length === ALL_CATEGORIES.length &&
                selectedTypes.length === ALL_TYPES.length &&
                activeFiltersCount === 0 &&
                !searchQuery
              }
            >
              <X className="mr-1 h-3.5 w-3.5" />
              Reset
            </Button>
          </div>

          {/* Row 2: category chips */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 w-20 shrink-0 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Categories
            </span>
            {ALL_CATEGORIES.map((cat) => {
              const active = selectedCategories.includes(cat);
              return (
                <button
                  key={cat}
                  onClick={() => {
                    setSelectedCategories(active
                      ? selectedCategories.filter((c) => c !== cat)
                      : [...selectedCategories, cat]);
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "shadow-sm"
                      : "border-dashed border-border/60 bg-transparent text-muted-foreground hover:border-border hover:text-muted-foreground"
                  )}
                  style={
                    active
                      ? {
                          backgroundColor: `${categoryColors[cat]}1f`,
                          borderColor: categoryColors[cat],
                          color: categoryColors[cat],
                        }
                      : undefined
                  }
                  aria-pressed={active}
                >
                  <span
                    className={cn("h-2 w-2 rounded-full transition-opacity", active ? "opacity-100" : "opacity-30")}
                    style={{ backgroundColor: categoryColors[cat] }}
                  />
                  {cat}
                </button>
              );
            })}
            <button
              onClick={() => setSelectedCategories([...ALL_CATEGORIES])}
              className="ml-1 text-[11px] font-medium text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
              disabled={selectedCategories.length === ALL_CATEGORIES.length}
            >
              {selectedCategories.length === ALL_CATEGORIES.length ? "" : "All"}
            </button>
          </div>

          {/* Row 3: type chips */}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 w-20 shrink-0 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Type
            </span>
            {ALL_TYPES.map((t) => {
              const active = selectedTypes.includes(t);
              return (
                <button
                  key={t}
                  onClick={() => {
                    setSelectedTypes(active
                      ? selectedTypes.filter((x) => x !== t)
                      : [...selectedTypes, t]);
                  }}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-primary/60 bg-primary/15 text-primary shadow-sm"
                      : "border-dashed border-border/60 bg-transparent text-muted-foreground hover:border-border hover:text-muted-foreground"
                  )}
                  aria-pressed={active}
                >
                  {typeLabel[t]}
                </button>
              );
            })}
            <button
              onClick={() => setSelectedTypes([...ALL_TYPES])}
              className="ml-1 text-[11px] font-medium text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
              disabled={selectedTypes.length === ALL_TYPES.length}
            >
              {selectedTypes.length === ALL_TYPES.length ? "" : "All"}
            </button>
          </div>
        </motion.div>

        {/* Advanced Filters Panel — collapses under the bar above */}
        <AnimatePresence>
          {isFilterOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="mb-5 grid grid-cols-1 gap-6 rounded-xl border border-border bg-card p-6 md:grid-cols-3">
                {/* Market Cap Filter */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-sm font-medium">
                      <DollarSign className="h-4 w-4 text-primary" />
                      Market Cap / Valuation
                    </label>
                    <span className="text-xs text-muted-foreground">
                      {formatMarketCap(denormalizeValue(marketCapRange[0], maxMarketCap))} – {formatMarketCap(denormalizeValue(marketCapRange[1], maxMarketCap))}
                    </span>
                  </div>
                  <Slider value={marketCapRange} onValueChange={setMarketCapRange} min={0} max={100} step={1} className="w-full" />
                </div>

                {/* Revenue Filter */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-sm font-medium">
                      <BarChart3 className="h-4 w-4 text-executive-purple" />
                      Annual Revenue
                    </label>
                    <span className="text-xs text-muted-foreground">
                      {formatRevenue(denormalizeValue(revenueRange[0], maxRevenue))} – {formatRevenue(denormalizeValue(revenueRange[1], maxRevenue))}
                    </span>
                  </div>
                  <Slider value={revenueRange} onValueChange={setRevenueRange} min={0} max={100} step={1} className="w-full" />
                </div>

                {/* Growth Rate Filter */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-sm font-medium">
                      <TrendingUp className="h-4 w-4 text-success" />
                      Growth Rate
                    </label>
                    <span className="text-xs text-muted-foreground">
                      {growthRateRange[0]}% – {growthRateRange[1]}%
                    </span>
                  </div>
                  <Slider value={growthRateRange} onValueChange={setGrowthRateRange} min={GROWTH_MIN} max={GROWTH_MAX} step={1} className="w-full" />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stats inline strip + view toggle + result count */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="mb-5 flex flex-wrap items-center gap-2 sm:gap-3"
        >
          <Stat icon={<Building2 className="h-3.5 w-3.5" />} label="Tracked" value={aggregateStats.total} />
          <Stat icon={<Crown className="h-3.5 w-3.5" />} label="Leaders" value={aggregateStats.leaders} tone="primary" />
          <Stat
            icon={<TrendingUp className="h-3.5 w-3.5" />}
            label="Avg growth"
            tone="success"
            value={aggregateStats.avgGrowth > 0 ? `+${aggregateStats.avgGrowth.toFixed(1)}%` : "—"}
          />
          <Stat
            icon={<Activity className="h-3.5 w-3.5" />}
            label="Signals (6 mo)"
            tone="warning"
            value={aggregateStats.recentSignals}
          />

          <span className="ml-auto inline-flex items-center gap-3 text-xs text-muted-foreground">
            <span className="hidden sm:inline">
              <span className="font-semibold tabular-nums text-foreground">{filteredAndSortedVendors.length}</span> of <span className="tabular-nums">{allVendorRows.length}</span>
            </span>

            {/* View toggle */}
            <span className="inline-flex items-center gap-1 rounded-lg border border-border bg-card p-1">
              <button
                onClick={() => setViewMode("map")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  viewMode === "map"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
                aria-pressed={viewMode === "map"}
              >
                <MapIcon className="h-3.5 w-3.5" />
                Map
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  viewMode === "table"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
                aria-pressed={viewMode === "table"}
              >
                <TableProperties className="h-3.5 w-3.5" />
                Table
              </button>
            </span>
          </span>
        </motion.div>

        {/* Top movers leaderboards (after filters + stats so the data is framed by user-controlled filters first) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.15 }}
          className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-3"
        >
          <LeaderboardCard
            title="Fastest growing"
            icon={<TrendingUp className="h-3.5 w-3.5 text-success" />}
            rows={topByGrowth}
            valueFor={(v) => v.growth ?? "—"}
            navigate={navigate}
          />
          <LeaderboardCard
            title="Largest by ARR"
            icon={<DollarSign className="h-3.5 w-3.5 text-primary" />}
            rows={topByRevenue}
            valueFor={(v) => v.revenue ?? "—"}
            navigate={navigate}
          />
          <LeaderboardCard
            title="Latest signals"
            icon={<Radio className="h-3.5 w-3.5 text-warning" />}
            rows={topBySignals}
            valueFor={(v) => formatSignalDate(v.recentEventTs)}
            subtitleFor={(v) => v.recentEvent}
            navigate={navigate}
          />
        </motion.div>

        {/* Market Map view */}
        {viewMode === "map" && (
          <motion.div
            key="map-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <MarketMap
              data={mapData}
              totalCount={filteredAndSortedVendors.length}
              notPlotted={notPlottedCount}
              medians={mapMedians}
              navigate={navigate}
              selectedCategories={selectedCategories}
              onToggleCategory={(cat) => {
                setSelectedCategories((prev) =>
                  prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
                );
              }}
            />
          </motion.div>
        )}

        {/* Table view */}
        {viewMode === "table" && (
        <>
        {/* Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="bg-card border border-border rounded-2xl overflow-hidden"
        >
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-border">
                <TableHead aria-sort={ariaSort("name")}>
                  <button
                    type="button"
                    onClick={() => handleSort("name")}
                    className="inline-flex items-center gap-2 rounded transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Vendor
                    <SortIcon field="name" />
                  </button>
                </TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right hidden md:table-cell" aria-sort={ariaSort("marketCap")}>
                  <button
                    type="button"
                    onClick={() => handleSort("marketCap")}
                    className="inline-flex items-center gap-2 rounded transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Mkt Cap / Val
                    <SortIcon field="marketCap" />
                  </button>
                </TableHead>
                <TableHead className="text-right hidden md:table-cell" aria-sort={ariaSort("revenue")}>
                  <button
                    type="button"
                    onClick={() => handleSort("revenue")}
                    className="inline-flex items-center gap-2 rounded transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Revenue
                    <SortIcon field="revenue" />
                  </button>
                </TableHead>
                <TableHead className="text-right" aria-sort={ariaSort("growthRate")}>
                  <button
                    type="button"
                    onClick={() => handleSort("growthRate")}
                    className="inline-flex items-center gap-2 rounded transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Growth
                    <SortIcon field="growthRate" />
                  </button>
                </TableHead>
                <TableHead className="hidden lg:table-cell">Highlight</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence mode="popLayout">
                {filteredAndSortedVendors.map((vendor, index) => {
                  const CategoryIcon = categoryIcons[vendor.categoryLabel] ?? BarChart3;
                  const rowKey = `${vendor.categoryId}-${vendor.name}`;
                  const slug = toVendorSlug(vendor.name);
                  const profileKey = `${vendor.categoryId}/${slug}`;
                  const hasProfile = profiledVendorKeys.has(profileKey);
                  const profilePath = `/vendor/${vendor.categoryId}/${slug}`;
                  return (
                    <motion.tr
                      key={rowKey}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ delay: Math.min(index * 0.01, 0.3) }}
                      className="border-border hover:bg-secondary/30 transition-colors cursor-pointer"
                      onClick={() => navigate(vendorPath(vendor))}
                    >
                      <TableCell className="font-medium">
                        {hasProfile ? (
                          <Link
                            to={profilePath}
                            onClick={(e) => e.stopPropagation()}
                            className="text-foreground transition-colors hover:text-primary"
                          >
                            {vendor.name}
                          </Link>
                        ) : (
                          <span className="text-foreground">{vendor.name}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <CategoryIcon
                            className="w-4 h-4"
                            style={{ color: categoryColors[vendor.categoryLabel] }}
                          />
                          <span
                            className="text-sm"
                            style={{ color: categoryColors[vendor.categoryLabel] }}
                          >
                            {vendor.categoryLabel}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`text-xs ${typeBadgeClass[vendor.type] ?? ""}`}
                        >
                          {typeLabel[vendor.type] ?? vendor.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm hidden md:table-cell">
                        {vendor.marketCap ?? "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm hidden md:table-cell">
                        {vendor.revenue ?? "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        {vendor.growth && vendor.growth !== "—" ? (
                          <div
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm font-medium tabular-nums",
                              vendor.growthNum >= 30
                                ? "bg-success/15 text-success"
                                : vendor.growthNum >= 15
                                ? "bg-info/15 text-info"
                                : vendor.growthNum < 0
                                ? "bg-danger/15 text-danger"
                                : "bg-muted/40 text-muted-foreground"
                            )}
                          >
                            <TrendingUp className="h-3 w-3" />
                            {vendor.growth}
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm max-w-[200px] truncate hidden lg:table-cell">
                        {vendor.highlight ?? "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/compare?v=${profileKey}`);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            title="Add to compare"
                            aria-label={`Compare ${vendor.name}`}
                          >
                            <GitCompare className="h-3 w-3" />
                            <span className="hidden md:inline">Compare</span>
                          </button>
                          {hasProfile ? (
                            <Link
                              to={profilePath}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-[11px] font-medium text-primary transition-colors hover:border-primary/50 hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              title="View full profile"
                            >
                              Profile
                              <ArrowUpRight className="h-3 w-3" />
                            </Link>
                          ) : null}
                        </div>
                      </TableCell>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
              {filteredAndSortedVendors.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <Filter className="w-8 h-8 opacity-50" />
                      <span>No vendors match your filters</span>
                      <Button variant="ghost" size="sm" onClick={clearFilters}>
                        Clear all filters
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </motion.div>
        </>
        )}

      </div>
    </section>
  );
};

export default VendorComparisonMatrix;
