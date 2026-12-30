/*
  Paid advisory offers for vendors. Hand-edited: the only place prices live.

  Keep this apart from the market data. Nothing here may feed vendor type, order,
  spotlight cards, the market map or any ranking, and nothing in marketData.ts
  should refer to it.
*/

export const CONTACT_EMAIL = "info@aienterpriseit.com";

/** The public editorial policy. Shown on the About and Advisory pages. */
export const POLICY_LINE =
  "We don't accept payment for inclusion, placement or ranking, and advisory clients receive no preferential coverage.";

/** How we handle conflicts of interest. Follows POLICY_LINE wherever it appears. */
export const DISCLOSURE_LINE =
  "We mark profiles of companies we advise or hold an interest in. Where a contract prevents that, we do not update that company's analysis while we work with them.";

/** Our terms for reusing site data. Given to Google as each dataset's licence; the section is on HowWeRankPage. */
export const DATA_TERMS_URL = "https://aienterpriseit.com/market-intelligence/how-we-rank#using-our-data";

export interface Offer {
  id: string;
  name: string;
  /** Shown as written, in US dollars. */
  price: string;
  /** What the price covers, e.g. "per month". */
  priceNote: string;
  audience: string;
  deliverables: string[];
  turnaround: string;
  /** Limits a buyer should know before getting in touch. */
  note?: string;
  /** A public example of the finished work. */
  sample?: { label: string; to: string };
  /** Inactive offers never appear on the site. */
  active: boolean;
}

export const offers: Offer[] = [
  {
    id: "positioning-teardown",
    name: "Positioning teardown",
    price: "$2,000",
    priceNote: "one-off",
    audience: "Vendors who want an outside view of where they stand against their closest rivals.",
    deliverables: [
      "A map of your category and where you sit in it",
      "Your three closest rivals, compared with you",
      "A pricing comparison",
      "One call to go through the findings",
    ],
    turnaround: "Delivery date agreed before you commit",
    active: true,
  },
  {
    id: "competitor-watch",
    name: "Competitor Watch",
    price: "$300",
    priceNote: "per month",
    audience: "Product and marketing teams who need to know what rivals changed, without tracking it themselves.",
    deliverables: [
      "A monthly digest on up to five rivals you name",
      "Product launches, funding and pricing changes",
      "A date and source link for every item",
    ],
    turnaround: "Once a month",
    note: "Starting with three pilot clients.",
    sample: { label: "Read a sample report", to: "/advisory/sample" },
    active: true,
  },
  {
    id: "custom-market-brief",
    name: "Custom market brief",
    price: "$2,000",
    priceNote: "one-off",
    audience: "Teams entering a market, planning a launch or preparing for a board discussion.",
    deliverables: [
      "A 10 to 15 page brief on the question you set",
      "The vendor sheet behind it",
    ],
    turnaround: "Delivery date agreed before you commit",
    note: "Does not include analyst-firm market sizes or user reviews.",
    active: true,
  },
  {
    // Switch on only after the first two offers have sold.
    id: "profile-reprint",
    name: "Profile reprint",
    price: "$500",
    priceNote: "per year",
    audience: "Vendors who want to host a copy of their profile on their own site.",
    deliverables: ["The right to host a frozen, dated copy of your profile"],
    turnaround: "Delivery date agreed before you commit",
    active: false,
  },
];

export const activeOffers = offers.filter((o) => o.active);

export const offerMailto = (offer: Offer) =>
  `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Advisory enquiry: ${offer.name}`)}`;
