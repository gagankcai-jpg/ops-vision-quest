import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { compareMeta } from '../src/lib/compareMeta.js';
import { vendorMeta } from '../src/lib/vendorMeta.js';

/* ─────────────────────────────────────────────────────────────────────────────
   Generates public/route-meta.json — a server-side SEO manifest.

   page-market-intel.php reads this at request time and injects the correct
   <title>, <meta description>, canonical, OpenGraph/Twitter tags, and JSON-LD
   into the HTML shell BEFORE React mounts — so crawlers and social scrapers
   see unique, per-route metadata instead of the generic fallback shell.

   The strings here mirror EXACTLY what the React pages emit client-side
   (MarketPage MARKET_META/MARKET_JSONLD, VendorDetailPage vendorMeta,
   PageMeta component, Index Helmet). Same source data → zero drift.

   Key format: route sub-path relative to /market-intelligence/, no slashes
   at the ends. e.g. "market/aiops", "vendor/itom/flexera", "signals".
───────────────────────────────────────────────────────────────────────────── */

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const SITE_NAME = 'AI Enterprise IT';
const BASE_URL = 'https://aienterpriseit.com/market-intelligence';
const ORG = { '@type': 'Organization', name: SITE_NAME, url: 'https://aienterpriseit.com' };

// id → display title (matches each category data file's `title`)
const CATEGORY_TITLES = {
  aiops:    'AIOps & Observability',
  itom:     'IT Service, Operations & Asset Management',
  rpa:      'Intelligent Automation & Process Intelligence',
  agentops: 'Agentic IT Operations',
  secops:   'Security Operations (SecOps)',
};

// Mirrors MarketPage.tsx MARKET_META
const MARKET_META = {
  aiops:    { title: 'AIOps & Observability Market: 100 Vendors Ranked', description: '100 AIOps and observability vendors and startups, ranked. Compare Datadog, Dynatrace, Splunk, New Relic and more on pricing, SWOT and market position.' },
  itom:     { title: 'ITSM, ITOM & Asset Management: 100 Vendors Ranked', description: '100 ITSM, ITOM, asset management and FinOps vendors, ranked. Compare ServiceNow, BMC, Flexera, Tanium and more on pricing and SWOT.' },
  rpa:      { title: 'RPA & Process Intelligence: 100 Vendors Ranked', description: '100 RPA, process mining and automation vendors, ranked. Compare Celonis, UiPath, SAP Signavio, Pega and more on pricing and SWOT.' },
  agentops: { title: 'AI Agents for IT Operations: 100 Vendors Ranked', description: '100 vendors of AI agents for IT, ranked: service desk agents, operations orchestration and enterprise agent platforms, with pricing and SWOT.' },
  secops:   { title: 'Security Operations (SecOps): 100+ Vendors Ranked', description: '100+ SecOps vendors and startups, ranked. Compare CrowdStrike, Palo Alto Networks, SentinelOne and more across SIEM, XDR and SOAR on pricing and SWOT.' },
};

// Mirrors MarketPage.tsx MARKET_JSONLD
const DATASET_NAMES = {
  aiops:    'AIOps & Observability Market 2025–2030',
  itom:     'IT Service, Operations & Asset Management Market 2025–2030',
  rpa:      'Intelligent Automation & Process Intelligence Market 2025–2030',
  agentops: 'Agentic Operations Market 2025–2030',
  secops:   'Security Operations Market 2025–2030',
};
const MARKET_JSONLD = {};
for (const id of Object.keys(MARKET_META)) {
  MARKET_JSONLD[id] = {
    '@context': 'https://schema.org', '@type': 'Dataset',
    name: DATASET_NAMES[id],
    description: MARKET_META[id].description,
    url: `${BASE_URL}/market/${id}`,
    creator: ORG, provider: ORG,
    license: 'https://aienterpriseit.com/market-intelligence/how-we-rank#using-our-data', // DATA_TERMS_URL in src/data/offers.ts
  };
}
// JSON-LD descriptions differ slightly from meta descriptions — restore the exact ones.
MARKET_JSONLD.aiops.description    = 'Market sizing, CAGR projections, and vendor profiles for 100+ AIOps and observability vendors. TAM reaches $53B by 2030 at 13.6% CAGR.';
MARKET_JSONLD.itom.description     = 'Market sizing, CAGR projections, and vendor profiles for 100+ ITSM, ITAM, and Cloud FinOps vendors. TAM reaches $94B by 2030 at 13% CAGR.';
MARKET_JSONLD.rpa.description      = 'Market sizing, CAGR projections, and vendor profiles for 100 intelligent automation and process intelligence vendors (RPA, process & task mining, orchestration, document AI). TAM reaches $49.7B by 2030 at 25.4% CAGR.';
MARKET_JSONLD.agentops.description = 'Market sizing, CAGR projections, and vendor profiles for 100+ agentic IT operations vendors. TAM reaches $8B by 2030 at 45% CAGR — the fastest-growing autonomous IT segment.';
MARKET_JSONLD.secops.description   = 'Market sizing, CAGR projections, and vendor profiles for 100+ SecOps vendors including SIEM, SOAR, XDR, and threat intelligence. TAM reaches $54B by 2030 at 21% CAGR.';

// toVendorSlug — identical to src/data/vendorProfiles.ts
function toVendorSlug(name) {
  return name
    .toLowerCase()
    .replace(/\s*\(.*?\)/g, '')
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Build {`${catId}/${slug}` → { name, description }} from the category data files
const vendorBySlug = {};
const quoted = (s) => JSON.parse(`"${s}"`);
for (const catId of Object.keys(CATEGORY_TITLES)) {
  const src = readFileSync(join(root, `src/data/${catId}.ts`), 'utf8');
  for (const m of src.matchAll(/name:\s*"([^"]+)"[^\n]*?description:\s*"((?:[^"\\]|\\.)*)"/g)) {
    vendorBySlug[`${catId}/${toVendorSlug(m[1])}`] = { name: m[1], description: quoted(m[2]) };
  }
}

// Build {`${catId}/${slug}` → { startingPrice? }} from pricingData.ts
const pricingBySlug = {};
const pricingSrc = readFileSync(join(root, 'src/data/pricingData.ts'), 'utf8');
for (const block of pricingSrc.split(/^  (?=["'][a-z]+\/)/m).slice(1)) {
  const key = block.match(/^["']([^"']+)["']/)[1];
  const price = block.match(/startingPrice:\s*"((?:[^"\\]|\\.)*)"/);
  pricingBySlug[key] = { startingPrice: price ? quoted(price[1]) : undefined };
}

const routes = {};

// ── Static pages (mirror PageMeta / Index Helmet) ──────────────────────────────
routes['overview'] = {
  title: 'Autonomous IT Market Intelligence 2025–2030 | AI Enterprise IT',
  description: 'Compare 500+ vendors in AIOps, IT service management, automation, AI agents and security operations. Rankings, pricing, SWOT and weekly market news.',
  canonical: `${BASE_URL}/`,
  ogType: 'website',
};
routes['pricing'] = {
  title: 'Vendor Pricing & TCO Comparison | AI Enterprise IT',
  description: 'Compare pricing models and total cost of ownership for 200+ AIOps, ITOM, RPA, AgentOps, and SecOps vendors. Free analyst-grade pricing intelligence.',
  canonical: `${BASE_URL}/pricing`,
};
routes['signals'] = {
  title: 'Autonomous IT Market Signals | AI Enterprise IT',
  description: 'Weekly signals across AIOps, ITOM, RPA, Agentic Operations, and SecOps — acquisitions, funding rounds, product launches, and analyst updates.',
  canonical: `${BASE_URL}/signals`,
};
routes['compare'] = {
  title: 'Vendor Comparison — AIOps, ITOM, RPA & More | AI Enterprise IT',
  description: 'Side-by-side comparison of enterprise IT vendors across AIOps, ITOM, RPA, Agentic Operations, and SecOps. Compare pricing, SWOT, user sentiment, and market position.',
  canonical: `${BASE_URL}/compare`,
};
routes['about'] = {
  title: 'About AI Enterprise IT | AI Enterprise IT',
  description: 'AI Enterprise IT provides analyst-grade market intelligence on autonomous IT — AIOps, ITOM, RPA, AgentOps, and SecOps. 500+ vendors profiled, updated weekly.',
  canonical: `${BASE_URL}/about`,
};
routes['how-we-rank'] = {
  title: 'How We Rank Vendors | AI Enterprise IT',
  description: 'How AI Enterprise IT ranks 500+ IT vendors: what we look at, what the labels mean, where our facts come from, and why nobody can pay for a place.',
  canonical: `${BASE_URL}/how-we-rank`,
};
routes['advisory'] = {
  title: 'Advisory for Vendors | AI Enterprise IT',
  description: 'Positioning teardowns, monthly competitor tracking and custom market briefs for autonomous IT vendors. Published prices. No paid coverage or rankings.',
  canonical: `${BASE_URL}/advisory`,
};
routes['advisory/sample'] = {
  title: 'Sample Competitor Watch Report | AI Enterprise IT',
  description: 'A sample monthly Competitor Watch report on five AI security vendors: what changed, why it matters and what to consider, with a source link for every item.',
  canonical: `${BASE_URL}/advisory/sample`,
};

// ── Category (market) pages ────────────────────────────────────────────────────
for (const [id, m] of Object.entries(MARKET_META)) {
  routes[`market/${id}`] = {
    title: m.title,
    description: m.description,
    canonical: `${BASE_URL}/market/${id}`,
    jsonld: MARKET_JSONLD[id],
  };
}

// ── "A vs B" pages ─────────────────────────────────────────────────────────────
for (const pair of JSON.parse(readFileSync(join(root, 'src/data/comparisons.json'), 'utf8'))) {
  routes[`compare/${pair.slug}`] = { ...compareMeta(pair), canonical: `${BASE_URL}/compare/${pair.slug}` };
}

// ── Vendor profile pages ───────────────────────────────────────────────────────
const profileKeys = JSON.parse(readFileSync(join(root, 'public/vendor-slugs.json'), 'utf8'));
let vendorCount = 0;
const orphans = [];
for (const key of profileKeys) {
  const [catId, slug] = key.split('/');
  if (!CATEGORY_TITLES[catId]) continue;
  // Only emit meta for vendor routes that actually render — i.e. the slug resolves
  // to a real vendor in the category data. Profile-only "orphan" keys 404 on the
  // live React page (VendorDetailPage requires a matching vendor entry), so giving
  // them SEO metadata would advertise a not-found page. Skip them.
  const vendor = vendorBySlug[key];
  if (!vendor) { orphans.push(key); continue; }
  routes[`vendor/${catId}/${slug}`] = {
    ...vendorMeta({ ...vendor, hasPricing: key in pricingBySlug, startingPrice: pricingBySlug[key]?.startingPrice }),
    canonical: `${BASE_URL}/vendor/${catId}/${slug}`,
  };
  vendorCount++;
}

writeFileSync(join(root, 'public/route-meta.json'), JSON.stringify(routes, null, 0) + '\n');
console.log(`✓ Generated route-meta.json — ${Object.keys(routes).length} routes (${vendorCount} vendor profiles)`);
if (orphans.length) {
  console.log(`  ⚠ Skipped ${orphans.length} orphan profile keys (no matching vendor → page 404s): ${orphans.join(', ')}`);
}
