// lib/pricingPicker.ts - the pricing page's first step, "start from the job" (option A of
// reviews/MOCKUP_PRICING_PICKER_2026-12-08.html, approved by Brandon 8 Dec 2026 with two asks: a
// white-labeled page for Intelligent Analytics or any agency, and the per-product plan cards with every
// tier's features and add-ons brought back inside the pane). PURE: no React, no window.
//
// Where the words come from (nothing here is invented; the mockup read the same places):
//   src/pages/signup/SignupPage.tsx   ARION Free's lines, the product names, the discovery call
//   src/lib/sparkPlans.ts             SPARK Free and the SPARK tier cards (SPARK_FREE_CARD, SPARK_TIER_CARDS)
//   src/lib/stellaPlans.ts            STELLA Free's words
//   src/lib/argusPlans.ts             ARGUS Free's line and the included-with-your-plan note
//   src/config/railLabels.ts          the menu names (Automations & Integrations, Custom Software)
//   oliver-api lib/signupPricing.js   every plan card and price, read live from /signup/catalog (never here)
// Every amount on the picker is the live catalog's, as on the plan step: no price is written in this file.
//
// Bank sync (8 Dec 2026): Brandon's call on the STELLA bank sync price is pending, so the picker never
// shows a bank sync amount (hidePickerLine). The plan step keeps what it shows today.
import type { PlanCatalogEntry } from "./onboardingApi";
import type { SignupCatalog, OliverPlan } from "./signupCheckout";
import { SPARK_FREE_CARD, SPARK_TIER_CARDS, SPARK_TIERS } from "./sparkPlans";
import { ARGUS_FREE_LINE, ARGUS_INCLUDED_NOTE, ARGUS_YEARLY_SAVES } from "./argusPlans";
import { ARGUS_RAIL_LABEL, FORGE_RAIL_LABEL } from "../config/railLabels";

export type PickerKey = "arion" | "spark" | "oliver" | "stella" | "argus" | "forge_hestia";
export const PICKER_ORDER: readonly PickerKey[] = Object.freeze(["arion", "spark", "oliver", "stella", "argus", "forge_hestia"]);

export interface PickerJob {
  key: PickerKey;
  /** The product's name as the label shows it (FORGE's line adds its own name). */
  name: string;
  line?: string;
  /** The left menu's name for the product. */
  menu: string;
  /** The pill: the job in the owner's words. */
  job: string;
  /** The pane's heading. */
  head: string;
  does: string;
  good: string;
  you: readonly string[];
  /** What you get to start: the plan's name and its lines. */
  startTitle: string;
  start: readonly string[];
  startNote: string;
  /** The start button's words. */
  button: string;
  /** "Goes well with": the other job and why. */
  pair: { key: PickerKey; words: string } | null;
  /** Words that point "Not sure? Tell us what you do" at this job. */
  keywords: readonly string[];
}

// ARION Free's lines are the plan step's own (SignupPage, the ARION Free card).
export const ARION_FREE_LINES: readonly string[] = Object.freeze([
  "1 website on a free address (yourname.idasites.com)",
  "Up to 5 pages in Website Studio",
  "Forms that send your leads to SPARK",
  "Hosting, SSL, basic backups and site health",
]);

export const PICKER_JOBS: Readonly<Record<PickerKey, PickerJob>> = Object.freeze({
  arion: {
    key: "arion", name: "ARION", menu: "Digital Presence",
    job: "Get a website", head: "Get a website and get found online",
    does: "ARION builds your website with AI, hosts it and looks after it. It also shows how people find you on Google, Bing and Apple Maps, and holds the posts and designs you make in your brand.",
    good: "Any business that needs a website, or a better one, and wants to show up when people search.",
    you: ["Get a website built by AI, live in minutes", "Show up on Google with your Business Profile", "Post to your social network on a schedule", "Make designs in your brand with Design Studio"],
    startTitle: "ARION Free: a free website",
    start: [...ARION_FREE_LINES, "Connect and view your Google Business Profile", "1 social network, 10 posts a month"],
    startNote: "A small Built with IDA badge shows on Free. AI is pay as you go.",
    button: "Start a free website",
    pair: { key: "spark", words: "ARION's forms send your leads straight into SPARK." },
    keywords: ["website", "site", "web", "seo", "google", "domain", "online", "social", "instagram", "facebook", "page", "found", "search", "design"],
  },
  spark: {
    key: "spark", name: "SPARK", menu: "CRM & Marketing",
    job: "Find and keep customers", head: "Find new customers and keep the ones you have",
    does: "SPARK keeps everyone you know in one list and sends them what you want them to hear: email campaigns, a newsletter and texts. Forms catch new people, and journeys follow up for you.",
    good: "A business that wants more repeat work and more new leads, without a spreadsheet plus a separate email tool.",
    you: ["Keep every customer and lead in one list", "Send email campaigns and a monthly newsletter", "Catch new people with forms and QR codes", "Let journeys follow up for you (paid plans)"],
    startTitle: "SPARK Free",
    start: SPARK_FREE_CARD.features.filter((f) => !/^Replies go/.test(f)),
    startNote: "On Free your emails go from a shared IDA sender with a Sent with IDA line, and replies go to your own email. No texts and no inbox on Free.",
    button: "Start SPARK Free",
    pair: { key: "arion", words: "No website yet? ARION Free gives you one, and its forms feed SPARK." },
    keywords: ["email", "newsletter", "text", "sms", "crm", "lead", "leads", "marketing", "contacts", "campaign", "follow", "repeat", "customers", "list", "review"],
  },
  oliver: {
    key: "oliver", name: "OLIVER", menu: "Invoicing & Administration",
    job: "Quote, schedule and get paid", head: "Send quotes, run your jobs and get paid",
    does: "OLIVER runs the office side of a service business. Every piece of work follows one line: a customer, a quote, a job, an invoice, then paid. Each step hands off to the next.",
    good: "Service businesses that quote work, do it at the customer's place and bill for it: one person or a whole crew.",
    you: ["Send quotes and proposals customers sign online", "Send invoices with a card payment link", "Put jobs on a calendar and assign your crew (Standard and up)", "Give your crew an app for photos and clocking in (Pro)"],
    startTitle: "OLIVER Free",
    start: ["1 user", "Invoices with card payment links", "Deposits, partial payments and automatic reminders", "Quotes and proposals with e-signature", "25 price book items, 1 document design", "1 GB of storage"],
    startNote: "Jobs and the calendar start on Standard.",
    button: "Start OLIVER Free",
    pair: { key: "stella", words: "On STELLA Standard, paid OLIVER invoices land in your books by themselves." },
    keywords: ["quote", "invoice", "bill", "paid", "payment", "pay", "schedule", "job", "jobs", "crew", "lawn", "clean", "plumb", "hvac", "landscap", "repair", "estimate", "dispatch", "contractor", "field", "snow", "pest", "pool", "handyman", "jobber"],
  },
  stella: {
    key: "stella", name: "STELLA", menu: "Ledger & Reporting",
    job: "Keep the books", head: "Keep your books, next to your jobs",
    does: "STELLA keeps your books. Bank and card lines come in, wait in one Inbox until you say what each one is, and from then on every report reads them: profit and loss, balance sheet, cash flow, sales tax and 1099s.",
    good: "Owners who do their own books, or hand them to an accountant at tax time.",
    you: ["Bring in bank and card statements", "Sort each line once: the Inbox learns your categories", "Track receipts, mileage and bills", "Run P&L, balance sheet, cash flow, sales tax and 1099"],
    startTitle: "STELLA Free",
    start: ["Import bank and card statements (CSV, OFX, PDF)", "Inbox that learns your categories", "Transactions, chart of accounts, vendors with W-9", "Receipts, mileage, bills, personal card tracking", "P&L, balance sheet, cash flow, sales tax, 1099", "Accountant pack, Excel and CSV export"],
    // 8 Dec 2026: no bank sync amount on the picker until Brandon decides (the plan step keeps today's words).
    startNote: "Automatic bank and card sync comes with Standard and up.",
    button: "Start STELLA Free",
    pair: { key: "oliver", words: "Bill customers? OLIVER's paid invoices land in STELLA Standard by themselves." },
    keywords: ["book", "books", "bookkeeping", "accounting", "accountant", "tax", "taxes", "receipt", "expense", "bank", "quickbooks", "profit", "mileage", "1099", "ledger", "p&l"],
  },
  argus: {
    key: "argus", name: "ARGUS", menu: ARGUS_RAIL_LABEL,
    job: "Automate the routine", head: "Let the routine run itself",
    does: "ARGUS runs the routine for you: workflows that act on their own, one list of every setting that runs by itself, and a Needs you list of everything waiting for your OK. It also holds the accounts your products connect.",
    good: "Anyone using another IDA product who wants the busywork to run itself.",
    you: ["Switch on ready-made workflow templates", "See every automatic setting in one list", "Approve what is waiting in Needs you", "Build your own workflows (Standard and up)"],
    startTitle: "ARGUS Free",
    start: ["Workflow templates, ready to use", "Automations: every setting that runs on its own, in one list", "Needs you: everything waiting for your OK", "A health watch over your whole business", "The accounts your products connect: Google, Bing, Stripe and your lead sources"],
    startNote: ARGUS_INCLUDED_NOTE,
    button: "Add ARGUS to my plan",
    pair: null,
    keywords: ["automate", "automation", "automatic", "workflow", "webhook", "connect", "zapier", "routine", "integrat", "busywork", "app", "apps"],
  },
  forge_hestia: {
    key: "forge_hestia", name: "FORGE", line: "HESTIA for Nonprofits", menu: FORGE_RAIL_LABEL,
    job: "Run my nonprofit", head: "Run your nonprofit in one place",
    does: "HESTIA for Nonprofits keeps case management, volunteers, funders and grants in one place, with fundraising on Pro. One price for your whole organization. It is built on FORGE, our custom software line.",
    good: "Nonprofits that serve clients, work with volunteers and report to funders.",
    you: ["Keep clients and case notes", "Track assistance awards and services", "Manage providers and volunteers", "Track funders and grant applications"],
    startTitle: "HESTIA Standard",
    start: ["Clients and case notes", "Assistance awards and services", "Providers and volunteers", "Funders and grant applications"],
    startNote: "Staff users are counted; volunteers are free. There is no free plan.",
    button: "See HESTIA plans",
    pair: null,
    keywords: ["nonprofit", "non-profit", "non profit", "charity", "grant", "grants", "donor", "donation", "volunteer", "case", "church", "foundation", "funder", "ministry", "shelter"],
  },
});

/** A word (or the start of one: "landscap") at the start of a word in what was typed, so "nonprofit" is not "profit". */
const startsAWord = (s: string, w: string): boolean =>
  new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(s);

/** "Not sure? Tell us what you do": the jobs whose words appear in what was typed, in page order. PURE. */
export function matchJobs(q: string): PickerKey[] {
  const s = String(q || "").toLowerCase().trim();
  if (s.length < 3) return [];
  return PICKER_ORDER.filter((k) => PICKER_JOBS[k].keywords.some((w) => startsAWord(s, w)));
}

/** The line under the box. PURE. */
export function matchHint(q: string, hits: readonly PickerKey[]): string {
  if (String(q || "").trim().length < 3) return "Type a few words. We point you at the right job.";
  if (!hits.length) return "No match yet. Try words like website, email, invoice, books, automate or nonprofit.";
  return "Looks like:";
}

/** A line the picker never shows: a bank sync amount (Brandon's call pending, 8 Dec 2026). PURE. */
export function hidePickerLine(line: string): boolean {
  return /bank (and card )?sync/i.test(line) && /\$\s?\d/.test(line);
}

export const money = (n: number): string =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Every catalog the picker reads (the same calls the plan step makes), null while loading or failed. */
export interface PickerCatalogs {
  arion: PlanCatalogEntry[] | null;
  arionSeo: Record<string, { name?: string; pricing?: { monthly_usd?: number | null } | null }> | null;
  spark: SignupCatalog | null;
  oliver: SignupCatalog | null;
  stella: SignupCatalog | null;
  argus: SignupCatalog | null;
  forge_hestia: SignupCatalog | null;
}
export const EMPTY_PICKER_CATALOGS: PickerCatalogs = Object.freeze({
  arion: null, arionSeo: null, spark: null, oliver: null, stella: null, argus: null, forge_hestia: null,
});

const monthlyOf = (row: { monthly_usd?: number | null; pricing?: { monthly_usd?: number | null } | null } | null | undefined): number | null => {
  const v = row?.pricing?.monthly_usd ?? row?.monthly_usd;
  return typeof v === "number" && Number.isFinite(v) ? v : null;
};
const minPositive = (ns: Array<number | null>): number | null =>
  ns.filter((n): n is number => typeof n === "number" && n > 0).sort((a, b) => a - b)[0] ?? null;

/** The lowest paid monthly price a product's catalog holds, or null (not loaded, or none). PURE. */
export function lowestPaid(key: PickerKey, cats: PickerCatalogs): number | null {
  if (key === "arion") return minPositive((cats.arion || []).filter((p) => p.key !== "lite").map((p) => monthlyOf(p)));
  const cat = cats[key];
  if (!cat) return null;
  if (key === "spark") return minPositive((cat.volumes || []).map((v) => monthlyOf(v)));
  return minPositive((cat.plans || []).map((p) => monthlyOf(p)));
}

/** Has the product's catalog answered (so the price line can stop saying Loading)? PURE. */
export function catalogLoaded(key: PickerKey, cats: PickerCatalogs): boolean {
  return key === "arion" ? cats.arion != null : cats[key] != null;
}

/** The pane's price line: the big words and the line under them. PURE. */
export function startPrice(key: PickerKey, cats: PickerCatalogs): { big: string; sub: string } {
  const paid = lowestPaid(key, cats);
  const from = paid != null ? `Paid plans from ${money(paid)}/mo` : "";
  const join = (...parts: string[]) => parts.filter(Boolean).join(". ") + (parts.filter(Boolean).length ? "." : "");
  switch (key) {
    case "arion": return { big: "Free", sub: join("No card needed", from) };
    case "spark": return { big: "Free", sub: join("No card needed", from) };
    case "oliver": return { big: "Free", sub: join("No monthly price. Fees apply on payments received", from) };
    case "stella": return { big: "Free", sub: join("No card needed", from) };
    case "argus": return { big: "Free", sub: join(ARGUS_FREE_LINE, from) };
    case "forge_hestia":
      return paid != null
        ? { big: `${money(paid)}/mo`, sub: "HESTIA for Nonprofits starts here. There is no free plan." }
        : { big: "", sub: "HESTIA for Nonprofits. There is no free plan." };
  }
}

/** One plan card in the pane's Plans and prices tab. */
export interface PickerTier {
  key: string;
  name: string;
  price: string;
  line: string;
  features: string[];
  soon: string[];
}

const cardOf = (p: OliverPlan): PickerTier => {
  const m = monthlyOf(p);
  const free = !!p.free || m === 0;
  return {
    key: p.key,
    name: free ? "Free" : p.name,
    price: free ? "Free" : m != null ? `${money(m)}/mo` : "Price on the next step",
    line: [p.lead, p.description].filter(Boolean).join(" ").trim(),
    features: (p.features || []).filter((f) => !hidePickerLine(f)),
    soon: (p.coming_soon || []).filter((f) => !hidePickerLine(f)),
  };
};

/** Every tier card the plan step shows for a product, with its features, from the same catalogs. PURE. */
export function pickerTiers(key: PickerKey, cats: PickerCatalogs): PickerTier[] {
  if (key === "arion") {
    const free: PickerTier = { key: "lite", name: "Free", price: "Free", line: "Your website on a free IDA address, with a small Built with IDA badge.", features: [...ARION_FREE_LINES], soon: [] };
    const paid = (cats.arion || []).filter((p) => p.key !== "lite").map((p): PickerTier => {
      const m = monthlyOf(p);
      return { key: p.key, name: p.name, price: m != null && m > 0 ? `${money(m)}/mo` : "Price on the next step", line: p.description || "", features: (p.features || []).filter((f) => !hidePickerLine(f)), soon: [] };
    });
    return [free, ...paid];
  }
  if (key === "spark") {
    const cat = cats.spark;
    const vol = lowestPaid("spark", cats);
    const free: PickerTier = { key: "lite", name: "Free", price: "Free", line: "No card needed.", features: [...SPARK_FREE_CARD.features], soon: [] };
    const tiers = SPARK_TIERS.map((t): PickerTier => {
      const fee = t === "standard" ? 0 : monthlyOf(cat?.featureAddons?.[t]);
      const unavailable = t !== "standard" && cat != null && fee == null;
      const price = vol == null || unavailable ? "Price on the next step" : `From ${money(vol + (fee || 0))}/mo`;
      return {
        key: t, name: SPARK_TIER_CARDS[t].name, price,
        line: t === "standard" ? "Pick how much you send. Standard comes with every amount." : "A flat monthly amount on top of how much you send.",
        features: [...SPARK_TIER_CARDS[t].features], soon: [],
      };
    });
    return [free, ...tiers];
  }
  return (cats[key]?.plans || []).map(cardOf);
}

/** The add-ons and notes under a product's plan cards (prices from the catalog). PURE. */
export function pickerAddOns(key: PickerKey, cats: PickerCatalogs): string[] {
  const out: string[] = [];
  if (key === "arion") {
    const seo = cats.arionSeo || {};
    const parts = ["essentials", "growth", "authority"].map((k) => {
      const m = monthlyOf(seo[k]);
      const name = k.charAt(0).toUpperCase() + k.slice(1);
      return m != null && m > 0 ? `${name} ${money(m)}/mo` : null;
    }).filter(Boolean);
    out.push(parts.length ? `SEO add-on, beside any plan: ${parts.join(", ")}.` : "SEO add-on, beside any plan: Essentials, Growth or Authority.");
  } else if (key === "spark") {
    const leads = cats.spark?.leads || {};
    const parts = Object.values(leads).map((l) => {
      const m = monthlyOf(l);
      return m != null && m > 0 ? `${l.name} ${money(m)}/mo (${l.included} leads)` : l.name;
    });
    if (parts.length) out.push(`Leads add-on: ${parts.join(", ")}.`);
    out.push(SPARK_FREE_CARD.side);
  } else if (key === "oliver") {
    out.push("Card payments: fees apply on payments received. The fees page has the rates.");
  } else if (key === "stella") {
    out.push("Automatic bank and card sync comes with Standard and up. When a paid plan ends, your books move to STELLA Free and everything stays.");
  } else if (key === "argus") {
    out.push(ARGUS_INCLUDED_NOTE);
  } else if (key === "forge_hestia") {
    if (cats.forge_hestia?.note) out.push(cats.forge_hestia.note);
  }
  out.push(`${ARGUS_YEARLY_SAVES} on the next step.`);
  return out.filter((l) => !hidePickerLine(l));
}

// ── WHITE LABEL (Brandon 8 Dec 2026: "we need a white labeled one for Intelligent Analytics or any agency") ──
// The pricing page wears the address's white label, the SAME record the sign-in page wears (config/brand.ts
// SIGN_IN_WHITE_LABELS, picked by the host in BRAND_HOSTS / VITE_BRAND_HOSTS): IDA AI on app.getida.ai, Intelligent
// Analytics on portal.intelligentanalyticsdm.com, and a future agency by adding its record and host line. Nothing new
// is keyed here; this only turns that record into the page's header and button colors.

/** The parts of the sign-in white label the pricing page reads (config/brand.ts SignInLook). */
export interface PricingWhiteLabelIn {
  whiteLabelKey: string;
  name: string;
  logo: string;
  primary: string;
  primaryHover: string;
  look: { theme: "light" | "midnight"; background: string; text: string; muted: string; link: string; headingFont: string };
}

export interface PricingBrandLook {
  key: string;
  name: string;
  logo: string;
  /** Show the name beside the logo: a mark-only logo (IDA AI's), or an agency with no logo of its own. */
  showName: boolean;
  headerBg: string;
  headerText: string;
  headerMuted: string;
  headerLink: string;
  /** The start buttons and the picked pill's ring. */
  accent: string;
  accentHover: string;
  /** Links on the light page body. */
  link: string;
  headingFont: string;
}

/** The pricing page's look from the address's white label. `ownLogo` = the record names its own logo. PURE. */
export function pricingBrandLook(wl: PricingWhiteLabelIn, ownLogo: boolean): PricingBrandLook {
  const midnight = wl.look.theme === "midnight";
  return {
    key: wl.whiteLabelKey,
    name: wl.name,
    logo: wl.logo,
    showName: midnight || !ownLogo,
    headerBg: wl.look.background,
    headerText: wl.look.text,
    headerMuted: wl.look.muted,
    headerLink: wl.look.link,
    accent: wl.primary,
    accentHover: wl.primaryHover,
    // The midnight look's link color is for a dark page; the body is light, so links take the brand's button color.
    link: midnight ? wl.primary : wl.look.link,
    headingFont: wl.look.headingFont,
  };
}

/** "See all ARION plans and add-ons": the button that opens today's plan step. PURE. */
export function seePlansWords(key: PickerKey): string {
  return key === "forge_hestia" ? "See all HESTIA plans" : `See all ${PICKER_JOBS[key].name} plans and add-ons`;
}
