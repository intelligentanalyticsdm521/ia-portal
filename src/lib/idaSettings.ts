// idaSettings.ts - Settings > IDA (Brandon, 11 Nov 2026, approved mockup
// walks/MOCKUP_IDA_SETTINGS_2026-11-11.html, with one change: "IDA's helpers" is "Agents").
//
// Brandon, 11 Nov 2026: "IDA = AI, platforms = agents, correct?" IDA is the AI you talk to;
// ARION, SPARK, OLIVER, STELLA, FORGE and ARGUS are the agents she calls. ARGUS is also the
// backend (Workflow Builder, webhooks, automations, health and security) and the integrations
// agent. Settings > IDA has five pages, each its own row in the Settings menu (12 Nov 2026, the
// approved walks/MOCKUP_IDA_SETTINGS_NAV_SIMPLE_2026-11-11.html: "We don't have more then what 6
// things in a sub nav, 8 if you have too"; the five tabs became the five rows, no tab strip, and
// the agents' jobs left the menu for cards on the Agents page):
//
//   What IDA may do       every agent's actions for IDA, grouped by product and area, each
//                         Always / Ask first / Never, a default, and a limit where it can't be
//                         undone. A line with nothing behind it yet says Coming and has no switch.
//   Agents                a card per platform agent with its jobs inside (the old ARGUS > Agents rows)
//   How IDA works for you the plan, how she talks, what she can see
//   Usage and limits      this month's AI usage
//   What IDA did          the finished work and what allowed it
//
// The page is a view of the Settings page's catalog key (argus_settings, gate-exempt when ARGUS is
// off), as Ask IDA is a view of argus_chat: /app/services/argus_settings?view=ida&tab=<tab>. The
// old What IDA may do address (?view=permissions) and the Agents Overview (argus_agents) land here.
//
// The registry below mirrors LUMEN src/services/argus/doer/registry.js (the rules the server
// enforces). The server's answer wins: each rule it sends carries its product and area, so a new
// line added there shows here without a new screen; this list orders the page and fills in a
// line an older server does not send.
//
// PURE: no React, no MSAL, no import.meta, so test/ida-settings.test.mjs imports it directly.
import type { PermissionMode, PermissionRule } from "./argusDo";

// -- the pages and their menu rows -------------------------------------------------------------------

export const IDA_SETTINGS_KEY = "argus_settings";
export const IDA_SETTINGS_VIEW = "ida";
export const IDA_SETTINGS_ROUTE = `/app/services/${IDA_SETTINGS_KEY}?view=${IDA_SETTINGS_VIEW}`;
export const IDA_SETTINGS_TITLE = "IDA";
export const IDA_SETTINGS_CRUMB = "Settings > IDA";

/**
 * The five pages of Settings > IDA, in the menu's order. Each is one row of the Settings menu
 * (components/SubNav.tsx writes them out for the help index; a test compares them). `id` is the
 * row's own name and its tour stop (settings.<id>): What IDA may do keeps ida_settings, the id the
 * one IDA settings row had, so a saved tour link or Ask IDA answer still starts there.
 * The address keeps ?tab= (saved links, tours and answers land on the same page).
 */
export type IdaTab = "do" | "connect" | "agents" | "about" | "voice" | "usage" | "log";
/**
 * Connect your AI (16 Nov 2026, walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html, drawn right under What IDA
 * may do) is the sixth row, shown only where its switch is on (components/SubNav.tsx connectAi; LUMEN
 * GET /argus/connect-ai). Six rows: "6 things in a sub nav, 8 if you have too" (12 Nov 2026).
 */
export const IDA_PAGES: ReadonlyArray<{ key: IdaTab; label: string; id: string }> = Object.freeze([
  { key: "do", label: "What IDA may do", id: "ida_settings" },
  { key: "connect", label: "Connect your AI", id: "ida_connect" },
  { key: "agents", label: "Agents", id: "ida_agents" },
  { key: "about", label: "How IDA works for you", id: "ida_about" },
  // IDA voice phase 2 (10 Dec 2026, approved reviews/IDA_VOICE_SIMPLE_CALIBRATION_2026-12-10.md): how IDA writes and
  // what posts look like, ranked by the owner; Re-run lives here. The seventh row ("8 if you have too", 12 Nov 2026).
  { key: "voice", label: "Voice", id: "ida_voice" },
  { key: "usage", label: "Usage and limits", id: "ida_usage" },
  { key: "log", label: "What IDA did", id: "ida_log" },
] as Array<{ key: IdaTab; label: string; id: string }>);

/** The page's name (its menu row's words). */
export function idaPageLabel(tab: IdaTab): string {
  return IDA_PAGES.find((p) => p.key === tab)?.label || IDA_PAGES[0].label;
}

/** ?tab= -> the page (no tab, or one this page does not have, is What IDA may do). */
export function idaTabFrom(v: string | null | undefined): IdaTab {
  return IDA_PAGES.some((t) => t.key === v) ? (v as IdaTab) : "do";
}

/** A page's address. What IDA may do is the page's own address with tab=do. */
export function idaTabRoute(tab: IdaTab): string {
  return `${IDA_SETTINGS_ROUTE}&tab=${tab}`;
}

export const IDA_PERMISSIONS_ROUTE = idaTabRoute("do");
export const IDA_AGENTS_ROUTE = idaTabRoute("agents");

/**
 * Where an old address lands (a saved link, an alert, an Ask IDA answer, a tour):
 *   /app/services/argus_settings?view=permissions  -> What IDA may do
 *   /app/services/argus_agents                     -> Agents (the Overview's new home)
 * null when the address is not an old one.
 */
export function idaOldLinkTarget(serviceKey: string | null | undefined, search: string): string | null {
  const q = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  if (serviceKey === IDA_SETTINGS_KEY && q.get("view") === "permissions") return IDA_PERMISSIONS_ROUTE;
  if (serviceKey === "argus_agents") return IDA_AGENTS_ROUTE;
  return null;
}

// -- What IDA may do: the registry -------------------------------------------------------------------

/** The agents IDA calls, in the page's order. "ida" holds what IDA does in every product. */
export type IdaProduct = "ida" | "arion" | "spark" | "oliver" | "stella" | "forge" | "argus";
export const IDA_PRODUCTS: readonly IdaProduct[] = Object.freeze(["ida", "arion", "spark", "oliver", "stella", "forge", "argus"] as IdaProduct[]);
export const IDA_PRODUCT_NAME: Readonly<Record<IdaProduct, string>> = Object.freeze({
  ida: "Every product", arion: "ARION", spark: "SPARK", oliver: "OLIVER", stella: "STELLA", forge: "FORGE", argus: "ARGUS",
});

/** The four things IDA never does on her own, whatever is set (LUMEN registry.js OWNER_ALWAYS). */
export const OWNER_ALWAYS: Readonly<Record<string, string>> = Object.freeze({
  users: "Users and sign-in", delete: "Deleting data", bank: "Paying out of the bank", billing: "Plans and billing",
});
export const OWNER_ALWAYS_NOTE = "Always asks the owner, whatever is set: users and sign-in, deleting data, paying out of the bank, plans and billing.";
export const PERMISSIONS_PAGE_INTRO = "What each agent can do for IDA, grouped by area. Defaults are set for you; change any line. Anything that cannot be undone needs a limit before it can be Always. A line marked Coming is listed so you can see what is next; it has no switch until IDA can do it.";
export const COMING_WORDS = "Coming";
/**
 * A line IDA asks about EVERY time (LUMEN registry eachTime: Save your plan, Save your Social plan, Close a
 * month's books): no Always, no standing rule, so no switch; the line says so instead.
 */
export const EACH_TIME_WORDS = "Asks you each time";

export interface RegistryLine {
  kind: string;
  label: string;
  default: PermissionMode;
  live: boolean;
  fixed?: boolean;
  guard?: string | null;
  note?: string | null;
  limitLabel?: string | null;
  /**
   * PLAN_IDA_WORK 7.6: Coming here, live when the SERVER says so (its own switch, IDA_WEBSITE_CHANGES):
   * the one exception to "the server can never make a Coming line live", for a line behind a switch.
   */
  serverSwitch?: boolean;
  /** Ask first or Never only (each one waits for the owner's own press): no Always button. */
  noAlways?: boolean;
  /** What happens when a consultant's IDA works in your business (17 Nov 2026); the server's words win. */
  inClient?: string;
  /** Asked every time (LUMEN eachTime): no switch, no standing rule; the server sends no rule for it. */
  eachTime?: boolean;
}
export interface RegistryArea { area: string; lines: RegistryLine[] }

/** "When a consultant's IDA works in your business" (the approved mockup's column, 17 Nov 2026). */
export const IN_CLIENT_HEAD = "When a consultant's IDA works in your business";
export const IN_CLIENT_OWNER = "The owner approves";
export const IN_CLIENT_NAMED = "Done, with the consultant's name on it";
export const IN_CLIENT_LOOKUPS = "Done, on the consultant's look-ups";

const on = (kind: string, label: string, def: PermissionMode, extra: Partial<RegistryLine> = {}): RegistryLine => ({ kind, label, default: def, live: true, ...extra });
const soon = (kind: string, label: string, def: PermissionMode = "ask", extra: Partial<RegistryLine> = {}): RegistryLine => ({ kind, label, default: def, live: false, ...extra });

export const IDA_REGISTRY: Readonly<Record<IdaProduct, RegistryArea[]>> = Object.freeze({
  ida: [
    { area: "Answers and drafts", lines: [
      on("read", "Look at your business's data and answer", "always", { fixed: true, note: "Free" }),
      on("draft", "Write drafts in any product (nothing is sent)", "always", { note: "Drafts wait for you" }),
      // 19 Nov 2026 (Brandon: "IDA only does the work when the business asks it to"): the morning summary's AI lines
      // are written only when the owner sets this to Always (LUMEN lib/argusDoSummaryRunner.js). Never by default.
      on("ida.morning_summary", "Write a morning summary of yesterday with AI", "never", { note: "Always writes it each morning; otherwise none is written" }),
      // AI hand-off batches (Brandon 16 Nov 2026, questions 3 and 10): LUMEN's registry lines, kept in step here.
      on("draft.handoff", "Save drafts from your AI apps (nothing is sent)", "always", { note: "Free, up to 100 a day; drafts wait for you" }),
      on("draft.rewrite", "Put a rewrite on a draft", "ask", { eachTime: true }),
    ] },
    { area: "Agents", lines: [
      on("helpers.turn_on", "Switch on an agent's job", "ask", { note: "Starts as Ask me first" }),
      // IDA as your manager (16 Nov 2026): "Save your plan" is asked EVERY time.
      on("manager.plan_save", "Save your plan", "ask", { eachTime: true }),
    ] },
  ],
  arion: [
    { area: "Website", lines: [
      on("website.edit", "Edit pages (you approve each change)", "always", { note: "Changes wait for your Approve" }),
      // 17 Nov 2026 (D-ASK-IDA-POST-CATEGORY-MISROUTE): LUMEN change_post_terms, Ask first; Undo puts the old names back.
      on("website.post_terms", "Change a post's categories and tags", "ask"),
      soon("arion.posts_menus", "Edit posts and menus"),
      // 7.6 (16 Nov 2026): live with LUMEN's IDA_WEBSITE_CHANGES; Ask first or Never, never Always.
      soon("website.publish", "Publish website changes", "ask", { serverSwitch: true, noAlways: true }),
      soon("arion.shop_add", "Add products to the IDA Shop"),
    ] },
    { area: "Social", lines: [
      // IDA runs your social media (Brandon 16 Nov 2026, question 7): live, every business starts at Ask me first.
      on("arion.social_post", "Write and schedule posts", "ask", { note: "Approve the week, or each post" }),
      // Question 3: the Social plan steers every post, so IDA asks EVERY time; Undo puts the one before back.
      on("social.plan_save", "Save your Social plan", "ask", { eachTime: true }),
      // "Plan my December posts" (D-IDA-PLAN-REQUEST-GOT-DRAFT-PICKER, 20 Nov 2026): asked EVERY time; nothing is written or published.
      on("content.plan_month", "Plan a month of posts", "ask", { eachTime: true }),
      // Post your words now (ask-ida-pass3 line in LUMEN's registry): asked EVERY time on a card.
      on("social.post_now", "Post your words to social now", "ask", { eachTime: true }),
      soon("arion.social_reply", "Reply to comments"),
    ] },
    { area: "Reviews and Google profile", lines: [soon("arion.review_reply", "Reply to reviews"), soon("arion.google_update", "Update hours, photos and posts on Google")] },
    { area: "SEO and ads", lines: [soon("arion.seo_fix", "Fix SEO issues on the site"), soon("arion.ad_spend", "Start or change ad spend", "never")] },
  ],
  spark: [
    // 17 Nov 2026 ("Your IDA, working in a client's business"): "Add customers and contacts" replaces the Coming line
    // "Add and update contacts, tags and lists"; Coming until Request 2 builds its door.
    { area: "Contacts", lines: [soon("contact.add", "Add customers and contacts", "always", { inClient: IN_CLIENT_NAMED }), soon("spark.contacts_merge", "Merge duplicates")] },
    { area: "Campaigns", lines: [
      on("send.campaign", "Schedule email campaigns", "ask", { limitLabel: "Most people per send", inClient: IN_CLIENT_OWNER }),
      // ask-ida-pass3-1208: archive campaigns (nothing is deleted; Undo restores them), asked first by default.
      on("spark.campaign_archive", "Archive email campaigns", "ask", { note: "Nothing is deleted; Undo restores them" }),
      soon("spark.text_campaign", "Send text campaigns", "never"),
    ] },
    { area: "Sales", lines: [
      soon("spark.deal_move", "Move deals through the pipeline", "always"),
      on("send.inquiry_reply", "Answer new inquiries", "ask", { limitLabel: "Most per day", inClient: IN_CLIENT_OWNER }),
      soon("spark.landing_page", "Build landing pages"),
      soon("maps.measure", "Measure a property on the map", "always", { note: "Uses look-ups", inClient: IN_CLIENT_LOOKUPS }),
    ] },
  ],
  oliver: [
    { area: "Quotes and proposals", lines: [
      on("send.proposal", "Send proposals", "ask", { limitLabel: "Most per proposal", inClient: IN_CLIENT_OWNER }),
      soon("template.create", "Create proposal templates", "always", { inClient: IN_CLIENT_NAMED }),
    ] },
    { area: "Invoices and payments", lines: [
      on("send.invoice", "Send invoices", "ask", { limitLabel: "Most per invoice", inClient: IN_CLIENT_OWNER }),
      // The approved mockup's default: Always, up to 10 a day (LUMEN carries the default limit).
      on("send.invoice_reminder", "Send payment reminders", "always", { limitLabel: "Most per day", inClient: IN_CLIENT_OWNER }),
      soon("money.refund", "Refunds", "never"),
    ] },
    { area: "Jobs and crew", lines: [
      // 17 Nov 2026 ("Your IDA, working in a client's business", Request 1): LUMEN add_contractor and invite_crew.
      // An invite is a sign-in for a new person: guarded, so never Always.
      on("crew.add_contractor", "Add crew members and contractors", "ask", { inClient: IN_CLIENT_OWNER }),
      on("crew.invite", "Invite crew to the crew app", "ask", { guard: "users", note: "Never Always: users and sign-in", inClient: IN_CLIENT_OWNER }),
      // IDA moves jobs (approved 9 Dec 2026): each move waits for the owner's Move these; Ask first or Never, no Always.
      on("oliver.job_schedule", "Move jobs to another day (you approve each move)", "ask", { noAlways: true, note: "Customers are emailed the new time; each move waits for your Move these", inClient: IN_CLIENT_OWNER }),
      soon("oliver.crew_assign", "Assign crew"), soon("oliver.on_my_way", "Text customers on-my-way", "always"),
    ] },
  ],
  stella: [
    { area: "Books", lines: [
      on("internal.bank_lines", "Sort bank lines into categories", "always", { note: "Internal only" }),
      soon("stella.match_payments", "Match payments to invoices", "always"),
      soon("stella.monthly_reports", "Run and send monthly reports"),
      // STELLA's month close: closing locks a month, so it is the owner's OK EACH TIME. Undo reopens the month.
      on("books.close_month", "Close a month's books", "ask", { eachTime: true }),
    ] },
    { area: "Bills", lines: [soon("stella.bills_enter", "Enter bills from email"), soon("stella.bills_pay", "Pay bills", "ask", { guard: "bank" })] },
  ],
  forge: [
    { area: "Custom software", lines: [soon("forge.software_work", "Look up and update records in your custom software")] },
  ],
  argus: [
    { area: "Workflows", lines: [soon("argus.workflow_build", "Build a workflow you asked for", "always"), soon("argus.workflow_switch", "Switch a workflow on or off")] },
    { area: "Connections", lines: [soon("argus.app_reconnect", "Reconnect an app that dropped"), soon("argus.app_connect", "Connect a new app", "never")] },
  ],
});

/** Every registry line, flat, with its product and area. */
export function registryLines(): Array<RegistryLine & { product: IdaProduct; area: string }> {
  return IDA_PRODUCTS.flatMap((p) => IDA_REGISTRY[p].flatMap((a) => a.lines.map((l) => ({ ...l, product: p, area: a.area }))));
}

/** One line on the page: the registry's words with the server's rule (mode, limit, who set it) when it sent one. */
export interface IdaLine {
  kind: string; label: string; area: string; live: boolean; fixed: boolean; guard: string | null; note: string | null; limitLabel: string | null; rule: PermissionRule | null; noAlways?: boolean;
  /** "The owner approves" and the like (the consultant column); null when the row says nothing. */
  inClient: string | null;
  /** Asked every time (LUMEN eachTime): no switch, no standing rule. */
  eachTime?: boolean;
}
export interface IdaProductBlock { product: IdaProduct; name: string; areas: Array<{ area: string; lines: IdaLine[] }>; live: number; always: number; coming: number }

const asProduct = (v: unknown): IdaProduct | null => (IDA_PRODUCTS as readonly string[]).includes(String(v)) ? (v as IdaProduct) : null;

/**
 * The page's blocks: the registry in order, each line with the server's rule; a rule the
 * registry does not list goes in its product and area (a new line on the server, no new
 * screen). A line is live only when both sides say so (a Coming line never gets a switch),
 * and a live line the server did not send is shown as it is set by default. PURE.
 */
export function idaBlocks(rules: readonly PermissionRule[]): IdaProductBlock[] {
  const byKind = new Map(rules.map((r) => [r.kind, r]));
  const blocks: IdaProductBlock[] = IDA_PRODUCTS.map((p) => ({
    product: p, name: IDA_PRODUCT_NAME[p], live: 0, always: 0, coming: 0,
    areas: IDA_REGISTRY[p].map((a) => ({
      area: a.area,
      lines: a.lines.map((l) => {
        const r = byKind.get(l.kind) || null;
        // A line behind the server's own switch is live only when the server says it is (7.6).
        const live = l.serverSwitch ? r?.live === true : l.live && (r ? r.live !== false : true);
        const noAlways = !!(l.noAlways || r?.noAlways);
        return { kind: l.kind, label: r?.label || l.label, area: a.area, live, fixed: !!l.fixed, guard: r?.guard ?? l.guard ?? null, note: r?.note ?? l.note ?? null, limitLabel: r?.limitLabel ?? l.limitLabel ?? null, rule: r, ...(noAlways ? { noAlways } : {}), ...(l.eachTime ? { eachTime: true } : {}), inClient: r?.inClient ?? l.inClient ?? null };
      }),
    })),
  }));
  const known = new Set(registryLines().map((l) => l.kind));
  for (const r of rules) {
    if (known.has(r.kind)) continue;
    const p = asProduct(r.product);
    if (!p || !r.area) continue;
    const b = blocks.find((x) => x.product === p)!;
    let a = b.areas.find((x) => x.area === r.area);
    if (!a) { a = { area: r.area, lines: [] }; b.areas.push(a); }
    a.lines.push({ kind: r.kind, label: r.label, area: r.area, live: r.live === true, fixed: r.fixed === true, guard: r.guard ?? null, note: r.note ?? null, limitLabel: r.limitLabel ?? null, rule: r, inClient: r.inClient ?? null });
  }
  for (const b of blocks) {
    const lines = b.areas.flatMap((a) => a.lines);
    b.live = lines.filter((l) => l.live).length;
    b.coming = lines.length - b.live;
    b.always = lines.filter((l) => l.live && !l.eachTime && (l.rule ? l.rule.mode : registryDefault(l.kind)) === "always").length;
  }
  return blocks;
}

/** A line's own default from the registry (null: not a registry line). PURE. */
export function registryDefault(kind: string): PermissionMode | null {
  return registryLines().find((l) => l.kind === kind)?.default ?? null;
}

/** "4 things IDA can do, 1 on Always, 6 coming". */
export function blockWords(b: Pick<IdaProductBlock, "live" | "always" | "coming">): string {
  const parts = [`${b.live} ${b.live === 1 ? "thing" : "things"} IDA can do`, `${b.always} on Always`];
  if (b.coming > 0) parts.push(`${b.coming} coming`);
  return parts.join(", ");
}

/** The words a guarded line shows instead of a switch. */
export function guardWords(guard: string | null | undefined): string | null {
  return guard && OWNER_ALWAYS[guard] ? "Always asks you" : null;
}

// -- Agents: each platform agent with its jobs -------------------------------------------------------

export type IdaAgent = "arion" | "spark" | "oliver" | "stella" | "forge" | "argus";
export const IDA_AGENTS: readonly IdaAgent[] = Object.freeze(["arion", "spark", "oliver", "stella", "forge", "argus"] as IdaAgent[]);
export const IDA_AGENT_NAME: Readonly<Record<IdaAgent, string>> = Object.freeze({
  arion: "ARION", spark: "SPARK", oliver: "OLIVER", stella: "STELLA", forge: "FORGE", argus: "ARGUS",
});
/** What each agent does when IDA calls it (Brandon, 11 Nov 2026). */
export const IDA_AGENT_LINE: Readonly<Record<IdaAgent, string>> = Object.freeze({
  arion: "Your digital presence: website, Social Hub, blog, reviews, search and ads.",
  spark: "Your customers and marketing: contacts, campaigns and sales.",
  oliver: "Your office: quotes, invoices, jobs and crew.",
  stella: "Your books: bank lines, bills and reports.",
  forge: "Works in the custom software built for your business, like HESTIA.",
  argus: "Automations and connections: workflows, webhooks, health and security, and your outside apps.",
});
export const AGENTS_PAGE_INTRO = "IDA hands steady work to an agent's job. Each job follows the rules in What IDA may do. Open a job to switch it on and to choose Ask me first or Automatic.";
export const NO_JOBS_WORDS = "No jobs yet.";
/** The brief card at the top of the Agents page (the approved simple mockup's words). */
export const BRIEF_TITLE = "Tell your agents about the business";
export const BRIEF_LINE = "Services, prices, service area and how you talk. Every agent reads it before it works.";
export const BRIEF_OPEN_WORDS = "Open the brief";
/** "2 jobs, 1 on" under an agent's name on its card. */
export function jobsWords(jobs: number, on: number): string {
  return `${jobs} ${jobs === 1 ? "job" : "jobs"}, ${on} on`;
}
/** The Agents row's Needs you count: every job's added up. PURE. */
export function needsTotal(counts: Readonly<Record<string, number>>, roles: readonly string[]): number {
  return roles.reduce((n, r) => n + (Number(counts[r]) > 0 ? Number(counts[r]) : 0), 0);
}
/** The Research job works inside Ask IDA (its status chip). */
export const IN_ASK_IDA_WORDS = "In Ask IDA";
export const BACK_TO_AGENTS_WORDS = "Back to Agents";

// -- How IDA works for you, Usage and limits ---------------------------------------------------------

export const IDA_PLAN_WORDS = Object.freeze({
  basic: "IDA Basic on every plan: answers, guides and drafts, free.",
  advanced: "IDA Advanced: IDA does the work for you and uses your AI usage. She says roughly how much and waits for your OK before she does anything.",
});
export const IDA_TALKS_WORDS = "IDA writes in your business's voice, from your Brand kit.";
export const IDA_VOICE_WORDS = "Talk to IDA (voice): coming soon.";
export const IDA_SEES_WORDS = "Every product you have, for answers and work. Bank details and passwords never.";
export const USAGE_FREE_WORDS = "IDA Basic answers are free and do not count.";
export const USAGE_FULL_RULE = "When this month's usage is used up, IDA stops and asks: work waits until the month starts again or you add a boost. Nothing is charged automatically.";

// -- What IDA did ------------------------------------------------------------------------------------

export interface IdaHistoryRow { id: string; at: string | null; what: string; product: IdaProduct | null; status: "done" | "undone" | "failed" | "not_done"; allowedBy: string; detail: IdaHistoryDetail | null }
/** The detail pane of a row (LUMEN doer/history.js): what IDA tried, the result in plain words, what to do next on a failure. */
export interface IdaHistoryDetail { action: string; target: string; result: string; next: string | null }

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => !!v && typeof v === "object" && !Array.isArray(v);
const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** GET /argus/do/actions: { data: { rows } } -> the rows, read defensively. PURE. */
export function readHistory(body: unknown): IdaHistoryRow[] {
  const d = isRec(body) && "data" in body ? (body as Rec).data : body;
  const rows = isRec(d) && Array.isArray(d.rows) ? d.rows : Array.isArray(d) ? d : [];
  const out: IdaHistoryRow[] = [];
  for (const r of rows) {
    if (!isRec(r) || !s(r.what)) continue;
    const st = s(r.status);
    out.push({
      id: s(r.id) || String(out.length), at: s(r.at) || null, what: s(r.what), product: asProduct(r.product),
      status: st === "done" || st === "undone" || st === "failed" ? st : "not_done", allowedBy: s(r.allowedBy),
      detail: isRec(r.detail) ? { action: s(r.detail.action), target: s(r.detail.target), result: s(r.detail.result), next: s(r.detail.next) || null } : null,
    });
  }
  return out;
}

/** One page of What IDA did: the rows, whether older ones are left, and the cursor to ask for them (Rest r2, 9 Dec 2026). PURE. */
export interface IdaHistoryPage { rows: IdaHistoryRow[]; hasMore: boolean; next: string | null; failed: number | null }
export function readHistoryPage(body: unknown): IdaHistoryPage {
  const d = isRec(body) && "data" in body ? (body as Rec).data : body;
  const more = isRec(d) && d.hasMore === true;
  const failed = isRec(d) && typeof d.failed === "number" && d.failed >= 0 ? d.failed : null;
  return { rows: readHistory(body), hasMore: more, next: more ? s(isRec(d) ? d.next : "") || null : null, failed };
}

/** The filters above the list (the same row as the workflow history: Search, What happened, From day, To day). */
export interface IdaHistoryFilter { text: string; failedOnly: boolean; from: string; to: string }
export const NO_IDA_HISTORY_FILTER: IdaHistoryFilter = { text: "", failedOnly: false, from: "", to: "" };
export const historyFiltering = (f: IdaHistoryFilter) => f.text.trim() !== "" || f.failedOnly || f.from !== "" || f.to !== "";
/** "2026-11-06" -> the instant that day starts on this person's clock. */
const dayStart = (ymd: string): Date | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH_WORD = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
/**
 * A date typed into the search ("Nov 6", "6 Nov", "November 6, 2026", "2026-11-06", "11/6") is a day, not words to find
 * (Codex rest r3: the search must find "Nov 6"): it becomes that day on this person's clock and the rest stays the search. PURE.
 * A year left off is this year, or last year when this year's date has not come yet.
 */
export function splitDateWords(text: string, now: Date = new Date()): { rest: string; day: Date | null } {
  const make = (y: number | null, m: number, d: number): Date | null => {
    let year = y ?? now.getFullYear();
    let day = new Date(year, m, d);
    if (day.getMonth() !== m || day.getDate() !== d) return null;
    if (y === null && day.getTime() > now.getTime() + 86400000) { year -= 1; day = new Date(year, m, d); }
    return day;
  };
  const mon = (w: string) => MONTHS.indexOf(w.slice(0, 3).toLowerCase());
  const forms: Array<[RegExp, (m: RegExpExecArray) => Date | null]> = [
    [/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/, (m) => make(Number(m[1]), Number(m[2]) - 1, Number(m[3]))],
    [new RegExp(String.raw`\b${MONTH_WORD}\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b`, "i"), (m) => make(m[3] ? Number(m[3]) : null, mon(m[1]), Number(m[2]))],
    [new RegExp(String.raw`\b(\d{1,2})(?:st|nd|rd|th)?\s+${MONTH_WORD}\b(?:,?\s+(\d{4}))?`, "i"), (m) => make(m[3] ? Number(m[3]) : null, mon(m[2]), Number(m[1]))],
    [/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/, (m) => make(m[3] ? Number(m[3]) : null, Number(m[1]) - 1, Number(m[2]))],
  ];
  for (const [re, toDay] of forms) {
    const m = re.exec(text);
    const day = m ? toDay(m) : null;
    if (m && day) return { rest: (text.slice(0, m.index) + " " + text.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim(), day };
  }
  return { rest: text.trim(), day: null };
}

/** The filters as the query LUMEN reads: From day starts that day, To day runs to the end of that day; a date in the search is that one day. PURE. */
export function historyQueryFor(f: IdaHistoryFilter, before: string | null = null, now: Date = new Date()): { before: string | null; from: string | null; to: string | null; failedOnly: boolean; q: string } {
  const typed = splitDateWords(f.text, now);
  let from = dayStart(f.from);
  let to = dayStart(f.to);
  if (to) to.setDate(to.getDate() + 1);
  if (typed.day) { from = typed.day; to = new Date(typed.day); to.setDate(to.getDate() + 1); }
  return { before, from: from ? from.toISOString() : null, to: to ? to.toISOString() : null, failedOnly: f.failedOnly, q: typed.rest };
}
export const HISTORY_NONE_WORDS = "Nothing matches. Change or clear the search.";
export const HISTORY_END_WORDS = "That is everything IDA has done for you.";

/** "Today 9:12", "Yesterday", "Nov 9". PURE. */
export function whenWords(iso: string | null, now: Date = new Date()): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = (x: Date) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (day(d) === day(now)) return `Today ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
  if (day(d) === day(y)) return "Yesterday";
  return d.toLocaleDateString("en-US", d.getFullYear() === now.getFullYear() ? { month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "numeric" });
}

/**
 * What IDA did: one row's words, the same on the table and the phone card. PURE.
 * PBP-31 (28 Nov 2026 decisions, Wave 7): a failed step reads "SPARK could not be reached. Not done.", never
 * "connect ECONNREFUSED 127.0.0.1:4999 (SPARK) Not done." LUMEN says it in plain words (doer/plainFailure.js);
 * this says it too for a row that still carries a system's error, and names the product once.
 */
export function historyWords(r: Pick<IdaHistoryRow, "what" | "product" | "status">): string {
  const name = r.product && r.product !== "ida" ? IDA_PRODUCT_NAME[r.product] : null;
  const what = r.status === "failed" && RAW_ERROR_RE.test(r.what) ? `${name || "That product"} could not be reached.` : r.what;
  const named = name && !what.includes(name) ? ` (${name})` : "";
  return `${what}${named}${r.status === "undone" ? " Undone." : r.status === "failed" ? " Not done." : ""}`;
}
/** A system's error, not words for a person (LUMEN doer/plainFailure.js RAW_ERROR, the same signs). */
const RAW_ERROR_RE = /\bE(?:CONNREFUSED|CONNRESET|CONNABORTED|TIMEDOUT|HOSTUNREACH|NETUNREACH|NOTFOUND|AI_AGAIN|PIPE|PROTO)\b|\bfetch failed\b|\bsocket hang up\b|\b(?:\d{1,3}\.){3}\d{1,3}:\d{2,5}\b|\blocalhost:\d{2,5}\b|^(?:TypeError|RangeError|SyntaxError|ReferenceError|AbortError|FetchError|Error):/i;

export const HISTORY_EMPTY_WORDS = "Nothing yet. When IDA does work for you, it shows here with what allowed it.";
export const HISTORY_PATH = "/api/v1/argus/do/actions?limit=50";
