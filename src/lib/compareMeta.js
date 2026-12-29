// Search title and description for an "A vs B" page. Plain JS so the page and
// scripts/generate-route-meta.js share one copy.
import { clip } from "./vendorMeta.js";

const MAX_TITLE = 60;
const MAX_DESCRIPTION = 155;

/**
 * @param {{ a: { name: string }, b: { name: string }, answer: string }} pair
 * @returns {{ title: string, description: string }}
 */
export function compareMeta({ a, b, answer }) {
  const versus = `${a.name} vs ${b.name}`;
  const title = [": Pricing, Strengths & Best Fit", ": Pricing & Best Fit", ": Compared", ""]
    .map((ending) => versus + ending)
    .find((t) => t.length <= MAX_TITLE);
  return { title: title ?? clip(versus, MAX_TITLE), description: clip(answer, MAX_DESCRIPTION) };
}
