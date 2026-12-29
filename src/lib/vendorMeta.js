// Search title and description for a vendor page. Plain JS so the page and
// scripts/generate-route-meta.js share one copy. No year in titles: they would go stale.

const MAX_TITLE = 60;
const MAX_DESCRIPTION = 155;

/** Cut at a word boundary, without a dangling dash or comma. */
export function clip(text, max) {
  if (text.length <= max) return text;
  return text.slice(0, max - 1).replace(/\s+\S*$/, "").replace(/[\s,;:—–-]+$/, "") + "…";
}

/**
 * @param {{ name: string, description: string, hasPricing: boolean, startingPrice?: string }} vendor
 * @returns {{ title: string, description: string }}
 */
export function vendorMeta({ name, description, hasPricing, startingPrice }) {
  const short = name.replace(/\s*\([^)]*\)/g, "").trim();
  const endings = hasPricing
    ? [": Pricing, SWOT & Alternatives", ": Pricing & SWOT Analysis"]
    : [": SWOT Analysis & Alternatives", ": SWOT Analysis"];
  const options = [name + endings[0], name + endings[1], short + endings[0], short + endings[1], short];
  const title = options.find((t) => t.length <= MAX_TITLE) ?? clip(short, MAX_TITLE);

  const price = startingPrice?.replace(/\s*\([^)]*\)/g, "").trim();
  const covers = [
    hasPricing ? (price && price.length <= 32 ? `Pricing: ${price}.` : "How it is priced.") : "",
    "Strengths, weaknesses and alternatives.",
  ].filter(Boolean).join(" ");
  const about = clip(`${name}: ${description.replace(/[.\s]+$/, "")}`, MAX_DESCRIPTION - covers.length - 2);
  return { title, description: `${about}${about.endsWith("…") ? "" : "."} ${covers}` };
}
