// idaRouting.ts - where IDA sent each part of a request (approved mockup
// walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html, Brandon 11 Nov 2026: "Approved").
//
// IDA is the AI the owner talks to (Brandon, 10 Nov 2026: IDA is the "CEO";
// ARGUS becomes automations, infrastructure and the watchdog). Each request is
// routed to the product that does that kind of work, and the chat shows it:
//   the small chat   "IDA asked OLIVER" on an answer that only looked something up
//   every answer     "IDA sent this to" + one card per product, in that product's
//                    color, with its status (Waiting for your OK, Done, Not done)
//   the full page    "Where this went": IDA, then each product the chat reached,
//                    each line opening that item in its own product
//
// Nothing here asks the server anything: the routing is read from the turns the
// doer already sends (LUMEN /api/v1/argus/do, lib/argusDo.ts Part). A permission
// card names its tool and its kind; a done card, a link and a playbook card name
// a Portal page, whose key starts with its product (/app/services/oliver_invoices).
// TOOL_PRODUCT is the twin of LUMEN src/services/argus/doer/tools.js `product`
// (test/ask-ida-routing.test.mjs compares the two when a LUMEN checkout is beside this one).
//
// A request for a product the business does not have (open question 3, built as
// decided: a plain explanation plus a link to that product's plans, no purchase in
// the chat): missingProductFor reads which products the words are for, and
// notOwnedMessage says it plainly with the plans link (lib/productAccess.ts planPagePath).
//
// PURE: no React, no fetch.
import type { Part } from "./argusDo";
import { homeTabHref } from "./homeTabs";

export type RoutedProduct = "arion" | "spark" | "oliver" | "stella" | "argus" | "forge";

/** The mockup's order ("How IDA routes a request"). */
export const ROUTED_PRODUCTS: readonly RoutedProduct[] = Object.freeze(["arion", "spark", "oliver", "stella", "argus", "forge"] as RoutedProduct[]);

export const PRODUCT_NAMES: Readonly<Record<RoutedProduct, string>> = Object.freeze({
  arion: "ARION", spark: "SPARK", oliver: "OLIVER", stella: "STELLA", argus: "ARGUS", forge: "FORGE",
});

/** What each product does, in the mockup's words (the routing table). */
export const PRODUCT_WORK: Readonly<Record<RoutedProduct, string>> = Object.freeze({
  arion: "website, social posts, SEO, Google profile, reviews and ads",
  spark: "customers, email and text campaigns, journeys and leads",
  oliver: "quotes and proposals, jobs, invoices, payments and booking",
  stella: "books, bank activity, expenses and reports",
  argus: "automations, watches and alerts",
  forge: "custom software",
});

/** The doer's action tools and the product each one works in (twin of LUMEN tools.js `product`; turn_on_helper is ARGUS's: helpers are automations). */
export const TOOL_PRODUCT: Readonly<Record<string, RoutedProduct>> = Object.freeze({
  campaigns_list: "spark",
  growth_signals: "spark",
  new_inquiries: "spark",
  overdue_invoices: "oliver",
  invoice_totals: "oliver",
  // ask-ida-pass2-1208: the readers for who owes, jobs, a customer, spending and leads (crew_hours has no product: null).
  who_owes: "oliver",
  jobs_week: "oliver",
  find_customer: "oliver",
  spending: "stella",
  // ask-ida-pass4-1208 added LUMEN's tax_rates reader (STELLA's Sales tax list); its twin here (Ask IDA pass 5: the twin
  // test "D. the sizes and the words" was red on main since).
  tax_rates: "stella",
  leads_summary: "spark",
  bank_inbox: "stella",
  month_close_readiness: "stella",
  time_off_balances: "stella",
  website_pages: "arion",
  website_posts: "arion", // 22 Nov 2026 (D-TESTS-RED-ON-MAIN-1122): the twin map follows LUMEN tools.js (website_posts, close_month, publish_website_change, change_post_terms were missing)
  close_month: "stella",
  publish_website_change: "arion",
  change_post_terms: "arion",
  social_picture: "arion",
  social_week: "arion",
  propose_social_plan: "arion",
  save_social_plan: "arion",
  change_social_draft: "arion",
  approve_social_week: "arion",
  send_invoice_reminders: "oliver",
  create_invoice_draft: "oliver",
  send_invoice: "oliver",
  draft_inquiry_reply: "spark",
  send_inquiry_reply: "spark",
  draft_campaign: "spark",
  schedule_campaign: "spark",
  apply_bank_suggestions: "stella",
  turn_on_helper: "argus",
  change_website_text: "arion",
  add_website_section: "arion",
  add_website_page: "arion",
  refund_payment: "oliver",
  // "Plan my December posts" (D-IDA-PLAN-REQUEST-GOT-DRAFT-PICKER, 20 Nov 2026): ARION's month plan.
  plan_content_month: "arion",
  // ask-ida-pass3-1208: the Call list, archive campaigns, and post your own words now.
  call_list: "spark",
  archive_campaigns: "spark",
  post_social_now: "arion",
  // IDA jobs + weather (9 Dec 2026): the move plan, the Move these card and the forecast at a day's jobs are OLIVER's.
  plan_job_moves: "oliver",
  move_jobs: "oliver",
  jobs_weather: "oliver",
});

/** A permission kind's product, when the tool is not one the Portal knows yet. */
export const KIND_PRODUCT: Readonly<Record<string, RoutedProduct>> = Object.freeze({
  "send.campaign": "spark",
  "send.inquiry_reply": "spark",
  "send.invoice": "oliver",
  "send.proposal": "oliver",
  "send.invoice_reminder": "oliver",
  "money.refund": "oliver",
  "internal.bank_lines": "stella",
  "website.publish": "arion",
  "helpers.turn_on": "argus",
  "spark.campaign_archive": "spark",
  "social.post_now": "arion",
  "content.plan_month": "arion",
  "oliver.job_schedule": "oliver",
});

/** A playbook's job and its product (the proposal job is OLIVER's). */
export const JOB_PRODUCT: Readonly<Record<string, RoutedProduct>> = Object.freeze({ proposal: "oliver" });

/** A page key's first word and its product (my_brand_* pages are ARION's). */
const KEY_PREFIX: Readonly<Record<string, RoutedProduct>> = Object.freeze({
  arion: "arion", spark: "spark", oliver: "oliver", stella: "stella", argus: "argus", forge: "forge", my: "arion",
});

const isProduct = (v: unknown): v is RoutedProduct => typeof v === "string" && (ROUTED_PRODUCTS as readonly string[]).includes(v);

/** "/app/services/oliver_invoices?x=1" -> "oliver"; anything else -> null. */
export function productOfHref(href: string | null | undefined): RoutedProduct | null {
  const m = /^\/app\/services\/([a-z0-9]+)_/i.exec(String(href || ""));
  if (m) return KEY_PREFIX[m[1].toLowerCase()] || null;
  if (/^\/app\/oliver(\/|$)/.test(String(href || ""))) return "oliver";
  if (/^\/app\/spark(\/|$)/.test(String(href || ""))) return "spark";
  return null;
}

export function productOfTool(tool: string | null | undefined, kind?: string | null): RoutedProduct | null {
  return TOOL_PRODUCT[String(tool || "")] || KIND_PRODUCT[String(kind || "")] || null;
}

export function productOfJob(job: string | null | undefined): RoutedProduct | null {
  const j = String(job || "").toLowerCase();
  if (JOB_PRODUCT[j]) return JOB_PRODUCT[j];
  return /proposal|quote|estimate/.test(j) ? "oliver" : null;
}

/**
 * A route's status:
 *   waiting   a card is waiting for the owner's OK
 *   asking    IDA needs an answer before it can save anything (which customer, how big): nothing is saved yet
 *   allowed   the owner allowed it; the work is on its way
 *   done      done (or, for a look-up, read: nothing was changed)
 *   failed    it could not be done
 *   declined  the owner said no
 */
export type RouteStatus = "waiting" | "asking" | "allowed" | "done" | "failed" | "declined";

export const STATUS_WORDS: Readonly<Record<RouteStatus, string>> = Object.freeze({
  waiting: "Waiting for your OK",
  asking: "Waiting for your answer, nothing saved yet",
  allowed: "Allowed",
  done: "Done",
  failed: "Not done",
  declined: "You said no",
});

/** The column's shorter words ("Email draft · needs your OK"). */
export const STATUS_SHORT: Readonly<Record<RouteStatus, string>> = Object.freeze({
  waiting: "needs your OK",
  asking: "needs your answer, nothing saved yet",
  allowed: "allowed",
  done: "done",
  failed: "not done",
  declined: "you said no",
});

/**
 * How a step reads in "How IDA did this" and "Where this went" (Codex r8 chase-late-invoices: "Open Reminders . Done" did not
 * say what it did): a look-up that finished says it looked and changed nothing; any other step keeps its words. PURE.
 */
export function hopWords(h: Pick<RouteHop, "what" | "status" | "lookup">): string {
  if (h.lookup && h.status === "done") return `${h.what.replace(/^Open /, "Looked at ")} · looked it up, nothing was changed`;
  return `${h.what} · ${STATUS_SHORT[h.status]}`;
}

/** The pill on a product's card: a finished look-up says "Looked, nothing changed" rather than "Done". PURE. */
export function hopStatusWords(h: Pick<RouteHop, "status" | "lookup">): string {
  return h.lookup && h.status === "done" ? "Looked, nothing changed" : STATUS_WORDS[h.status];
}

export interface RouteHop {
  product: RoutedProduct;
  /** What went there, in the server's words (the card's title, the done summary, the link's label). */
  what: string;
  status: RouteStatus;
  /** Opens the item in its own product (a Portal path), when there is one. */
  href: string | null;
  /** true: only looked something up (the small chat says "IDA asked"). */
  lookup: boolean;
}

/** How a card was answered (lib/argusDoStore.ts Answered, the part the routing reads). */
export interface AnsweredLike { choice: string; change?: string | null; sending?: boolean; expired?: boolean }

const statusOfAnswer = (a: AnsweredLike | null | undefined): RouteStatus => {
  if (!a || a.sending) return "waiting";
  if (a.expired) return "declined";
  if (a.choice === "no") return "declined";
  return "allowed";
};

/** Every part of one IDA turn that went to a product, in order, one line per product and item. PURE. */
export function routesOfTurn(parts: readonly Part[], answered: Readonly<Record<string, AnsweredLike>> = {}, cards: Readonly<Record<string, unknown>> = {}): RouteHop[] {
  const out: RouteHop[] = [];
  const put = (h: RouteHop) => {
    const same = out.find((x) => x.product === h.product && x.what === h.what);
    if (same) { Object.assign(same, { status: h.status, href: same.href || h.href, lookup: same.lookup && h.lookup }); return; }
    out.push(h);
  };
  const steps = parts.filter((p): p is Extract<Part, { type: "steps" }> => p.type === "steps").flatMap((p) => p.items);
  const dones = parts.filter((p): p is Extract<Part, { type: "done" }> => p.type === "done");
  // LUMEN pushes one step and one done card per action, in the same order (doer/loop.js executeAction).
  const paired = new Set<number>();
  steps.forEach((s, i) => {
    const d = dones[i];
    const href = d?.links[0]?.href || null;
    const product = productOfHref(href);
    if (!product) return;
    if (d) paired.add(i);
    put({ product, what: s.label, status: s.state === "failed" || d?.ok === false ? "failed" : s.state === "working" ? "allowed" : "done", href, lookup: false });
  });
  dones.forEach((d, i) => {
    if (paired.has(i)) return;
    const href = d.links[0]?.href || null;
    const product = productOfHref(href);
    if (product) put({ product, what: d.summary, status: d.ok === false ? "failed" : "done", href, lookup: false });
  });
  for (const p of parts) {
    if (p.type === "permission") {
      const product = productOfTool(p.request.tool, p.request.kind) || productOfHref(p.request.previews[0]?.href);
      if (product) put({ product, what: p.request.title, status: statusOfAnswer(answered[p.request.id]), href: p.request.previews[0]?.href || null, lookup: false });
    } else if (p.type === "card") {
      const product = productOfJob(p.card.job) || productOfHref(p.card.open?.href);
      if (!product) continue;
      // One line per job: the latest card says where the job stands.
      const what = p.card.job || "Proposal";
      const prior = out.findIndex((x) => x.product === product && x.what === what);
      if (prior >= 0) out.splice(prior, 1);
      put({ product, what, status: cards[p.card.id.toLowerCase()] ? "allowed" : p.card.kind === "draft" ? "waiting" : "asking", href: p.card.open?.href || null, lookup: false });
    } else if (p.type === "link") {
      const product = productOfHref(p.href);
      if (product && !out.some((x) => x.product === product && !x.lookup)) put({ product, what: p.label, status: "done", href: p.href, lookup: true });
    }
  }
  return out;
}

/** "IDA asked OLIVER" (only look-ups), "IDA sent this to" (work), or nothing (no product). */
export function routeHeading(hops: readonly RouteHop[]): "asked" | "sent" | null {
  if (!hops.length) return null;
  return hops.every((h) => h.lookup) ? "asked" : "sent";
}

/** The products an answer only looked at, once each, in order. */
export function askedProducts(hops: readonly RouteHop[]): RoutedProduct[] {
  return [...new Set(hops.map((h) => h.product))];
}

/** One turn of a chat, as the column reads it. */
export type RoutedEntry =
  | { from: "you"; text: string }
  | { from: "argus"; parts: readonly Part[] }
  | { from: "help" | "note" };

export interface ChatRouting {
  /** "Read the request: 3 things to do" (never "jobs": Codex 8 Dec 2026 read "found 1 job" beside an answer about 14 scheduled jobs). */
  idaLine: string;
  hops: RouteHop[];
}

/**
 * The whole chat's routing, for "Where this went": every product it reached, a
 * later turn's word on the same item winning (a card waiting, then allowed, then
 * done). null: the chat has not reached a product yet. PURE.
 */
export function chatRouting(entries: readonly RoutedEntry[], answered: Readonly<Record<string, AnsweredLike>> = {}, cards: Readonly<Record<string, unknown>> = {}): ChatRouting | null {
  const hops: RouteHop[] = [];
  for (const e of entries) {
    if (e.from !== "argus") continue;
    for (const h of routesOfTurn(e.parts, answered, cards)) {
      const same = hops.find((x) => x.product === h.product && x.what === h.what);
      if (same) Object.assign(same, { status: h.status, href: h.href || same.href, lookup: same.lookup && h.lookup });
      else hops.push({ ...h });
    }
  }
  if (!hops.length) return null;
  const jobs = hops.length;
  return { idaLine: `Read the request: ${jobs} ${jobs === 1 ? "thing" : "things"} to do`, hops };
}

// -- a product the business does not have ------------------------------------------------------------

/** The words that point a request at one product (the mockup's routing table). The first match wins. */
export const ASK_WORDS: ReadonlyArray<{ product: RoutedProduct; words: RegExp }> = Object.freeze([
  { product: "forge", words: /\b(custom software|custom app|build (me )?(an? )?(app|portal|integration))\b/i },
  { product: "oliver", words: /\b(proposals?|quotes?|estimates?|invoices?|invoic(e|ed|ing)|payments?|jobs?|booking|bookings|appointments?|refunds?)\b/i },
  { product: "stella", words: /\b(books|bookkeeping|bank( lines| activity| account)?|expenses?|ledger|profit and loss|p ?& ?l|balance sheet|tax(es)?)\b/i },
  { product: "spark", words: /\b(campaigns?|newsletters?|email (blast|campaign)s?|text (blast|campaign)s?|journeys?|leads?|inquir(y|ies)|contacts?|crm)\b/i },
  { product: "arion", words: /\b(website|web ?site|web ?page|landing page|blog|social|facebook|instagram|linkedin|posts?|seo|google (business )?profile|reviews?|ads?|advertis(e|ing))\b/i },
  { product: "argus", words: /\b(automations?|automate|watch(es)?|alerts?|remind me every|every (monday|tuesday|wednesday|thursday|friday|saturday|sunday|day|week))\b/i },
]);

/** Every product a request's words are for, in the table's order; none when they do not say. PURE. */
export function productsForAsk(text: string): RoutedProduct[] {
  const t = String(text || "");
  return ASK_WORDS.filter((r) => r.words.test(t)).map((r) => r.product);
}

/**
 * The product to explain instead of asking, when EVERY product the words are for
 * is one the business does not have (a request that also needs a product it has
 * goes ahead; IDA does the part it can). `locked(p)` true = not owned (decided);
 * false or null (not known) = go ahead. PURE.
 */
export function missingProductFor(text: string, locked: (p: RoutedProduct) => boolean | null): RoutedProduct | null {
  const ps = productsForAsk(text);
  if (!ps.length) return null;
  return ps.every((p) => locked(p) === true) ? ps[0] : null;
}

/** IDA's plain answer when the business does not have the product a request needs: no AI usage, nothing bought here. */
export function notOwnedMessage(product: RoutedProduct, plansHref: string): { text: string; cta: { label: string; to: string } } {
  const name = PRODUCT_NAMES[product];
  return {
    text: `That is ${name}'s work (${PRODUCT_WORK[product]}), and your business doesn't have ${name} yet, so IDA can't do it for you. ${name}'s plans show what it adds and what it costs. Nothing was used or charged.`,
    cta: { label: `See ${name}'s plans`, to: plansHref },
  };
}

// -- a chat whose messages are kept in the chats document (the full page's research answers) ----------

/** A kept message, as the column reads it (lib/askArgus.ts ChatMessage). */
export interface KeptMessageLike {
  from: "you" | "argus";
  text: string;
  /** "ARION, Social Media": the agent that answered. */
  by?: string | null;
  links?: ReadonlyArray<{ label: string; to: string }>;
  action?: { words: string; state: string; resultLinks?: ReadonlyArray<{ label: string; to: string }> } | null;
}

const productOfBy = (by: string | null | undefined): RoutedProduct | null => {
  const first = String(by || "").split(/[\s,]+/)[0].toLowerCase();
  return isProduct(first) ? first : null;
};

/** The routing of a chat whose answers are kept in the document: the agent that answered and the work it proposed. PURE. */
export function keptChatRouting(messages: readonly KeptMessageLike[]): ChatRouting | null {
  const hops: RouteHop[] = [];
  for (const m of messages) {
    if (m.from !== "argus") continue;
    const link = m.action?.resultLinks?.[0] || m.links?.[0] || null;
    const product = productOfBy(m.by) || productOfHref(link?.to);
    if (!product) continue;
    const status: RouteStatus = !m.action ? "done"
      : m.action.state === "asking" ? "waiting"
        : m.action.state === "declined" ? "declined"
          : m.action.state === "failed" ? "failed"
            : m.action.state === "sending" ? "allowed" : "done";
    const what = m.action?.words || link?.label || `${PRODUCT_NAMES[product]} answered`;
    const same = hops.find((x) => x.product === product && x.what === what);
    if (same) Object.assign(same, { status, href: link?.to || same.href });
    else hops.push({ product, what, status, href: link?.to || null, lookup: !m.action });
  }
  if (!hops.length) return null;
  return { idaLine: `Read the request: ${hops.length} ${hops.length === 1 ? "thing" : "things"} to do`, hops };
}

// -- Home > Work / Plan / Files (Home build step 3, HOME_TEAM) ------------------------------------------
//
// Approved mockup (Brandon 12 Dec 2026: "otherwise the mockup is approved and ready to code"; "The ask IDA chat
// doesn't need to be re-done ... Just where the actual work it does lives."): the work a chat MADE opens in Home,
// not on a product page. Codex build plan section 6: made items -> Home > Work (keeping where they stand), the
// Strategic Business Plan -> Home > Plan, a chat's look-ups and failed or declined steps stay where they were.
// The product page stays one click away as `record`. useIdaWork applies it only when HOME_TEAM is on. PURE.

/** A route line that opens in Home, with the product page it came from kept as `record`. */
export type HomeRouteHop = RouteHop & { record?: string | null };

/** Where one route line opens in Home, or null when it stays where it was (a look-up, failed, declined). PURE. */
export function homeHopHref(hop: Pick<RouteHop, "status" | "href" | "lookup">): string | null {
  const href = String(hop.href || "");
  if (/^\/app\/services\/argus_chat\?(?:.*&)?view=plan(?:&|$)/.test(href)) return homeTabHref("plan");
  if (hop.lookup) return null;
  if (hop.status === "waiting" || hop.status === "asking") return homeTabHref("work", { chip: "needs" });
  if (hop.status === "allowed") return homeTabHref("work", { chip: "scheduled" });
  if (hop.status === "done") return homeTabHref("work", { chip: "done" });
  return null;
}

/** A chat's routing with each made item opening in Home (the product page kept as record). null stays null. PURE. */
export function homeRouting(routing: ChatRouting | null): ChatRouting | null {
  if (!routing) return null;
  return {
    ...routing,
    hops: routing.hops.map((h): HomeRouteHop => {
      const home = homeHopHref(h);
      return home ? { ...h, href: home, record: h.href } : h;
    }),
  };
}
