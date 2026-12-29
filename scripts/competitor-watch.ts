/*
  Drafts one month of Competitor Watch for one client. Private tool: it never sends anything.

    npm run watch:draft -- <client-id> <yyyy-mm> [--force]

  Reads   clients/<client-id>/config.json   (clients/ is ignored by git; this repo is public)
  Writes  clients/<client-id>/<yyyy-mm>.md

  config.json:
    {
      "name": "Client name, used in the draft only",
      "about": "One line on what they sell and to whom",
      "rivals": ["secops/torq", "secops/7ai"],     // 1 to 5, "category/vendor-slug"
      "topics": ["funding", "federal", "pricing"],
      "start_date": "2027-01-01"
    }

  Where changes come from:
  - src/data/eventSources.json: dated items, each with a source link.
  - Git history of the vendor files. The site keeps one recentEvent per vendor, so history is
    the only record of events that were later replaced.
  - Valuation, revenue and list-price changes between the start and end of the month.
  Anything without a source link is dropped and counted, as is analyst and review-site content,
  which is excluded from paid work.
*/
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { inferSignalType } from "../src/lib/signals";
import { toVendorSlug } from "../src/lib/vendorSlug";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export interface SourceRecord {
  /** "category/vendor-slug" */
  vendor: string;
  /** Date the source was published, YYYY-MM-DD */
  date: string;
  /** What happened, stating only what the source supports */
  text: string;
  url: string;
  /** The exact recentEvent this backs, when the site shows one */
  site_event?: string;
  /** Vendor or pricing fields this source backs, e.g. ["marketCap"] */
  fields?: string[];
}

export interface ClientConfig {
  name: string;
  about: string;
  rivals: string[];
  topics: string[];
  start_date: string;
}

export interface VendorState {
  name: string;
  recentEvent?: string;
  fields: Record<string, string | undefined>;
}
export type Snapshot = Map<string, VendorState>;

export interface Item {
  date: string;
  text: string;
  url: string;
  kind: string;
  topics: string[];
}
export interface Report {
  /** partial: the site did not cover this vendor for the whole month, so our record has gaps */
  rivals: { key: string; name: string; items: Item[]; partial: boolean }[];
  dropped: { vendor: string; what: string; reason: string }[];
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FULL_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const EXCLUDED = /\b(Gartner|Forrester|IDC|GigaOm|G2|Peer Insights|Magic Quadrant|MQ)\b/;
const FIELD_LABEL: Record<string, string> = {
  marketCap: "Valuation", revenue: "Revenue", startingPrice: "List price", pricingModel: "Pricing model",
};

/* ── Pure logic (tested) ─────────────────────────────────────────────────── */

export function validateConfig(c: Partial<ClientConfig>, month: string, vendorKeys: Set<string>): string[] {
  const errors: string[] = [];
  if (!c.name?.trim()) errors.push("name is missing");
  if (!c.about?.trim()) errors.push("about is missing");
  if (!Array.isArray(c.topics)) errors.push("topics must be a list");
  if (!Array.isArray(c.rivals) || c.rivals.length < 1 || c.rivals.length > 5) errors.push("rivals must list 1 to 5 vendors");
  for (const r of c.rivals ?? []) if (!vendorKeys.has(r)) errors.push(`rival "${r}" is not a vendor on the site`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.start_date ?? "")) errors.push("start_date must be YYYY-MM-DD");
  else if (month < c.start_date!.slice(0, 7)) errors.push(`${month} is before the client's start date`);
  return errors;
}

export function validateSources(sources: SourceRecord[], vendorKeys: Set<string>): string[] {
  return sources.flatMap((s, i) => {
    const at = `eventSources.json record ${i + 1} (${s.vendor})`;
    const errors: string[] = [];
    if (!vendorKeys.has(s.vendor)) errors.push(`${at}: no such vendor`);
    if (!/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(s.date ?? "")) errors.push(`${at}: date must be YYYY-MM-DD`);
    if (!/^https:\/\/\S+$/.test(s.url ?? "")) errors.push(`${at}: url must start with https://`);
    if (!s.text?.trim()) errors.push(`${at}: text is empty`);
    return errors;
  });
}

/**
 * `snapshots` runs from just before the month to its end, oldest first. `names` holds today's
 * vendor names, for rivals the site did not cover yet in that month.
 */
export function buildReport(
  config: ClientConfig, month: string, snapshots: Snapshot[], sources: SourceRecord[], names: Map<string, string> = new Map(),
): Report {
  const prefix = `${MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}:`;
  const first = snapshots[0];
  const last = snapshots[snapshots.length - 1];
  const dropped: Report["dropped"] = [];

  const rivals = config.rivals.map((key) => {
    const name = last.get(key)?.name ?? names.get(key) ?? key;
    const mine = sources.filter((s) => s.vendor === key && s.date.startsWith(month));
    const drop = (what: string, reason: string) => dropped.push({ vendor: name, what, reason });

    // Sourced items, plus any field changes the same source backs.
    const a = first.get(key)?.fields ?? {};
    const b = last.get(key)?.fields ?? {};
    const changed = Object.keys(FIELD_LABEL).filter((f) => a[f] && b[f] && a[f] !== b[f]);
    const items: Item[] = [];
    for (const s of mine) {
      if (EXCLUDED.test(s.text)) {
        drop(s.text, "analyst or review-site content");
        continue;
      }
      const moves = changed.filter((f) => s.fields?.includes(f)).map((f) => `${FIELD_LABEL[f]}: ${a[f]} → ${b[f]}`);
      const text = [s.text, ...moves].join(". ");
      const kind = moves.some((m) => /price|pricing/i.test(m)) ? "pricing" : inferSignalType(s.text);
      const topics = config.topics.filter((t) => `${kind} ${text}`.toLowerCase().includes(t.toLowerCase()));
      items.push({ date: s.date, text, url: s.url, kind, topics });
    }

    // Everything else the site recorded for the month has no source, so it cannot be used.
    const events = new Set(snapshots.map((s) => s.get(key)?.recentEvent).filter((e): e is string => !!e?.startsWith(prefix)));
    for (const e of events) {
      if (mine.some((s) => s.site_event === e)) continue;
      drop(e, EXCLUDED.test(e) ? "analyst or review-site content" : "no source link");
    }
    for (const f of changed) {
      if (mine.some((s) => s.fields?.includes(f))) continue;
      const estimate = /^Est\b/.test(a[f]!) || /^Est\b/.test(b[f]!);
      drop(`${FIELD_LABEL[f]}: ${a[f]} → ${b[f]}`, estimate ? "our estimate, not a published figure" : "no source link");
    }

    items.sort((x, y) => x.date.localeCompare(y.date));
    return { key, name, items, partial: !first.has(key) };
  });
  return { rivals, dropped };
}

// Starting points only. They are the same for every client until someone rewrites them.
const STARTER: Record<string, [why: string, consider: string]> = {
  funding: ["They have new money for sales and product, so expect them in more of the same deals.", "Ask sales whether they are meeting this rival more often, and prepare an answer on your own staying power."],
  acquisition: ["Their product range or ownership is changing, which can unsettle customers.", "Check which of their customers are affected and whether that opens accounts for you."],
  ipo: ["Going public brings more attention and more published numbers.", "Read the filing for customer counts, pricing and win rates you can compare against."],
  launch: ["They can now claim something they could not last month.", "Compare it with your own product and update your comparison material."],
  partnership: ["They gain a new route to customers.", "Check whether the partner also works with you, and what that is worth to them."],
  pricing: ["Buyers will compare your price with the new one.", "Rerun your pricing comparison before the next renewal or quote."],
  update: ["Worth knowing before your next competitive deal.", "Decide whether it changes how you position against them."],
};

export function renderDraft(config: ClientConfig, month: string, report: Report, deadLinks: string[] = []): string {
  const title = `${FULL_MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;
  const count = report.rivals.reduce((n, r) => n + r.items.length, 0);
  const out = [
    `# Competitor Watch: ${title}`, "",
    `Prepared for ${config.name}`, "",
    "> **NEEDS REVIEW. Do not send yet.** Open every link, rewrite the starter text for this client, then delete this note and the review section at the end.", "",
    `${count} sourced ${count === 1 ? "change" : "changes"} across ${report.rivals.length} ${report.rivals.length === 1 ? "rival" : "rivals"}. ${report.dropped.length} dropped.`, "",
  ];
  for (const r of report.rivals) {
    out.push(`## ${r.name}`, "");
    if (!r.items.length) out.push(`We found no change we could source for ${r.name} this month.`, "");
    for (const i of r.items) {
      const [why, consider] = STARTER[i.kind] ?? STARTER.update;
      out.push(
        `### ${i.text}`, "",
        `- **Date and source:** ${i.date}, [${new URL(i.url).hostname.replace(/^www\./, "")}](${i.url})`,
        ...(i.topics.length ? [`- **Matches your topics:** ${i.topics.join(", ")}`] : []),
        `- **Why it matters:** _[starter]_ ${why}`,
        `- **What to consider:** _[starter]_ ${consider}`, "",
      );
    }
  }
  out.push("---", "", "## For your review only: delete before sending", "", `- **About the client:** ${config.about}`);
  out.push(report.dropped.length ? `- **Dropped, ${report.dropped.length}:**` : "- **Dropped:** none");
  for (const d of report.dropped) out.push(`  - ${d.vendor}: ${d.what} (${d.reason})`);
  if (deadLinks.length) {
    out.push("- **Links the script could not open. Some sites block scripts, so check by hand:**");
    for (const l of deadLinks) out.push(`  - ${l}`);
  }
  for (const r of report.rivals) {
    if (r.partial) out.push(`- **${r.name}:** the site did not cover it for the whole month, so our record has gaps. Check its news page.`);
    else if (!r.items.length) out.push(`- **${r.name}:** check its news page before telling the client nothing changed.`);
  }
  return out.join("\n") + "\n";
}

/* ── Reading the repo ────────────────────────────────────────────────────── */

const git = (...args: string[]) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).trim();

/** Run an old version of a data file. They are plain data; their only imports are icons and types. */
function loadAt(rev: string, file: string): Record<string, unknown> {
  let source: string;
  try {
    source = execFileSync("git", ["show", `${rev}:${file}`], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return {};
  }
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const exports: Record<string, unknown> = {};
  new Function("exports", "require", outputText)(exports, () => ({}));
  return exports;
}

function snapshotAt(rev: string, markets: string[]): Snapshot {
  const snap: Snapshot = new Map();
  type Pricing = Record<string, { startingPrice?: string; pricingModel?: string }>;
  const pricing = (loadAt(rev, "src/data/pricingData.ts").pricingData ?? {}) as Pricing;
  for (const market of markets) {
    const data = loadAt(rev, `src/data/${market}.ts`)[`${market}Data`] as
      { vendors: Record<string, string>[]; startups: Record<string, string>[] } | undefined;
    for (const v of [...(data?.vendors ?? []), ...(data?.startups ?? [])]) {
      const key = `${market}/${toVendorSlug(v.name)}`;
      const p = pricing[key];
      snap.set(key, {
        name: v.name.replace(/\s*\([^)]*\)/g, ""),
        recentEvent: v.recentEvent,
        fields: { marketCap: v.marketCap, revenue: v.revenue, startingPrice: p?.startingPrice, pricingModel: p?.pricingModel },
      });
    }
  }
  return snap;
}

function monthSnapshots(month: string, markets: string[]): Snapshot[] {
  const [y, m] = month.split("-").map(Number);
  const start = `${month}-01T00:00:00`;
  const end = `${m === 12 ? y + 1 : y}-${String((m % 12) + 1).padStart(2, "0")}-01T00:00:00`;
  const baseline = git("rev-list", "-1", `--before=${start}`, "HEAD");
  const during = git("rev-list", "--reverse", `--since=${start}`, `--before=${end}`, "HEAD", "--", "src/data").split("\n");
  return [baseline, ...during].filter(Boolean).map((rev) => snapshotAt(rev, markets));
}

async function findDeadLinks(urls: string[]): Promise<string[]> {
  const ok = await Promise.all(urls.map((u) =>
    fetch(u, { signal: AbortSignal.timeout(15000), headers: { "user-agent": "Mozilla/5.0" } }).then((r) => r.ok, () => false)));
  return urls.filter((_, i) => !ok[i]);
}

function fail(...messages: string[]): never {
  console.error(messages.map((m) => `✗ ${m}`).join("\n"));
  process.exit(1);
}

async function main() {
  const [client, month, flag] = process.argv.slice(2);
  if (!/^[a-z0-9-]+$/.test(client ?? "") || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month ?? ""))
    fail("Usage: npm run watch:draft -- <client-id> <yyyy-mm> [--force]");

  const dir = join(ROOT, "clients", client);
  const file = join(dir, `${month}.md`);
  try {
    git("check-ignore", "-q", file);
  } catch {
    fail("clients/ is not ignored by git. This repo is public, so nothing was written.");
  }
  if (!existsSync(join(dir, "config.json"))) fail(`Missing clients/${client}/config.json. See the top of scripts/competitor-watch.ts.`);
  if (existsSync(file) && flag !== "--force") fail(`clients/${client}/${month}.md exists and may hold your edits. Add --force to replace it.`);

  const config = JSON.parse(readFileSync(join(dir, "config.json"), "utf8")) as ClientConfig;
  const vendorKeys = new Set(JSON.parse(readFileSync(join(ROOT, "public/vendor-slugs.json"), "utf8")) as string[]);
  const sources = JSON.parse(readFileSync(join(ROOT, "src/data/eventSources.json"), "utf8")) as SourceRecord[];
  const errors = [...validateConfig(config, month, vendorKeys), ...validateSources(sources, vendorKeys)];
  if (errors.length) fail(...errors);

  const markets = [...new Set(config.rivals.map((r) => r.split("/")[0]))];
  const names = new Map([...snapshotAt("HEAD", markets)].map(([key, v]) => [key, v.name]));
  const report = buildReport(config, month, monthSnapshots(month, markets), sources, names);
  const dead = await findDeadLinks(report.rivals.flatMap((r) => r.items.map((i) => i.url)));
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, renderDraft(config, month, report, dead));

  const kept = report.rivals.reduce((n, r) => n + r.items.length, 0);
  console.log(`✓ Draft written: clients/${client}/${month}.md`);
  console.log(`  ${kept} sourced, ${report.dropped.length} dropped, ${dead.length} links to check by hand. Needs review; nothing was sent.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
