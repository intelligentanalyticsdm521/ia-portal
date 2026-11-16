// forgePages.ts — teaching copy for the FORGE nav.
//
// Added 2026-09-01. Two of these three pages are honest placeholders and say
// so; writing confident teaching copy for a screen that does nothing yet is how
// a walkthrough starts lying to the reader.
import type { PageContentMap } from "../pageGuide";
import { customReportsPages } from "./customReportsPages";

export const FORGE_PAGES: PageContentMap = {
  forge_catalog: {
    title: "Custom software: when the product doesn't fit the business",
    body:
      "FORGE is where we build software specific to one business, rather than bending a standard product until it almost fits. It lives alongside your other products and shares the same login, data and permissions, so a bespoke tool doesn't become an island your team has to remember separately.",
  },

  // forge_integrations and flow_custom_steps moved to ARGUS > Connections (11 Nov 2026): argusPages.ts.

  // 11 Nov 2026 (approved Settings > IDA): FORGE is the custom software built for a business (the rail's
  // Custom Software). Its first build is HESTIA; a business sees only the software built for it.
  forge_hestia_overview: {
    title: "HESTIA: your custom software",
    body:
      "HESTIA is case management built for a non-profit: the people you serve, the assistance and services they receive, your providers, volunteers, funders and grant applications. The Overview shows them at a glance. Only the software built for your business shows here.",
  },

  // FORGE > Custom Reports (switch on; lib/customReportsHome.ts, Brandon A10-2, 12 Nov 2026): STELLA's
  // five custom report screens, keyed as they were; the same copy STELLA's menu uses (customReportsPages.ts).
  ...customReportsPages("FORGE"),

  forge_coming: {
    title: "The integration hub, not built yet",
    body:
      "The planned home for cross-product integrations and the data plumbing between them. Nothing runs from this page today.",
  },

};
