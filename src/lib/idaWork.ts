// idaWork.ts - "How IDA did this" (Ask IDA v2, MOCKUP_IDA_CHAT_2026-11-16 question 4, built with its
// Recommended answer "All of it" on 16 Nov 2026; Brandon may change it).
//
//   Where this went     lib/idaRouting.ts (unchanged), the column's first part
//   What IDA looked at  every page, report or list IDA read to answer, with Open when IDA named its page
//                       (LUMEN's sources part `items` since 16 Nov 2026; an older answer's "From: a, b"
//                       line is read name by name, with no Open); "No web pages were used in this chat."
//   What this chat used IDA Basic answers (free: the help answers given on this device and the server's
//                       answers that used none of the month) and IDA Advanced jobs with their share of the
//                       month. Never credits.
//   Rules IDA followed  the What IDA may do lines this chat touched (a card's kind, a done part's kind),
//                       with each line's mode: Always, Ask first or Never on its own
//   The answer's line   "Looked at: ... Show work" on each answer that read something
//
// Nothing here asks a server or a model: it reads the turns the chat already has. PURE.
import type { Part, PermissionMode, PermissionRule, SourceItem } from "./argusDo";
import { DEFAULT_MODES, KIND_LABELS, KIND_LIMITS, limitWords } from "./argusDo";
import { PRODUCT_NAMES, ROUTED_PRODUCTS, productOfHref, type RoutedProduct } from "./idaRouting";

export interface LookedItem {
  /** The thing read, as IDA names it ("SPARK > Sales forecast"). */
  source: string;
  /** Its page in the Portal, when IDA said which one. */
  href: string | null;
  label: string | null;
  /** The product it belongs to (its dot's color), when it can be told. */
  product: RoutedProduct | null;
  /** A web page (only the full page's kept answers can have one). */
  web?: boolean;
}

/** The product a source name or its page belongs to: the page first, then a product named in the words. PURE. */
export function productOfSource(source: string, href: string | null = null): RoutedProduct | null {
  const byHref = productOfHref(href);
  if (byHref) return byHref;
  const s = String(source || "");
  const first = s.split(/[\s>]+/)[0]?.toLowerCase() || "";
  if ((ROUTED_PRODUCTS as readonly string[]).includes(first)) return first as RoutedProduct;
  const named = /\((ARION|SPARK|OLIVER|STELLA|ARGUS|FORGE)\)/.exec(s);
  return named ? (named[1].toLowerCase() as RoutedProduct) : null;
}

/** What one IDA turn read: its sources part's items, or the names on its "From: ..." line. PURE. */
export function lookedAtOfParts(parts: readonly Part[]): LookedItem[] {
  const out: LookedItem[] = [];
  for (const p of parts) {
    if (p.type !== "sources") continue;
    const items: SourceItem[] = p.items && p.items.length
      ? p.items
      : p.text.replace(/^From:\s*/i, "").split(/,\s+/).map((x) => x.trim()).filter(Boolean).map((source) => ({ source, href: null, label: null }));
    for (const it of items) {
      const have = out.find((x) => x.source === it.source);
      if (have) { if (!have.href && it.href) Object.assign(have, { href: it.href, label: it.label, product: have.product || productOfSource(it.source, it.href) }); continue; }
      out.push({ source: it.source, href: it.href, label: it.label, product: productOfSource(it.source, it.href) });
    }
  }
  return out;
}

/** A kept answer's "Sources" (the full page's research answers) as looked-at items. PURE. */
export function lookedAtOfSources(sources: ReadonlyArray<{ title: string; url: string | null; route: string | null; kind: string }> | null | undefined): LookedItem[] {
  return (sources || []).filter((s) => s && s.title).map((s) => ({
    source: s.title, href: s.route || null, label: null, product: productOfSource(s.title, s.route || null), ...(s.kind === "web" ? { web: true } : {}),
  }));
}

/** Every thing a chat read, once each, in the order first read (a later turn naming a page fills it in). PURE. */
export function chatLookedAt(turns: ReadonlyArray<{ from: string; parts?: readonly Part[] }>): LookedItem[] {
  const out: LookedItem[] = [];
  for (const t of turns) {
    if (t.from !== "argus" || !t.parts) continue;
    for (const it of lookedAtOfParts(t.parts)) {
      const have = out.find((x) => x.source === it.source);
      if (!have) out.push({ ...it });
      else if (!have.href && it.href) Object.assign(have, { href: it.href, label: it.label });
    }
  }
  return out;
}

/** "A, B and C". */
function andList(words: readonly string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

/**
 * The line on an answer: "Looked at: SPARK > Sales forecast, OLIVER > Invoices" (up to three things), else
 * "Looked at: 4 things in STELLA, OLIVER, SPARK and ARION" (the mockup's two forms). null: it read nothing. PURE.
 */
export function lookedLine(items: readonly LookedItem[]): string | null {
  if (!items.length) return null;
  if (items.length <= 3) return `Looked at: ${items.map((i) => i.source).join(", ")}`;
  const products = [...new Set(items.map((i) => i.product).filter((p): p is RoutedProduct => !!p))].map((p) => PRODUCT_NAMES[p]);
  return products.length ? `Looked at: ${items.length} things in ${andList(products)}` : `Looked at: ${items.length} things`;
}

// -- What this chat used ---------------------------------------------------------------------------------

export interface ChatUsage {
  /** IDA Basic answers: free. */
  freeAnswers: number;
  /** IDA Advanced: answers that used some of the month. */
  advancedAnswers: number;
  /** Their share of this month's AI usage, in percent; null when it can't be told. */
  ofMonth: number | null;
}

/**
 * A doer chat's use: the server's count (the conversation's usage, kept up by lib/argusDoStore.ts addUsage)
 * plus the free help answers given on this device. null server count (an older server): the help answers
 * only, and the share not known. PURE.
 */
export function chatUsage(entries: ReadonlyArray<{ from: string }>, server: ChatUsage | null): ChatUsage {
  const help = entries.filter((e) => e.from === "help").length;
  if (!server) return { freeAnswers: help, advancedAnswers: 0, ofMonth: null };
  return { freeAnswers: server.freeAnswers + help, advancedAnswers: server.advancedAnswers, ofMonth: server.ofMonth };
}

/** A chat whose answers are kept in the chats document: an answer with credits is IDA Advanced. PURE. */
export function keptChatUsage(messages: ReadonlyArray<{ from: string; credits?: number | null }>): ChatUsage {
  const answers = messages.filter((m) => m.from === "argus");
  const paid = answers.filter((m) => Number(m.credits) > 0).length;
  return { freeAnswers: answers.length - paid, advancedAnswers: paid, ofMonth: paid ? null : 0 };
}

/** "about 0.4%", "less than 0.1%", or "some" when the share can't be told. PURE. */
export function shareWordsOf(ofMonth: number | null): string {
  if (ofMonth === null || !Number.isFinite(ofMonth)) return "some";
  if (ofMonth <= 0) return "none";
  if (ofMonth < 0.1) return "less than 0.1%";
  return `about ${Math.round(ofMonth * 10) / 10}%`;
}

/** The two lines: "IDA Basic · 2 answers, free" and "IDA Advanced · 3 jobs, about 0.4% of this month's AI usage". PURE. */
export function usageLines(u: ChatUsage): { basic: string; advanced: string } {
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  const share = shareWordsOf(u.ofMonth);
  return {
    basic: `IDA Basic · ${n(u.freeAnswers, "answer", "answers")}, free`,
    advanced: u.advancedAnswers === 0
      ? "IDA Advanced · no jobs yet, nothing used"
      : `IDA Advanced · ${n(u.advancedAnswers, "job", "jobs")}, ${share === "some" ? "some" : share} of this month's AI usage`,
  };
}

// -- Rules IDA followed ----------------------------------------------------------------------------------

/** The mode in the column's words (the mockup's "Never on its own"). */
export const RULE_MODE_WORDS: Readonly<Record<PermissionMode, string>> = Object.freeze({ always: "Always", ask: "Ask first", never: "Never on its own" });

export interface RuleLine { kind: string; label: string; mode: PermissionMode; words: string }

/** The What IDA may do kinds a chat touched (its cards and its done work), once each, in order. PURE. */
export function kindsOfTurns(turns: ReadonlyArray<{ from: string; parts?: readonly Part[] }>): string[] {
  const out: string[] = [];
  for (const t of turns) {
    if (t.from !== "argus" || !t.parts) continue;
    for (const p of t.parts) {
      const k = p.type === "permission" ? p.request.kind : p.type === "done" ? p.kind || "" : "";
      if (k && !out.includes(k)) out.push(k);
    }
  }
  return out;
}

/** The kinds whose card asked because the request was over the Always rule's per-day limit, with the numbers (Ask IDA pass 6). PURE. */
export function overOfTurns(turns: ReadonlyArray<{ from: string; parts?: readonly Part[] }>): Record<string, { limit: number; size: number; onCard: number; before: number }> {
  const out: Record<string, { limit: number; size: number; onCard: number; before: number }> = {};
  for (const t of turns) {
    if (t.from !== "argus" || !t.parts) continue;
    for (const p of t.parts) if (p.type === "permission" && p.request.over) out[p.request.kind] = p.request.over;
  }
  return out;
}

/** Each kind with its rule as the business has it (GET /argus/do/permissions), else the default. PURE. */
export function rulesFollowed(kinds: readonly string[], rules: readonly PermissionRule[] | null, over: Readonly<Record<string, { limit: number; size: number; onCard: number; before: number }>> = {}): RuleLine[] {
  return kinds.map((kind) => {
    const r = (rules || []).find((x) => x.kind === kind) || null;
    const mode: PermissionMode = r?.mode || DEFAULT_MODES[kind] || "ask";
    const label = r?.label || KIND_LABELS[kind] || kind;
    // "Turn helpers on or off (follow-ups, reminders)" reads as its first part in the column.
    const short = label.replace(/\s*\([^)]*\)\s*$/, "");
    // An Always with a limit says it (Codex 8 Dec 2026 chase-late-invoices: the card said "more than the Always limit of
    // up to 10 a day" while this column said only "Always").
    const limit = mode === "always" && KIND_LIMITS[kind] ? `, ${limitWords({ kind, limit: r?.limit ?? null }).toLowerCase()}` : "";
    // The card asked because this request was over that limit: said here too, with the same numbers, so the two agree
    // (Codex r7 chase-late-invoices: the card said 14 against 10 a day, this said it followed "Always, up to 10 a day").
    const o = mode === "always" ? over[kind] : undefined;
    const why = o ? `. This request came to ${o.size} today${o.before > 0 ? ` (${o.onCard} on the card + ${o.before} already sent today)` : ""}, over that limit of ${o.limit}, so IDA asked you first instead of following it` : "";
    return { kind, label: short, mode, words: `${short}: ${RULE_MODE_WORDS[mode]}${limit}${why}` };
  });
}


/**
 * One line of an answer's work in How IDA did this, labelled for what it was (ask-ida-pass2-1208 item 7; Codex 8 Dec
 * 2026: "Show me a document preview" read "Started: Showed the 2026-12 content plan"): a card that only SHOWS something
 * is "Shown", never "Started"; the month card is named in words ("December 2026 in the chat"). PURE.
 */
export function startedLine(s: string): { label: "Shown" | "Started"; words: string } {
  const plan = /^Showed the (\d{4})-(0[1-9]|1[0-2]) content plan$/.exec(s);
  if (plan) {
    const month = new Date(Date.UTC(Number(plan[1]), Number(plan[2]) - 1, 15)).toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
    return { label: "Shown", words: `${month} in the chat: its plan, written drafts and pieces waiting for you` };
  }
  if (/^(Showed|Here they are$|Your first draft to read|The questions for |Question \d+ of \d+|The newsletter card$)/.test(s)) return { label: "Shown", words: s.replace(/^Showed /, "") };
  return { label: "Started", words: s };
}

/** One answer's line in How IDA did this (ask-ida-owner-words-1208, Codex 8 Dec 2026). */
export interface AnswerHow { n: number; engine: string; tools: Array<{ words: string; ok: boolean }>; started: string[] }

/**
 * Per answer, newest first (at most 8): IDA Basic (no AI) for a free answer; else the server's how part: which IDA and
 * model, each tool that ran with ok or failed, and the work it started. An older answer without one says so. PURE.
 */
export function answersHow(entries: ReadonlyArray<{ from: string; parts?: readonly Part[] }>): AnswerHow[] {
  const out: AnswerHow[] = [];
  let n = 0;
  for (const e of entries) {
    if (e.from === "help") { n += 1; out.push({ n, engine: "IDA Basic (from the help pages, no AI)", tools: [], started: [] }); continue; }
    if (e.from !== "argus") continue;
    n += 1;
    const how = (e.parts || []).find((p): p is Extract<Part, { type: "how" }> => p.type === "how");
    if (!how) { out.push({ n, engine: "Not recorded for this answer (before 8 Dec 2026)", tools: [], started: [] }); continue; }
    out.push({ n, engine: how.models.length ? `${how.engine} (${how.models.join(", ")})` : how.engine, tools: how.tools.map((t) => ({ words: t.words, ok: t.ok })), started: how.started });
  }
  return out.reverse().slice(0, 8);
}
