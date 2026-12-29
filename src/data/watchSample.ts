/*
  The public Competitor Watch sample, shown at /advisory/sample. Public facts only.
  Drafted with scripts/competitor-watch.ts, then written by hand. Every URL must also be in
  eventSources.json (tested), so the sample follows the same rule as paid work.
*/

export interface WatchItem {
  /** YYYY-MM-DD */
  date: string;
  what: string;
  source: { name: string; url: string };
  why: string;
  consider: string;
}

export interface WatchRival {
  name: string;
  /** "category/vendor-slug" */
  key: string;
  items: WatchItem[];
  /** Said plainly when there is nothing to report. */
  quiet?: string;
}

export const watchSample: { month: string; reader: string; summary: string; rivals: WatchRival[] } = {
  month: "November 2026",
  reader: "an AI security-operations vendor that sells to large companies and is considering US federal work",
  summary:
    "Federal sales were the theme. Torq and 7AI announced FedRAMP certification a day apart, so two of your five rivals can now sell where you can't. Decide whether federal is still in your plan.",
  rivals: [
    {
      name: "7AI",
      key: "secops/7ai",
      items: [
        {
          date: "2026-11-16",
          what: "Achieved FedRAMP Class D (High) certification, working with Knox Systems.",
          source: { name: "7AI", url: "https://blog.7ai.com/7ai-fedramp-class-d-high" },
          why: "Class D is FedRAMP's highest class. 7AI now meets a requirement you don't, including for the most sensitive systems.",
          consider: "Set a date to decide whether to pursue certification. Ask Knox Systems what its route costs and how long it takes.",
        },
      ],
    },
    {
      name: "Exaforce",
      key: "secops/exaforce",
      items: [
        {
          date: "2026-11-16",
          what: "Launched ExaU, which lets each security practitioner build their own AI agents. It is included in the platform.",
          source: {
            name: "Exaforce",
            url: "https://www.exaforce.com/press-release/exaforce-launches-exau-ai-agent-team-for-every-security-practitioner",
          },
          why: "Buyers can now get custom agents from Exaforce without buying a separate product.",
          consider: "If you charge extra for custom agents, prepare your answer before a buyer raises it.",
        },
      ],
    },
    {
      name: "Torq",
      key: "secops/torq",
      items: [
        {
          date: "2026-11-09",
          what: "Named Peter Polizzi, formerly of HashiCorp and Splunk, president and COO.",
          source: {
            name: "Channel Insider",
            url: "https://www.channelinsider.com/channel-business/vendor-leadership-and-partner-programs/torq-peter-polizzi-president-coo-ai-soc/",
          },
          why: "The role covers acquisitions and growth through channel partners, so expect Torq to court resellers.",
          consider: "Speak to your most important partners now, before Torq does.",
        },
        {
          date: "2026-11-17",
          what: "Achieved FedRAMP Class C (Moderate) certification through Constellation GovCloud.",
          source: { name: "Torq", url: "https://torq.io/news/torq-fedramp/" },
          why: "US federal agencies can now adopt Torq. With 7AI, that makes two rivals ahead of you in this market.",
          consider: "Both rivals used a partner. Compare Constellation GovCloud with Knox Systems before planning to certify alone.",
        },
      ],
    },
    {
      name: "Daylight",
      key: "secops/daylight",
      items: [
        {
          date: "2026-11-10",
          what: "Raised an $80M Series B led by Goldman Sachs Alternatives, bringing total funding to $120M.",
          source: {
            name: "Daylight, via Newswire",
            url: "https://www.newswire.com/news/as-ai-threats-surge-daylight-raises-80m-led-by-goldman-sachs-22887006",
          },
          why: "Daylight sells AI agents together with human experts, so it can win buyers who don't want to run the software themselves.",
          consider: "In deals against Daylight, explain early who does the work: your software, your people or the customer's team.",
        },
      ],
    },
    {
      name: "Simbian",
      key: "secops/simbian",
      items: [],
      quiet: "No launch, funding or pricing change found this month.",
    },
  ],
};
