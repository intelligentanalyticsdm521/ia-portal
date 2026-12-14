// idaNeedsYou.ts - Ask IDA's "Needs you" (MOCKUP_IDA_CHAT_2026-11-16 question 3, built 16 Nov 2026 with its
// Recommended answer (b): EVERYTHING waiting for the owner's OK, one list to clear from anywhere, matching
// plan row 2.4 "approvals surface in IDA and the Command Center"; Brandon may change it to (a) chats only).
//
// Three sources, read together, each failing on its own line (never a silent empty list):
//   From your chats    the permission cards still waiting (LUMEN GET /argus/do/waiting, 16 Nov 2026),
//                      each with the chat it was asked in (the chats document's do_conversation_id)
//   From your agents   each product's waiting drafts (ARION, SPARK, OLIVER ?waiting=1, the same reads as
//                      Automations & Integrations > Workflows > Needs you: lib/team.ts mergeNeedsYou)
//   From workflows     each flow's send-day approvals and runs held at an agent's decision step
//                      (platform /me/flows, lib/flowDefinition.ts flowNeedsYou) and the website chat
//                      workflow's held steps (LUMEN /argus/workflows/needs-you)
// Automations & Integrations > Workflows > Needs you and Home's "IDA, this morning" are unchanged; this list reads the
// same waiting items. An answer given here goes through the same route the item's own page uses.
//
// The store is one per business for the page load (the bubble's count, the panel and the full chat draw
// the same list): read once when something first asks for it, again on reload (after an answer, or when
// the list is opened and the last read is a minute old). No polling.
//
// PURE but for the store's promises (no React, no DOM): hooks/useIdaNeedsYou.ts gives it the API clients.
import type { NeedsYouRow, AgentKey } from "./team";
import { agentOfRow, agentRoute, heldWordsOf, isHeldRow } from "./team";
import { draftKindOf } from "./draftPreview";
import type { FlowNeedsYouItem } from "./flowDefinition";
import type { NeedsYouItem as ChatWorkflowItem } from "./chatWorkflows";
import { NEEDS_YOU_ROUTE, heldSentence } from "./chatWorkflows";
import type { PermissionRequest, WaitingCard, WaitingPage } from "./argusDo";
import { ROUTED_PRODUCTS, productOfTool, type RoutedProduct } from "./idaRouting";
import { brandCounts, cardWhen, type Band, type Batch } from "./handoffBatches";

export type NeedsFrom = "chat" | "agent" | "workflow";

/**
 * What kind of thing waits (the Type filter, 9 Dec 2026: Needs you was one mixed list of 92 items, Codex r8).
 * An agent's draft is a blog post, a social post, an email or a reply; the rest are asks from chats, workflow steps and drafts from AI apps.
 */
export type NeedsType = "blog" | "social" | "email" | "reply" | "ask" | "workflow" | "handoff";
export const NEEDS_TYPES: ReadonlyArray<{ key: NeedsType; label: string }> = Object.freeze([
  { key: "blog", label: "Blog posts" },
  { key: "social", label: "Social posts" },
  { key: "email", label: "Emails" },
  { key: "reply", label: "Replies" },
  { key: "ask", label: "Asks from chats" },
  { key: "workflow", label: "Workflow steps" },
  { key: "handoff", label: "Drafts from AI apps" },
] as Array<{ key: NeedsType; label: string }>);

export type NeedsAction =
  /**
   * owner (17 Nov 2026): a card a consultant's IDA sent to this business's owner (answered on the card: Approve,
   * the second yes, Decline). waitingOn: the consultant's own view of it ("Waiting on Nathan"; Take it back).
   */
  | { kind: "permission"; request: PermissionRequest; conversationId: string | null; chatId: string | null; owner?: boolean; waitingOn?: string | null }
  | { kind: "review"; href: string; openHref: string | null; openLabel: string | null; editHref?: string | null }
  | { kind: "approval"; flowId: string; approvalId: string }
  | { kind: "decision"; flowId: string; runId: string }
  | { kind: "held"; runId: string }
  | { kind: "open"; href: string }
  /** IDA runs your social media (question 8): a week of social drafts, approved as one (Approve the week). */
  | { kind: "week"; start: string; outputIds: string[]; href: string }
  /**
   * AI hand-off batches (approved 16 Nov 2026, walks/MOCKUP_AI_HANDOFF_BATCHES_2026-11-16.html section 2): ONE card per
   * batch of drafts from the person's own AI app, an import or our seeding. Open the drafts (Social Hub > Drafts, the
   * batch's list) and Not now. No approve-all here.
   */
  | { kind: "batch"; batchId: string; chip: string; referenceOnly: boolean; homes: Array<{ words: string; href: string }>; brand: Array<{ band: Band; words: string }>; planLine: string | null; notLoaded: string[]; href: string };

export interface NeedsItem {
  /** Unique in the list. */
  key: string;
  from: NeedsFrom;
  /** The product the work is in (its color), when it can be told. */
  product: RoutedProduct | null;
  /** What waits ("Send "Snow routes are open" to 42 people"). */
  title: string;
  /** One more line, when there is one ("Okafor, Brandt, Lee, Ruiz"). */
  sub: string | null;
  /** Where it came from and when ("Chat "Open snow season" · 2 h ago"). */
  source: string;
  at: string | null;
  action: NeedsAction;
  /** What kind of thing it is (the Type filter). Read from the action when absent. */
  type?: NeedsType;
  /** Held by a check it failed: the owner reads what was found and changes the words (the Held filter counts exactly these). */
  held?: boolean;
  /** Why it is held, in the product's words (shown on the item wherever it says Held). */
  heldWords?: string | null;
}

export const NEEDS_FILTERS: ReadonlyArray<{ key: "all" | NeedsFrom; label: string }> = Object.freeze([
  { key: "all", label: "All" },
  { key: "chat", label: "From your chats" },
  { key: "agent", label: "From your agents" },
  { key: "workflow", label: "From workflows" },
] as Array<{ key: "all" | NeedsFrom; label: string }>);

/** "just now", "12 min ago", "2 h ago", "yesterday", "3 days ago". PURE. */
export function agoWords(iso: string | null | undefined, now: Date = new Date()): string {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return "";
  const min = Math.max(0, Math.round((now.getTime() - t) / 60_000));
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

const withWhen = (words: string, when: string) => (when ? `${words} · ${when}` : words);
const isProduct = (v: unknown): v is RoutedProduct => typeof v === "string" && (ROUTED_PRODUCTS as readonly string[]).includes(v);

/**
 * Twins leave the list (owner defect 9 Dec 2026: "Plan January 2027 ...?" x8, "Post this on Facebook now?" x8). Two chat cards that are
 * the same ask (same action, same words, same lines) are one: the newest stays, the older is gone. Two agent rows about the same draft
 * (the same link to open it) are one too. LUMEN supersedes twins as they are asked; this keeps the list true for any that were already
 * waiting, so the Needs you count (counts.all) is the length of the list the owner sees. Order is kept. PURE.
 */
export function collapseTwins(items: readonly NeedsItem[]): NeedsItem[] {
  const idOf = (i: NeedsItem): string | null => {
    if (i.action.kind === "permission") {
      const r = i.action.request;
      return `chat|${i.action.owner ? "owner" : "own"}|${r.tool}|${r.title}|${(r.bullets || []).join("|")}`;
    }
    if (i.from === "agent" && i.action.kind === "review" && i.action.openHref) return `draft|${i.action.openHref}`;
    return null;
  };
  const newest = new Map<string, NeedsItem>();
  for (const i of items) {
    const id = idOf(i);
    if (id === null) continue;
    const seen = newest.get(id);
    if (!seen || (Date.parse(i.at || "") || 0) > (Date.parse(seen.at || "") || 0)) newest.set(id, i);
  }
  return items.filter((i) => { const id = idOf(i); return id === null || newest.get(id) === i; });
}

/** The chats document's chats, as the list reads them (lib/askArgus.ts Chat). */
export interface ChatLike { id: string; title: string; do_conversation_id?: string | null }

/** From your chats: each waiting card, with the chat it was asked in (newest first). PURE. */
export function chatItems(cards: readonly WaitingCard[], chats: readonly ChatLike[], now: Date = new Date()): NeedsItem[] {
  return [...cards]
    .sort((a, b) => (Date.parse(b.createdAt || "") || 0) - (Date.parse(a.createdAt || "") || 0))
    .map((c) => {
      const chat = c.conversationId ? chats.find((x) => x.do_conversation_id === c.conversationId) || null : null;
      const product = isProduct(c.product) ? c.product : productOfTool(c.request.tool, c.kind);
      return {
        key: `chat:${c.request.id}`,
        from: "chat" as const,
        product,
        title: c.request.title.replace(/\?$/, ""),
        sub: c.request.usageText || null,
        source: withWhen(
          c.owner && c.request.owner ? `From your consultant · ${[c.request.owner.fromName, c.request.owner.fromOrg ? `(${c.request.owner.fromOrg})` : ""].filter(Boolean).join(" ") || "your consultant"}`
            : c.waitingOn ? `Waiting on ${c.waitingOn}`
            : chat ? `Chat "${chat.title}"` : "Asked of IDA",
          agoWords(c.createdAt, now)),
        at: c.createdAt,
        action: {
          kind: "permission" as const, request: c.request, conversationId: c.conversationId, chatId: chat?.id || null,
          ...(c.owner && c.request.owner ? { owner: true } : {}), ...(c.waitingOn ? { waitingOn: c.waitingOn } : {}),
        },
      };
    });
}

const AGENT_PRODUCT: Readonly<Record<AgentKey, RoutedProduct>> = Object.freeze({ arion: "arion", spark: "spark", oliver: "oliver", stella: "stella", argus: "argus" });

/** From your agents: each waiting draft, with Review (its role's Needs you, where it is approved) and its own page. PURE. */
export function agentItems(rows: readonly NeedsYouRow[], now: Date = new Date()): NeedsItem[] {
  return rows.map((r) => {
    const agent = agentOfRow(r);
    const first = (r.links || []).find((l) => l && typeof l.href === "string" && l.href.startsWith("/")) || null;
    const subject = (r.detail?.subject || "").trim();
    return {
      key: `agent:${r.source}:${r.id}`,
      from: "agent" as const,
      product: agent ? AGENT_PRODUCT[agent] : isProduct(r.product) ? r.product : null,
      title: r.summary,
      sub: subject ? `"${subject}"` : null,
      source: withWhen(r.agent_label || (agent ? `${agent.toUpperCase()} agent` : "An agent"), agoWords(r.proposed_at, now)),
      at: r.proposed_at,
      type: draftKindOf(r),
      // One answer for the chip, its count and the card (agent output r4, 9 Dec 2026): a rule's escalation AND a draft that failed its own quality check.
      held: isHeldRow(r),
      heldWords: isHeldRow(r) ? heldWordsOf(r) : null,
      // Review and approve opens THIS draft on its role's page, not the whole queue (Codex r8: it opened 13 items).
      // A held post also carries Edit the words: the same page with the editor already open (Codex 9 Dec 2026 r2: two presses to reach it).
      action: { kind: "review" as const, href: agent ? agentRoute(agent, "needs-you", r.job_key || null, String(r.id)) : NEEDS_YOU_ROUTE, openHref: first?.href || null, openLabel: first?.label || null, ...(agent && isHeldRow(r) && ["blog", "social"].includes(draftKindOf(r)) ? { editHref: `${agentRoute(agent, "needs-you", r.job_key || null, String(r.id))}&edit=1` } : {}) },
    };
  });
}

/**
 * From your agents: one card per hand-off batch still waiting (mockup section 2). The batch is business data, never a
 * chat: its card leaves when every draft in it is approved, skipped or deleted (LUMEN answers only those still waiting).
 * Listed with the agents' drafts (the mockup's list has them side by side). PURE.
 */
export function batchItems(batches: readonly Batch[]): NeedsItem[] {
  return batches.filter((b) => b.waiting > 0).map((b) => ({
    key: `batch:${b.batchId}`,
    from: "agent" as const,
    product: b.homes.length === 1 && b.homes[0].home === "email_campaign" ? "spark" as RoutedProduct : "arion" as RoutedProduct,
    title: b.title,
    sub: null,
    // The chip says where it came from (the card draws it); the line says when and who (19 Nov 2026: it said it twice).
    source: cardWhen(b),
    at: b.createdAt,
    action: {
      kind: "batch" as const, batchId: b.batchId, chip: b.chip, referenceOnly: b.referenceOnly,
      homes: b.homes.map((h) => ({ words: h.words, href: h.href })), brand: brandCounts(b.brand), planLine: b.planLine, notLoaded: b.notLoaded, href: b.href,
    },
  }));
}

/** A flow's product: its first tag that names one, else ARGUS (automations). PURE. */
export function productOfFlow(tags: readonly string[]): RoutedProduct {
  const t = tags.map((x) => String(x).toLowerCase()).find(isProduct);
  return (t as RoutedProduct | undefined) || "argus";
}

/** From workflows: send-day approvals, runs held at an agent's decision step, other held drafts, and the website chat's held steps. PURE. */
export function workflowItems(flows: readonly FlowNeedsYouItem[], chatWorkflows: readonly ChatWorkflowItem[], now: Date = new Date()): NeedsItem[] {
  const out: NeedsItem[] = [];
  for (const f of flows) {
    if (f.kind === "approval") {
      const names = f.people.map((p) => p.name || [p.first_name, p.last_name].filter(Boolean).join(" ") || p.company || "").filter(Boolean);
      out.push({
        key: `flow:${f.approval_id}`, from: "workflow", product: productOfFlow(f.flow.tags),
        title: `${f.held_runs} ${f.held_runs === 1 ? "email is" : "emails are"} held for your OK (${f.send_day})`,
        sub: names.length ? names.slice(0, 6).join(", ") + (names.length > 6 ? `, and ${names.length - 6} more` : "") : null,
        source: `Workflow "${f.flow.name}" · send day`, at: null,
        action: { kind: "approval", flowId: f.flow.flow_id, approvalId: f.approval_id },
      });
    } else {
      out.push({
        key: `run:${f.run_id}`, from: "workflow", product: productOfFlow(f.flow.tags),
        title: `${f.person || f.flow.name} is waiting on ${f.step}`,
        sub: f.sentence,
        source: withWhen(`Workflow "${f.flow.name}"`, agoWords(f.since, now)), at: f.since,
        action: f.decision ? { kind: "decision", flowId: f.flow.flow_id, runId: f.run_id } : { kind: "open", href: NEEDS_YOU_ROUTE },
      });
    }
  }
  for (const c of chatWorkflows) {
    if (c.kind === "held") {
      out.push({
        key: `held:${c.run_id}`, from: "workflow", product: "spark",
        title: heldSentence(c), sub: c.summary_plain,
        source: withWhen(`Workflow "${c.workflow_name}"`, agoWords(c.waiting_since, now)), at: c.waiting_since,
        action: { kind: "held", runId: c.run_id },
      });
    } else {
      const text = String(c.text || "").replace(/\s+/g, " ").trim();
      out.push({
        key: `unmatched:${c.unmatched_id}`, from: "workflow", product: "spark",
        title: "A website chat message needs you", sub: text ? `"${text.length > 120 ? `${text.slice(0, 117)}...` : text}"` : null,
        source: withWhen("Website chat", agoWords(c.at, now)), at: c.at,
        action: { kind: "open", href: NEEDS_YOU_ROUTE },
      });
    }
  }
  return out;
}

/** A week of social drafts as Needs you reads it (arion-api GET /arion/social-week). */
export interface WeekNeeds { start: string; label: string; countsWords: string; usageWords: string; ids: string[]; titles: string[] }

/** Ask IDA > Needs you opened on the agents' drafts only (the same list with the From your agents filter on, and its count). */
export const AGENT_QUEUE_ROUTE = "/app/services/argus_chat?view=needs&from=agent";
/** Home's words for it (agent output r5, 9 Dec 2026: Home > Needs you did not lead to the agents' review queue). */
export const AGENT_QUEUE_LABEL = "Review your agents' drafts";

/** Social Hub > Drafts, where the week is approved one by one (and Approve the week). */
export const SOCIAL_DRAFTS_ROUTE = "/app/services/my_brand_calendar?tab=drafts";

/**
 * From your agents: the week's social drafts as ONE item (mockup section 4: "4 posts for the week of 23 Nov
 * are drafted ... Approve the week · Open in Social Hub"), and the same drafts left out of the agent rows so
 * nothing is listed twice. A week that could not be read leaves the rows as they are (nothing is lost). PURE.
 */
export function weekItem(w: WeekNeeds | null): NeedsItem | null {
  if (!w || !w.ids.length) return null;
  const n = w.ids.length;
  const shown = w.titles.filter(Boolean).slice(0, 2).map((t) => `"${t}"`);
  const more = n - shown.length;
  return {
    key: `week:${w.start}`, from: "agent", product: "arion",
    title: `${n} ${n === 1 ? "post" : "posts"} for the ${w.label.replace(/^Week of /, "week of ")} ${n === 1 ? "is" : "are"} drafted`,
    sub: [shown.length ? `${shown.join(", ")}${more > 0 ? `, and ${more} more` : ""}.` : null, w.usageWords || null].filter(Boolean).join(" ") || null,
    source: "ARION Social Media",
    at: null,
    action: { kind: "week", start: w.start, outputIds: [...w.ids], href: SOCIAL_DRAFTS_ROUTE },
  };
}

/** The agent rows without the week's drafts (they are in the week's item). PURE. */
export function withoutWeek(rows: readonly NeedsYouRow[], w: WeekNeeds | null): NeedsYouRow[] {
  if (!w || !w.ids.length) return [...rows];
  const ids = new Set(w.ids.map((x) => x.toLowerCase()));
  return rows.filter((r) => !(agentOfRow(r) === "arion" && ids.has(String(r.id || "").toLowerCase())));
}

/** The kind of an item: its own `type`, else read from where it came from. PURE. */
export function typeOfItem(i: NeedsItem): NeedsType {
  if (i.type) return i.type;
  if (i.action.kind === "batch") return "handoff";
  if (i.action.kind === "week") return "social";
  if (i.from === "chat") return "ask";
  if (i.from === "workflow") return "workflow";
  return "reply";
}

/** The filters on the full list: where it came from, held or not, the product, the kind (all four combine). */
export interface NeedsSel { from: "all" | NeedsFrom; held: boolean; product: "all" | RoutedProduct; type: "all" | NeedsType }
export const NO_SEL: NeedsSel = Object.freeze({ from: "all", held: false, product: "all", type: "all" }) as NeedsSel;

/** Does the item pass every filter except `skip` (so a group's chips count what picking each would show)? PURE. */
export function passes(i: NeedsItem, sel: NeedsSel, skip: keyof NeedsSel | null = null): boolean {
  if (skip !== "from" && sel.from !== "all" && i.from !== sel.from) return false;
  if (skip !== "held" && sel.held && !i.held) return false;
  if (skip !== "product" && sel.product !== "all" && i.product !== sel.product) return false;
  if (skip !== "type" && sel.type !== "all" && typeOfItem(i) !== sel.type) return false;
  return true;
}
export const filterItems = (items: readonly NeedsItem[], sel: NeedsSel): NeedsItem[] => items.filter((i) => passes(i, sel));

export interface NeedsFacets {
  from: Record<"all" | NeedsFrom, number>;
  held: number;
  product: Array<{ key: RoutedProduct; count: number }>;
  type: Array<{ key: NeedsType; label: string; count: number }>;
}

/** The chips' counts: each group counts the items that pass the OTHER groups. PURE. */
export function facetsOf(items: readonly NeedsItem[], sel: NeedsSel, unreadChats = 0): NeedsFacets {
  // `unreadChats`: chat cards on the server not listed yet (Show more). They are asks from chats; their product is not known, so
  // they are counted only where no product or Held filter could leave them out, so the chips agree with the badge.
  const open = sel.held === false && sel.product === "all";
  const n = (skip: keyof NeedsSel, extra: (i: NeedsItem) => boolean = () => true, chat = false) =>
    items.filter((i) => passes(i, sel, skip) && extra(i)).length + (chat && open && unreadChats > 0 && (skip === "from" || sel.from === "all" || sel.from === "chat") && (skip === "type" || sel.type === "all" || sel.type === "ask") ? unreadChats : 0);
  const products = [...new Set(items.map((i) => i.product).filter((p): p is RoutedProduct => !!p))];
  return {
    from: { all: n("from", () => true, true), chat: n("from", (i) => i.from === "chat", true), agent: n("from", (i) => i.from === "agent"), workflow: n("from", (i) => i.from === "workflow") },
    held: n("held", (i) => !!i.held),
    product: products.map((key) => ({ key, count: n("product", (i) => i.product === key) })),
    type: NEEDS_TYPES.map((t) => ({ ...t, count: n("type", (i) => typeOfItem(i) === t.key, t.key === "ask") })),
  };
}

/** The filters in the address (?from=agent&held=1&product=arion&type=blog), so a link can open a filtered list. PURE. */
export function selFromParams(p: URLSearchParams): NeedsSel {
  const from = p.get("from");
  const product = p.get("product");
  const type = p.get("type");
  return {
    from: from === "chat" || from === "agent" || from === "workflow" ? from : "all",
    held: p.get("held") === "1",
    product: isProduct(product) ? product : "all",
    type: NEEDS_TYPES.some((t) => t.key === type) ? (type as NeedsType) : "all",
  };
}
export function selToParams(sel: NeedsSel): Record<string, string> {
  return {
    ...(sel.from !== "all" ? { from: sel.from } : {}),
    ...(sel.held ? { held: "1" } : {}),
    ...(sel.product !== "all" ? { product: sel.product } : {}),
    ...(sel.type !== "all" ? { type: sel.type } : {}),
  };
}

export interface NeedsCounts { all: number; chat: number; agent: number; workflow: number }

export function countsOf(items: readonly NeedsItem[]): NeedsCounts {
  const n = (f: NeedsFrom) => items.filter((i) => i.from === f).length;
  return { all: items.length, chat: n("chat"), agent: n("agent"), workflow: n("workflow") };
}

/** "All 4", "From your chats 2". */
export function filterLabel(key: "all" | NeedsFrom, counts: NeedsCounts): string {
  const f = NEEDS_FILTERS.find((x) => x.key === key)!;
  return `${f.label} ${counts[key]}`;
}

// -- the shared list --------------------------------------------------------------------------------------

/** What the store reads with (hooks/useIdaNeedsYou.ts makes it from the API clients; a test hands fakes in). */
export interface NeedsReaders {
  /** null: IDA can't do work for this business (no chat cards to read). */
  waiting: (() => Promise<WaitingCard[] | WaitingPage>) | null;
  /** The next page of chat cards (Show more), from the cursor the last page gave; null: the server has no pages. */
  waitingMore?: ((cursor: string) => Promise<WaitingPage>) | null;
  agents: () => Promise<{ rows: NeedsYouRow[]; failures: string[] }>;
  /** failed: how many flows could not be read (said in one line; the rest are listed). */
  flows: (() => Promise<{ items: FlowNeedsYouItem[]; failed: number }>) | null;
  chatWorkflows: () => Promise<ChatWorkflowItem[]>;
  /** Next week's social drafts (IDA runs your social media); null: not offered (no ARION). */
  socialWeek?: (() => Promise<WeekNeeds | null>) | null;
  /** The hand-off batches still waiting (LUMEN GET /api/v1/drafts/batches?waiting=1); null: not offered. */
  handoff?: (() => Promise<Batch[]>) | null;
  chats: () => readonly ChatLike[];
  now?: () => Date;
}

export interface NeedsState {
  items: NeedsItem[];
  /** Goes up by one each time a new list of items or of failures is published (Show more and Read again wait for it). */
  rev: number;
  counts: NeedsCounts;
  loading: boolean;
  loaded: boolean;
  /** One plain line per source that could not be read. */
  failures: string[];
  /** What an answer given here did, by item key (shown on the row until the next read). */
  said: Record<string, { ok: boolean; words: string }>;
  busy: string | null;
  readAt: number;
  /** More chat cards wait on the server than are listed (Show more reads the next page in place). */
  more: boolean;
  loadingMore: boolean;
}

export const EMPTY_NEEDS: NeedsState = Object.freeze({
  items: [], rev: 0, counts: { all: 0, chat: 0, agent: 0, workflow: 0 }, loading: false, loaded: false, failures: [], said: {}, busy: null, readAt: 0, more: false, loadingMore: false,
}) as NeedsState;

export const NEEDS_FAILED = {
  chats: "What your chats are waiting on could not be read just now.",
  flows: "Your workflows could not be read just now.",
  chatWorkflows: "The website chat's held steps could not be read just now.",
  handoff: "The drafts from your AI apps could not be read just now.",
} as const;

export interface NeedsStore {
  get: () => NeedsState;
  subscribe: (fn: () => void) => () => void;
  /** Reads every source (once at a time); `ifOlderThanMs` skips a read newer than that. */
  load: (r: NeedsReaders, ifOlderThanMs?: number) => Promise<void>;
  /** Show more: reads the next page of chat cards and adds it to the list in place (the total, and so the badge, does not change). */
  loadMore: (r: NeedsReaders) => Promise<NeedsPageResult>;
  /** What it holds is out of date: not loaded, so the next load reads and the screen says Loading until it has. */
  stale: () => void;
  /** Runs one answer: busy while it goes, its words kept on the row, then the list read again. */
  act: (r: NeedsReaders, key: string, run: () => Promise<{ ok: boolean; words: string }>) => Promise<void>;
}

/** What one Show more read did: read a page (more follow), read the last page or had none, failed, or another read was running. */
export type NeedsPageResult = "read" | "end" | "failed" | "busy";
/** One Show more read: what it did and the store revision after it (the page it published, or the same one if none). */
export interface NeedsPageRead { outcome: NeedsPageResult; rev: number }

export function createNeedsStore(): NeedsStore {
  let state: NeedsState = { ...EMPTY_NEEDS };
  const subs = new Set<() => void>();
  const set = (patch: Partial<NeedsState>) => { state = { ...state, ...patch, rev: state.rev + (patch.items || patch.failures ? 1 : 0) }; subs.forEach((f) => f()); };
  let reading: Promise<void> | null = null;
  // The chat cards read so far, the server's true total of them and the cursor for the next page (Show more).
  let cards: WaitingCard[] = [];
  let chatTotal = 0;
  let cursor: string | null = null;
  let others: NeedsItem[] = [];
  let chatsOf: () => readonly ChatLike[] = () => [];
  let nowOf: () => Date = () => new Date();
  /** The list from what was read, and the counts with the TRUE total of chat cards (a page is not the total). */
  const compose = (): { items: NeedsItem[]; counts: NeedsCounts } => {
    const items = collapseTwins([...chatItems(cards, chatsOf(), nowOf()), ...others]);
    const unread = Math.max(0, chatTotal - cards.length);
    const counts = countsOf(items);
    return { items, counts: { ...counts, all: counts.all + unread, chat: counts.chat + unread } };
  };
  const store: NeedsStore = {
    get: () => state,
    stale: () => { if (state.loaded) set({ loaded: false, readAt: 0 }); },
    subscribe: (fn) => { subs.add(fn); return () => { subs.delete(fn); }; },
    load: (r, ifOlderThanMs) => {
      if (reading) return reading;
      if (ifOlderThanMs !== undefined && state.loaded && Date.now() - state.readAt < ifOlderThanMs) return Promise.resolve();
      set({ loading: true });
      const now = (r.now || (() => new Date()))();
      reading = (async () => {
        const [w, a, f, c, sw, hb] = await Promise.allSettled([
          r.waiting ? r.waiting() : Promise.resolve([] as WaitingCard[]),
          r.agents(),
          r.flows ? r.flows() : Promise.resolve({ items: [] as FlowNeedsYouItem[], failed: 0 }),
          r.chatWorkflows(),
          r.socialWeek ? r.socialWeek() : Promise.resolve(null),
          r.handoff ? r.handoff() : Promise.resolve([] as Batch[]),
        ]);
        const week = sw.status === "fulfilled" ? sw.value : null;
        const wItem = weekItem(week);
        const failures: string[] = [];
        if (w.status === "rejected") failures.push(NEEDS_FAILED.chats);
        if (a.status === "fulfilled") failures.push(...a.value.failures); else failures.push("What your agents left for you could not be read just now.");
        if (f.status === "rejected") failures.push(NEEDS_FAILED.flows);
        else if (f.value.failed > 0) failures.push(`${f.value.failed} ${f.value.failed === 1 ? "workflow" : "workflows"} could not be read, so ${f.value.failed === 1 ? "it is" : "they are"} not in this list.`);
        if (c.status === "rejected") failures.push(NEEDS_FAILED.chatWorkflows);
        if (hb.status === "rejected") failures.push(NEEDS_FAILED.handoff);
        const page: WaitingPage = w.status !== "fulfilled" ? { cards: [], total: 0, next: null } : Array.isArray(w.value) ? { cards: w.value, total: w.value.length, next: null } : w.value;
        cards = page.cards; chatTotal = Math.max(page.total ?? page.cards.length, page.cards.length); cursor = page.next;
        chatsOf = r.chats; nowOf = () => now;
        others = [
          ...batchItems(hb.status === "fulfilled" ? hb.value : []),
          ...(wItem ? [wItem] : []),
          ...agentItems(a.status === "fulfilled" ? withoutWeek(a.value.rows, week) : [], now),
          ...workflowItems(f.status === "fulfilled" ? f.value.items : [], c.status === "fulfilled" ? c.value : [], now),
        ];
        const { items, counts } = compose();
        set({ items, counts, failures, loading: false, loaded: true, readAt: Date.now(), more: !!cursor, loadingMore: false });
      })().finally(() => { reading = null; });
      return reading;
    },
    loadMore: async (r) => {
      if (!cursor || !r.waitingMore) return "end";
      if (state.loadingMore) return "busy";
      set({ loadingMore: true });
      try {
        const page = await r.waitingMore(cursor);
        const have = new Set(cards.map((c) => c.id));
        cards = [...cards, ...page.cards.filter((c) => !have.has(c.id))];
        if (page.total !== null) chatTotal = Math.max(page.total, cards.length);
        cursor = page.next;
        // The last page: every chat card is read, so the total is what was read (never more than the list can show; r16).
        if (!cursor) chatTotal = cards.length;
        const { items, counts } = compose();
        // A read that works clears the warning a failed one left (Codex built-screen grade r5).
        set({ items, counts, more: !!cursor, loadingMore: false, failures: state.failures.filter((f) => f !== NEEDS_FAILED.chats) });
        return cursor ? "read" : "end";
      } catch {
        set({ loadingMore: false, failures: [...state.failures.filter((f) => f !== NEEDS_FAILED.chats), NEEDS_FAILED.chats] });
        return "failed";
      }
    },
    act: async (r, key, run) => {
      if (state.busy) return;
      set({ busy: key });
      let out: { ok: boolean; words: string };
      try { out = await run(); } catch (err) { out = { ok: false, words: err instanceof Error && err.message ? err.message : "That did not go through. Nothing was changed." }; }
      set({ busy: null, said: { ...state.said, [key]: out } });
      await store.load(r);
    },
  };
  return store;
}

/**
 * The answers given here whose card has since left the list (an Approve, a Decline, a Take it back): their words stay
 * said at the top of the list, or the person would see the card vanish with nothing said (19 Nov 2026,
 * D-IDA-NEEDS-YOU-ANSWER-VANISHES). PURE.
 */
export function answeredGone(state: { items: ReadonlyArray<{ key: string }>; said: Record<string, { ok: boolean; words: string }> }): Array<{ key: string; ok: boolean; words: string }> {
  const listed = new Set(state.items.map((i) => i.key));
  return Object.entries(state.said || {}).filter(([k, v]) => !listed.has(k) && !!v && !!v.words).map(([key, v]) => ({ key, ok: v.ok, words: v.words }));
}

const STORES = new Map<string, NeedsStore>();

/** The business's list for this page load (the bubble, the panel and the full chat share it). */
export function needsStoreFor(businessId: string | null): NeedsStore {
  const k = businessId || "";
  let s = STORES.get(k);
  if (!s) { s = createNeedsStore(); STORES.set(k, s); }
  return s;
}

/** A decision made outside this list (an agent's page, a workflow page): the business's shared list reads again the next
 *  time it is shown, and says Loading until then rather than the old count (UAT click 13 Dec 2026: after approving on
 *  OLIVER - Scheduling, Home said Needs your OK 12 while IDA recommends already said one fewer). */
export function markNeedsStale(businessId: string | null): void {
  STORES.get(businessId || "")?.stale();
}

/** Tests only. */
export function forgetNeedsStores(): void {
  STORES.clear();
}
