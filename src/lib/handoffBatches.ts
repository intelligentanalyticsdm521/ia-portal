// handoffBatches.ts - AI hand-off batches and IDA's own brand check, the Portal's words and rules (16 Nov 2026).
//
// Approved by Brandon 16 Nov 2026, all 13 Recommended answers (walks/MOCKUP_AI_HANDOFF_BATCHES_2026-11-16.html):
// work from a person's own AI app (Connect your AI: ChatGPT, Claude, Grok), an import, or our own seeding lands
// as DRAFTS in its home (Social Hub > Drafts, Website Studio > Posts, SPARK > Campaigns), as ONE batch with
// where it came from and ONE Needs you card. IDA's own brand check scores every draft and learns from the
// person's On brand / Off brand marks. No Ask IDA chat is opened until the person asks for a rewrite.
//
// LUMEN (services/drafts/*, routes/drafts.js) answers:
//   GET  /api/v1/drafts/batches?waiting=1      the Needs you cards
//   GET  /api/v1/drafts/items?batch=<id>       the drafts list
//   GET  /api/v1/drafts/items/:itemId          a draft (Why?, fixes, history)
//   POST /api/v1/drafts/items/:itemId/mark|fix, /api/v1/drafts/approve|skip, /api/v1/drafts/batches/:id/not-now
//   POST /api/v1/drafts/items/:itemId/version { texts, by: "person" }   Edit on a draft: the owner's words, checked again
//   GET  /api/v1/drafts/answers?ask=...        IDA Basic's answers from the records
// PURE: no React, no fetch (components/myBrand/HandoffDraftsList.tsx and HandoffDraftPanel.tsx draw it).

export type Home = "social_post" | "blog_post" | "email_campaign";
export type Band = "on" | "drift" | "off" | "none";
export type Mark = "on" | "off" | null;

export const HANDOFF_ROUTE = "/app/services/my_brand_calendar?tab=drafts";
export const batchHref = (batchId: string) => `${HANDOFF_ROUTE}&batch=${encodeURIComponent(batchId)}`;
export const draftHref = (batchId: string | null, itemId: string) => `${HANDOFF_ROUTE}${batchId ? `&batch=${encodeURIComponent(batchId)}` : ""}&draft=${encodeURIComponent(itemId)}`;

/** The reasons a person can give for Off brand (question 7). */
export const MARK_REASONS = Object.freeze(["Too salesy", "Not how we talk", "Wrong facts", "Too long", "Words we don't use", "Other"] as const);

export const NETWORK_NAMES: Readonly<Record<string, string>> = Object.freeze({ instagram: "Instagram", facebook: "Facebook", linkedin: "LinkedIn", tiktok: "TikTok", x: "X", threads: "Threads", any: "All networks" });
export const HOME_WORDS: Readonly<Record<Home, { one: string; many: string; where: string; short: string }>> = Object.freeze({
  social_post: { one: "social post", many: "social posts", where: "Social Hub > Drafts", short: "Social Hub" },
  blog_post: { one: "blog post", many: "blog posts", where: "Website Studio > Posts", short: "Website Studio" },
  email_campaign: { one: "email", many: "emails", where: "SPARK > Campaigns", short: "SPARK" },
});

export interface HomeLine { home: Home; n: number; words: string; short: string; href: string }
export interface Batch {
  batchId: string;
  title: string;
  /** "From ChatGPT", "Imported", "Written with Claude · reference only". */
  chip: string;
  via: string;
  appName: string | null;
  referenceOnly: boolean;
  createdAt: string | null;
  createdBy: string | null;
  homes: HomeLine[];
  planLine: string | null;
  brand: { on: number; drift: number; off: number; none: number };
  brandLine: string;
  waiting: number;
  needsSite: number;
  notLoaded: string[];
  href: string;
}

/** down: the reason pulled the score down (LUMEN brandCheck/reasons.js); an On brand draft's reasons also say what it does right. */
export interface Reason { key: string; words: string; network?: string | null; down?: boolean }
export interface Fix { key: string; heading: string; before: string; after: string; why: string }

export interface DraftRow {
  itemId: string | null;
  batchId: string | null;
  batchTitle?: string | null;
  home: Home;
  refTable: string | null;
  refId: string | null;
  title: string | null;
  preview: string;
  texts: Record<string, string>;
  series: string | null;
  networks: string[];
  state: "waiting" | "needs_site" | "approved" | "skipped" | "deleted";
  score: number | null;
  band: Band;
  reasons: string[];
  /** The same reasons with what each one is (down: it pulled the score down), so the row says them the way the draft's page does. */
  reasonDetail?: Reason[];
  fixesDone: string[];
  /** The quick fixes it can take now (the "3 fixes" chip). */
  fixCount: number;
  chip: string;
  /** connected_app | import | seed | ida | person */
  from: string;
  referenceOnly: boolean;
  mark: Mark;
  /** The mark as the list was read: the order follows it, so a row stays put under the pointer when it is marked and
   * takes its place at the next read (absent: the mark). */
  markAsRead?: Mark;
  createdAt: string | null;
}

export interface DraftDetail {
  itemId: string;
  batchId: string;
  batchTitle: string;
  home: Home;
  chip: string;
  referenceOnly: boolean;
  texts: Record<string, string>;
  score: number | null;
  band: Band;
  words: string;
  reasons: Reason[];
  fixes: Record<string, Fix[]>;
  fixesDone: string[];
  state: string;
  mark: Mark;
  versions: Array<{ by: string; note: string | null; at: string | null }>;
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const BANDS: readonly Band[] = ["on", "drift", "off", "none"];
const band = (v: unknown, score: number | null): Band => (BANDS.includes(v as Band) ? (v as Band) : bandOf(score));

/** The bands every place uses (the approved mockup): 0.7 and up On brand, 0.5 to 0.7 Some drift, under Off brand. PURE. */
export function bandOf(score: number | null | undefined): Band {
  if (score == null || !Number.isFinite(score)) return "none";
  return score >= 0.7 ? "on" : score >= 0.5 ? "drift" : "off";
}
export function bandWords(b: Band): string {
  return b === "on" ? "On brand" : b === "drift" ? "Some drift" : b === "off" ? "Off brand" : "Not checked";
}
/** "Off brand · 0.38". PURE. */
export function brandChip(score: number | null, b: Band = bandOf(score)): string {
  return score == null ? bandWords(b) : `${bandWords(b)} · ${score.toFixed(2)}`;
}

export function readBatch(v: unknown): Batch | null {
  if (!isObj(v) || !str(v.batchId)) return null;
  const b = isObj(v.brand) ? v.brand : {};
  return {
    batchId: String(v.batchId), title: str(v.title) || "Drafts", chip: str(v.chip) || "Imported", via: str(v.via) || "import",
    appName: str(v.appName), referenceOnly: v.referenceOnly === true, createdAt: str(v.createdAt), createdBy: str(v.createdBy),
    homes: (Array.isArray(v.homes) ? v.homes : []).filter(isObj).map((h) => ({ home: (h.home as Home) || "social_post", n: num(h.n) || 0, words: str(h.words) || "", short: str(h.short) || str(h.words) || "", href: str(h.href) || HANDOFF_ROUTE })),
    planLine: str(v.planLine),
    brand: { on: num(b.on) || 0, drift: num(b.drift) || 0, off: num(b.off) || 0, none: num(b.none) || 0 },
    brandLine: str(v.brandLine) || "", waiting: num(v.waiting) || 0, needsSite: num(v.needsSite) || 0,
    notLoaded: (Array.isArray(v.notLoaded) ? v.notLoaded : []).filter((x): x is string => typeof x === "string"),
    href: str(v.href) || batchHref(String(v.batchId)),
  };
}

export function readRow(v: unknown): DraftRow | null {
  if (!isObj(v)) return null;
  const score = num(v.score);
  const texts: Record<string, string> = {};
  if (isObj(v.texts)) for (const [k, t] of Object.entries(v.texts)) if (typeof t === "string") texts[k] = t;
  return {
    itemId: str(v.itemId), batchId: str(v.batchId), batchTitle: str(v.batchTitle), home: (v.home as Home) || "social_post",
    refTable: str(v.refTable), refId: str(v.refId), title: str(v.title), preview: str(v.preview) || firstLine(Object.values(texts)[0] || ""),
    texts, series: str(v.series), networks: (Array.isArray(v.networks) ? v.networks : []).filter((x): x is string => typeof x === "string"),
    state: (str(v.state) as DraftRow["state"]) || "waiting", score, band: band(v.band, score),
    reasons: (Array.isArray(v.reasons) ? v.reasons : []).map((r) => (typeof r === "string" ? r : isObj(r) ? str(r.words) : null)).filter((x): x is string => !!x),
    ...(Array.isArray(v.reasonDetail) ? { reasonDetail: v.reasonDetail.filter(isObj).map((r) => ({ key: str(r.key) || "", words: str(r.words) || "", network: str(r.network), ...(typeof r.down === "boolean" ? { down: r.down } : {}) })) } : {}),
    fixesDone: (Array.isArray(v.fixesDone) ? v.fixesDone : []).filter((x): x is string => typeof x === "string"),
    fixCount: num(v.fixCount) || 0,
    chip: str(v.chip) || "Imported", from: str(v.from) || "import", referenceOnly: v.referenceOnly === true,
    mark: v.mark === "on" || v.mark === "off" ? v.mark : null, markAsRead: v.mark === "on" || v.mark === "off" ? v.mark : null, createdAt: str(v.createdAt),
  };
}

export function readDetail(v: unknown): DraftDetail | null {
  if (!isObj(v) || !str(v.itemId)) return null;
  const score = num(v.score);
  const texts: Record<string, string> = {};
  if (isObj(v.texts)) for (const [k, t] of Object.entries(v.texts)) if (typeof t === "string") texts[k] = t;
  const fixes: Record<string, Fix[]> = {};
  if (isObj(v.fixes)) for (const [k, list] of Object.entries(v.fixes)) fixes[k] = (Array.isArray(list) ? list : []).filter(isObj).map((f) => ({ key: str(f.key) || "", heading: str(f.heading) || "", before: str(f.before) || "", after: str(f.after) || "", why: str(f.why) || "" }));
  return {
    itemId: String(v.itemId), batchId: str(v.batchId) || "", batchTitle: str(v.batchTitle) || "", home: (v.home as Home) || "social_post",
    chip: str(v.chip) || "Imported", referenceOnly: v.referenceOnly === true, texts, score, band: band(v.band, score), words: str(v.words) || bandWords(bandOf(score)),
    reasons: (Array.isArray(v.reasons) ? v.reasons : []).filter(isObj).map((r) => ({ key: str(r.key) || "", words: str(r.words) || "", network: str(r.network), ...(typeof r.down === "boolean" ? { down: r.down } : {}) })),
    fixes, fixesDone: (Array.isArray(v.fixesDone) ? v.fixesDone : []).filter((x): x is string => typeof x === "string"),
    state: str(v.state) || "waiting", mark: v.mark === "on" || v.mark === "off" ? v.mark : null,
    versions: (Array.isArray(v.versions) ? v.versions : []).filter(isObj).map((x) => ({ by: str(x.by) || "", note: str(x.note), at: str(x.at) })),
  };
}

/** The first line of a text, for a row. PURE. */
export function firstLine(s: string, n = 90): string {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 3).replace(/\s+\S*$/, "")}...` : t;
}

/** "16 Nov, 2:14 PM" (the card's when). PURE. */
export function whenWords(iso: string | null | undefined): string {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return "";
  const d = new Date(t);
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.day} ${p.month}, ${p.hour}:${p.minute} ${p.dayPeriod}`;
}

/** The card's second line: "16 Nov, 2:14 PM · connected by dana@... · nothing is posted or sent". PURE. */
export function cardWhen(b: Batch): string {
  if (b.via === "seed") return `Loaded ${whenWords(b.createdAt).split(",")[0]} by IDA's team · unscheduled · no accounts picked yet`;
  return [whenWords(b.createdAt), b.createdBy ? `connected by ${b.createdBy}` : null, "nothing is posted or sent"].filter(Boolean).join(" · ");
}

/** The brand line's three counts, for the chips on the card ("4 on brand", "2 some drift", "1 off brand"). PURE. */
export function brandCounts(b: Batch["brand"]): Array<{ band: Band; words: string }> {
  return ([["on", "on brand"], ["drift", "some drift"], ["off", "off brand"], ["none", "not checked"]] as Array<[Band, string]>)
    .filter(([k]) => b[k] > 0).map(([k, w]) => ({ band: k, words: `${b[k]} ${w}` }));
}

// -- the drafts list: filters, order and selection ------------------------------------------------------

export type FromFilter = "all" | "batch" | "ida" | "you";
export type FitFilter = "all" | "off" | "unmarked";

/** The From filter's buttons (mockup: All, This batch, Written by IDA, Written by you); "This batch" names its chip. PURE. */
export function fromFilters(batch: Batch | null): Array<{ key: FromFilter; label: string }> {
  return [
    { key: "all", label: "All" },
    ...(batch ? [{ key: "batch" as const, label: batch.chip.split(" · ")[0] }] : []),
    { key: "ida", label: "Written by IDA" },
    { key: "you", label: "Written by you" },
  ];
}
export const FIT_FILTERS: ReadonlyArray<{ key: FitFilter; label: string }> = Object.freeze([
  { key: "all", label: "All" }, { key: "off", label: "Off brand or drift" }, { key: "unmarked", label: "Not marked" },
] as Array<{ key: FitFilter; label: string }>);

const ORDER: Readonly<Record<Band, number>> = Object.freeze({ off: 0, drift: 1, none: 2, on: 3 });

/**
 * Where a row is listed: a draft the owner marked Off brand is off brand, whatever IDA's check scores it (scope section
 * 5: "the drafts the brand check or a person marked off brand"; the mockup's "Off brand or drift" filter takes a marked-off
 * draft too, and the list says "Off brand and drift are listed first"). Otherwise the check's band. An On brand mark does
 * not lift a draft the check calls off brand or drift: the filter keeps it, so the order does (N-HANDOFF-MARKED-OFF-NOT-FIRST,
 * found clicking on :5173, 19 Nov 2026: a marked-off draft the check now scores On brand was listed last). PURE.
 */
export function listedBand(r: Pick<DraftRow, "band" | "mark" | "markAsRead">): Band {
  const m = r.markAsRead === undefined ? r.mark : r.markAsRead;
  return m === "off" ? "off" : r.band;
}

/**
 * The list as the filters leave it, off brand and drift first (question 8: they are read before anything is
 * approved), then the newest. rows: the batch's drafts; others: the business's other Social Hub drafts. PURE.
 */
export function visibleRows(rows: readonly DraftRow[], others: readonly DraftRow[], from: FromFilter, fit: FitFilter, series: string | null = null): DraftRow[] {
  let list: DraftRow[] = from === "ida" ? others.filter((r) => r.from === "ida") : from === "you" ? others.filter((r) => r.from === "person") : [...rows];
  list = list.filter((r) => r.state === "waiting" || r.state === "needs_site");
  if (fit === "off") list = list.filter((r) => r.band === "off" || r.band === "drift" || r.mark === "off");
  if (fit === "unmarked") list = list.filter((r) => !r.mark);
  if (series) list = list.filter((r) => r.series === series);
  return list.sort((a, b) => (ORDER[listedBand(a)] - ORDER[listedBand(b)]) || ((Date.parse(b.createdAt || "") || 0) - (Date.parse(a.createdAt || "") || 0)));
}

/** The series in the list, for the Series filter. PURE. */
export function seriesOf(rows: readonly DraftRow[]): string[] {
  return [...new Set(rows.map((r) => r.series).filter((x): x is string => !!x))];
}

/** Approve selected starts with NOTHING selected (question 8): the selection is only what the person ticks. PURE. */
export function initialSelection(): Set<string> {
  return new Set<string>();
}

/** "0 selected" and whether Approve / Skip can be pressed. PURE. */
export function selectionWords(sel: ReadonlySet<string>): { words: string; can: boolean } {
  return { words: `${sel.size} selected`, can: sel.size > 0 };
}

/** The quick fixes' note for a row ("3 fixes"). PURE. */
export function fixesWords(n: number): string | null {
  return n > 0 ? `${n} ${n === 1 ? "fix" : "fixes"}` : null;
}

/** IDA learned line under the list. PURE. */
export function learnedLine(nMarks: number, referenceOnly: boolean): string {
  return `IDA learned from ${nMarks} of your marks.${referenceOnly ? " Reference only: your marks count, the posts' words do not." : ""}`;
}

/** Ask IDA's message for Rewrite on brand: names the draft so IDA reads it (IDA Advanced, only when pressed). PURE. */
export function rewriteAsk(d: { itemId: string; preview?: string | null; chip?: string | null }): string {
  const what = d.preview ? `"${firstLine(d.preview, 60)}"` : "this draft";
  return `Rewrite on brand: ${what} (draft ${d.itemId})`.slice(0, 200);
}

// -- Edit on a draft (Ask IDA pass 5, 8 Dec 2026, Codex goal "edit-clears-hold") ----------------------------
// The draft's Edit opens the same composer Needs you opens an agent's social draft in (SocialComposerModal, draft
// mode). Save the draft sends the owner's words to LUMEN POST /api/v1/drafts/items/:itemId/version { texts,
// by: "person" }: the words go on the same draft, the words before stay in its history ("before your edit"), and
// IDA's brand check runs again on the saved words. Approve stays on the draft.

/** The networks the composer has a tab for; the draft's other networks (TikTok, Threads) keep their words. */
const COMPOSER_NETWORKS = Object.freeze(["facebook", "instagram", "x", "linkedin"]);

/** Edit's opening words in the composer: the one body, each network's own words, the networks. PURE. */
export function composerDraftOf(d: Pick<DraftDetail, "texts">): { body: string; captions: Record<string, string> | null; channels: string[] } {
  const nets = Object.keys(d.texts).filter((n) => n !== "any");
  const body = d.texts.any ?? (nets.length ? d.texts[nets[0]] : "") ?? "";
  const captions = nets.length ? Object.fromEntries(nets.map((n) => [n, d.texts[n]])) : null;
  return { body, captions, channels: nets };
}

/**
 * The words Save the draft sends: each network the draft has gets its words from the composer (its own tab when
 * "Customize per platform" is on, else the one body); a network the composer has no tab for keeps its words.
 * A draft with one set of words for every network gets the body. PURE.
 */
export function editedTexts(before: Record<string, string>, out: { body: string; perPlatform: Partial<Record<string, string>> }): Record<string, string> {
  const body = out.body.trim();
  const nets = Object.keys(before).filter((n) => n !== "any");
  if (!nets.length) return { any: body };
  const next: Record<string, string> = {};
  for (const n of nets) {
    const own = out.perPlatform[n];
    next[n] = typeof own === "string" && own.trim() ? own.trim() : COMPOSER_NETWORKS.includes(n) ? body : before[n];
  }
  if (before.any != null) next.any = body;
  return next;
}

/** The draft's history in words ("the original, before your edit"). PURE. */
export function historyWords(versions: ReadonlyArray<{ by: string; note: string | null }>): string {
  return versions.map((v) => (v.by === "original" ? "the original" : v.by === "app_replace" ? "saved again by the app" : v.by === "ida_rewrite" ? "IDA's rewrite" : v.note === "Before your edit" ? "before your edit" : "before a rewrite")).join(", ");
}

/**
 * What the draft says after Save the draft: the check on the saved words, and what is still flagged (only the
 * reasons that pulled the score down, never "Sounds like your approved posts"), each with its network. A check
 * that does not mark its reasons counts them all as flags below On brand and none at On brand. PURE.
 */
export function editSavedWords(item: { band: Band; score: number | null; reasons: ReadonlyArray<Pick<Reason, "words" | "network" | "down">> }): string {
  const check = `IDA's brand check: ${bandWords(item.band)}${item.score != null ? ` (${item.score.toFixed(2)})` : ""}.`;
  const marked = item.reasons.some((r) => typeof r.down === "boolean");
  const flagged = marked ? item.reasons.filter((r) => r.down) : item.band === "on" ? [] : item.reasons;
  return flagged.length
    ? `Saved your words. ${check} Still flagged: ${flagged.map((r) => `${r.network ? `${NETWORK_NAMES[r.network] || r.network}: ` : ""}${r.words}`).join(" · ")}. Edit again, or approve it as it is.`
    : `Saved your words. ${check} Nothing left to fix. Approve it when it's ready.`;
}

/**
 * The words under a brand verdict, said so they never contradict it (9 Dec 2026, Codex r7 needs-you-review: "Off brand
 * (0.17)" said "Sounds like your approved posts; nothing left to fix", "On brand (0.91)" said "1 hashtag; you use 0").
 * One verdict per draft: the band. On brand says what the draft does right, and anything below is a small difference
 * said apart, never a flag. Below On brand only what pulled the score down is said, and when nothing single did, that is
 * said instead of what it does right. A check that does not mark its reasons counts them all as the band's reasons. Every
 * network's reasons are said (the verdict is the worst network's), each with its network when there is more than one. PURE.
 */
export function whyWords(band: Band, reasons: ReadonlyArray<Pick<Reason, "words" | "network" | "down">>, { nets = 1 }: { nets?: number } = {}): { lead: string; small: string | null } {
  const say = (r: Pick<Reason, "words" | "network">) => `${nets > 1 && r.network ? `${NETWORK_NAMES[r.network] || r.network}: ` : ""}${r.words}`;
  if (band === "none") return { lead: "IDA's brand check has not looked at this one yet.", small: null };
  const marked = reasons.some((r) => typeof r.down === "boolean");
  const down = marked ? reasons.filter((r) => r.down === true) : (band === "on" ? [] : [...reasons]);
  const good = marked ? reasons.filter((r) => r.down !== true) : (band === "on" ? [...reasons] : []);
  if (band === "on") {
    return {
      lead: good.length ? good.map(say).join(" · ") : "Nothing stands out from your usual posts.",
      small: down.length ? `Small differences, not a flag on the verdict: ${down.map(say).join(" · ")}.` : null,
    };
  }
  return { lead: down.length ? down.map(say).join(" · ") : "Lower than your usual posts overall; no single thing stands out.", small: null };
}

// -- the check beside the words it read (agent output r3, 9 Dec 2026, Codex needs-you-review) -----------------------
// The draft shows one network's words at a time but the brand check reads every network's: Codex read the Instagram words,
// found "unbeatable" in a reason, and could not tell it was flagged on the Facebook words behind the other tab. These say,
// per network, what the check found, and where in that network's words.

/** The reasons that pull the score down (marked ones; else all of them below On brand). PURE. */
export function flaggedReasons(band: Band, reasons: ReadonlyArray<Reason>): Reason[] {
  const marked = reasons.some((r) => typeof r.down === "boolean");
  return marked ? reasons.filter((r) => r.down === true) : band === "on" ? [] : [...reasons];
}

/** The flags that are this network's: its own, and the ones with no network (they cover every network). PURE. */
export function flagsOfNetwork(flags: ReadonlyArray<Reason>, net: string): Reason[] {
  return flags.filter((r) => !r.network || r.network === "any" || r.network === net);
}

/** How many flags each network has (a flag with no network counts for each of the draft's networks). PURE. */
export function flagCounts(flags: ReadonlyArray<Reason>, nets: ReadonlyArray<string>): Record<string, number> {
  return Object.fromEntries(nets.map((n) => [n, flagsOfNetwork(flags, n).length]));
}

/** The words a reason quotes ("Uses 'unbeatable' (on your Avoid List)"), to mark in the text. PURE. */
export function quotedWords(flags: ReadonlyArray<Pick<Reason, "words">>): string[] {
  const out: string[] = [];
  for (const f of flags) for (const m of String(f.words || "").matchAll(/['‘“"]([^'’”"]{2,40})['’”"]/g)) {
    const w = m[1].trim();
    if (w && !out.some((x) => x.toLowerCase() === w.toLowerCase())) out.push(w);
  }
  return out;
}

/** `text` cut into parts, marked where it holds one of `words` (whole words, any case). PURE. */
export function markWords(text: string, words: ReadonlyArray<string>): Array<{ text: string; mark: boolean }> {
  const src = String(text || "");
  const list = words.map((w) => w.trim()).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!list.length) return [{ text: src, mark: false }];
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${list.join("|")})(?![\\p{L}\\p{N}])`, "giu");
  const parts: Array<{ text: string; mark: boolean }> = [];
  let at = 0;
  for (const m of src.matchAll(re)) {
    if (m.index! > at) parts.push({ text: src.slice(at, m.index), mark: false });
    parts.push({ text: m[0], mark: true });
    at = m.index! + m[0].length;
  }
  if (at < src.length) parts.push({ text: src.slice(at), mark: false });
  return parts.length ? parts : [{ text: src, mark: false }];
}

/** The rewrite's usage note (mockup: "Uses IDA Advanced. This month: 41% used."). PURE. */
export function rewriteUsageWords(percentUsed: number | null): string {
  return percentUsed == null ? "Uses IDA Advanced." : `Uses IDA Advanced. This month: ${Math.round(percentUsed)}% used.`;
}

// -- IDA Basic's answers from the records (no AI) ------------------------------------------------------

export type HandoffAsk = "waiting" | "off_brand" | "week" | "learned" | "rewrite";
const APPS = "chat ?gpt|claude|grok|gemini|my ai(?: app)?|my (?:own )?ai|an ai app|the ai";

/** Which of IDA Basic's hand-off questions a text is, or null (mockup section 5). PURE. */
export function handoffAskOf(text: string): HandoffAsk | null {
  const t = String(text || "").trim().toLowerCase();
  if (!t) return null;
  // "ChatGPT wrote this post, make it on brand": a rewrite, IDA Advanced. IDA Basic says so and offers the button.
  if (new RegExp(`\\b(${APPS})\\b.{0,30}\\b(wrote|made|sent|drafted)\\b.{0,60}\\bon[- ]brand\\b`).test(t) || /\b(make|rewrite|fix|edit)\b.{0,40}\b(it|this|that|the) (post|draft)?.{0,20}\bon[- ]brand\b/.test(t) && /\b(wrote|from (chat ?gpt|claude|grok))\b/.test(t)) return "rewrite";
  if (new RegExp(`\\b(waiting|sent|send|came|come|anything|drafts?)\\b.{0,25}\\bfrom (${APPS})\\b|\\bwhat did (${APPS}) (send|save|write)\\b|\\banything from my ai\\b`).test(t)) return "waiting";
  if (/\b(which|what|any|show( me)?)\b.{0,20}\b(drafts?|posts?)\b.{0,20}\b(are |is )?off[- ]brand\b|\boff[- ]brand (drafts?|posts?)\b/.test(t)) return "off_brand";
  if (/\bwhat (came|has come|arrived) in\b.{0,20}\b(this|the) week\b|\b(drafts?|batches?) (that came in|from) this week\b/.test(t)) return "week";
  if (/\b(what did|what has|what's) ida learn(ed)? (from )?(my )?marks?\b|\bwhat (has|did) (the )?brand check learn(ed)?\b|\bida learn(ed)? from my marks\b/.test(t)) return "learned";
  return null;
}

/** The app a question names, as the chip says it ("ChatGPT"), or null for any app. PURE. */
export function appOfAsk(text: string): string | null {
  const t = String(text || "").toLowerCase();
  if (/chat ?gpt/.test(t)) return "ChatGPT";
  if (/claude/.test(t)) return "Claude";
  if (/grok/.test(t)) return "Grok";
  if (/gemini/.test(t)) return "Gemini";
  return null;
}

export interface AnswerLink { label: string; href: string }
export interface HandoffAnswer { text: string; links: AnswerLink[]; suggestions?: string[] }
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "What's waiting from ChatGPT?" from the records. PURE. */
export function waitingAnswer(batches: readonly Batch[], app: string | null): HandoffAnswer {
  if (!batches.length) return { text: `Nothing is waiting${app ? ` from ${app}` : " from your AI apps"}. When ${app || "your AI app"} saves drafts to IDA, they land in their places and one card waits in Needs you.`, links: [{ label: "Open Social Hub > Drafts", href: HANDOFF_ROUTE }] };
  const lines: string[] = [];
  for (const b of batches.slice(0, 3)) {
    // How many still wait, not the batch title's count (found clicking on :5173, 19 Nov 2026: "6 drafts from ChatGPT wait
    // for you" when 4 did, 2 being decided).
    lines.push(`${b.title}, from ${whenWords(b.createdAt)}: ${plural(b.waiting, "draft still waits", "drafts still wait")} for you.`);
    for (const h of b.homes) lines.push(`- ${h.words}`);
    if (b.brandLine) lines.push(`IDA's brand check: ${b.brandLine}.`);
  }
  const first = batches[0];
  return { text: lines.join("\n"), links: [{ label: `Open the ${plural(first.waiting, "draft")}`, href: first.href }], suggestions: first.brand.off + first.brand.drift > 0 ? ["Which drafts are off brand?"] : [] };
}

/** "Which drafts are off brand?" from the records, newest first. PURE. */
export function offBrandAnswer(drafts: readonly DraftRow[]): HandoffAnswer {
  if (!drafts.length) return { text: "No draft waiting for you is off brand right now.", links: [{ label: "Open Social Hub > Drafts", href: HANDOFF_ROUTE }] };
  const lines = [`${plural(drafts.length, "draft needs", "drafts need")} a look, newest first:`];
  for (const d of drafts.slice(0, 6)) {
    const nets = d.networks.length ? ` (${d.networks.map((n) => NETWORK_NAMES[n] || n).join(", ")})` : "";
    const kind = d.home === "blog_post" ? "blog post " : d.home === "email_campaign" ? "email " : "";
    lines.push(`- ${d.mark === "off" ? "Marked off brand" : bandWords(d.band)} · ${kind}"${firstLine(d.title || d.preview, 50)}"${nets}${d.reasons.length ? `: ${d.reasons.slice(0, 3).join(", ")}` : ""}`);
  }
  const b = drafts[0].batchId;
  return { text: lines.join("\n"), links: [{ label: "Open them in Social Hub", href: b ? batchHref(b) : HANDOFF_ROUTE }] };
}

/** "What came in this week?" PURE. */
export function weekAnswer(batches: readonly Batch[]): HandoffAnswer {
  if (!batches.length) return { text: "Nothing came in from your AI apps or imports this week.", links: [{ label: "Open Social Hub > Drafts", href: HANDOFF_ROUTE }] };
  const lines = [`This week, ${plural(batches.length, "batch", "batches")}:`];
  for (const b of batches.slice(0, 6)) lines.push(`- ${b.title} · ${whenWords(b.createdAt).split(",")[0]} · ${b.waiting ? `${b.waiting} waiting` : "all decided"}`);
  return { text: lines.join("\n"), links: [{ label: "Open Social Hub > Drafts", href: HANDOFF_ROUTE }] };
}

export interface Learned { marks: number; on: number; off: number; top: Array<{ key: string; words: string; times: number }>; chips: Array<{ words: string; times: number }> }

/** "What did IDA learn from my marks?" PURE. */
export function learnedAnswer(l: Learned | null, business: string | null = null): HandoffAnswer {
  const kit = { label: "Open Brand kit", href: "/app/services/my_brand_voice" };
  if (!l || !l.marks) return { text: "IDA hasn't learned from any marks yet. Mark a draft On brand or Off brand in Social Hub > Drafts and IDA's brand check learns from it at once, for your business only.", links: [{ label: "Open Social Hub > Drafts", href: HANDOFF_ROUTE }, kit] };
  const lines = [`From ${l.marks} of your marks, IDA's brand check now looks hardest at:`];
  for (const t of l.top) lines.push(`- ${t.words} (marked off brand ${plural(t.times, "time")})`);
  if (!l.top.length) lines.push(`- How your approved posts sound (${l.on} marked on brand)`);
  lines.push(`Learned for ${business || "your business"} only.`);
  return { text: lines.join("\n"), links: [kit] };
}

/** "ChatGPT wrote this post, make it on brand": IDA Basic offers the quick fixes or the rewrite (IDA Advanced). PURE. */
export function rewriteOffer(d: DraftRow | null, app: string | null): HandoffAnswer {
  if (!d || !d.itemId) return { text: `I couldn't find a draft from ${app || "your AI app"} waiting. Open Social Hub > Drafts and press Rewrite on brand on the draft, or paste the post here.`, links: [{ label: "Open Social Hub > Drafts", href: HANDOFF_ROUTE }] };
  const fixes = d.reasons.length ? ` The quick fixes (${d.reasons.slice(0, 4).map((r) => r.replace(/\s*\(.*\)$/, "")).join(", ")}) may take it to on brand without a rewrite.` : "";
  return {
    text: `I found it: "${firstLine(d.preview, 50)}" in ${d.batchTitle || "your drafts"}.${fixes} A full rewrite in your voice uses IDA Advanced.`,
    links: [{ label: "Use the quick fixes", href: draftHref(d.batchId, d.itemId) }],
    suggestions: [rewriteAsk({ itemId: d.itemId, preview: d.preview })],
  };
}
