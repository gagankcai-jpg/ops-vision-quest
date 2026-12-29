/*
  Client and interest disclosures. EDITED BY HAND ONLY: no script, scheduled refresh or
  AI session should change this file (.claude/settings.json blocks Claude from editing it).

  This repo and the site are public. Add an entry only with the company's written permission
  to be named. If a contract requires privacy, add nothing here and follow
  decisions/private/confidential-client-checklist.md.

  A disclosure is a label. It must never affect vendor type, order, spotlight cards, the
  market map or any ranking.

  Keep this a plain list: `npm run build` reads it and fails on a bad entry. A company with
  profiles in two markets needs one entry for each.

  Example:
    {
      key: "secops/example-vendor",          // "category/vendor-slug", as in the page address
      type: "client",
      from: "2027-01",                       // YYYY-MM
      public_note: "We advise this company on positioning.",
    },
*/

export type DisclosureType = "client" | "investment" | "former_client";

export interface Disclosure {
  key: string;
  type: DisclosureType;
  /** YYYY-MM */
  from: string;
  /** YYYY-MM. Required for former_client, not allowed for client. */
  to?: string;
  public_note: string;
}

export const disclosures: Disclosure[] = [];
