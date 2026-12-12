// voiceStyle.ts - IDA voice phase 2: the simple style calibration (10 Dec 2026).
//
// Design: reviews/IDA_VOICE_SIMPLE_CALIBRATION_2026-12-10.md, approved by Brandon 10 Dec 2026 ("this is the right
// idea"; "more like 3 and 2 so it's easier to read"). Mockup: reviews/mockup-ida-voice-step-2026-12-10.html. The
// ranking works exactly like the page he used (reviews/ia-voice-ranking.html): rank 1-5 (ties fine), "Redo this one"
// with a reason, "Not a topic I'd post", Save this topic, Results by average rank.
//
//   1 Interview      brand and voice questions, every one with "I'm not sure"
//   2 Social text    up to 3 topics x 5 short posts (words only, one plain card)
//   3 Blog text      up to 3 topics x 5 short reads (skippable: "We don't blog")
//   4 Social look    two questions: the picture type (5 in one plain frame), then the design (5 whole designs)
//   5 Blog images    the same two questions, square (skipped with blog)
//   6 Done           top picks; "Mix it up more / less"; Re-run in Settings > IDA > Voice; email voice is SPARK's
//
// Change after IA's own visual round (Brandon 10 Dec 2026: "The styles didn't really change between the 5 slides ...
// I don't really want to get pigeon holed into a style"): the look question is two questions; every design differs in
// layout family, light or dark, colour use and mood; a set stops when two rounds in a row give the same order (3 at
// most, the text topics too); a share of posts tries a style outside the top two ("Trying something new").
//
// The server is LUMEN /api/v1/ida/voice-style (routes/idaVoiceStyle.js): it saves after every answer, topic and round,
// writes the samples (one paid call per topic, cached) and computes the order and weights. This file is PURE (no React,
// no MSAL, no import.meta) so test/voice-style.test.mjs imports it.

export type StepKey = "iv" | "st" | "bt" | "sv" | "bv" | "done";
export type Channel = "social" | "blog" | "socialPicture" | "socialDesign" | "blogPicture" | "blogDesign";
export type Mix = "less" | "normal" | "more";
/** Where a ranking set stands (LUMEN calibration.setStatusOf): done when the order held twice in a row or at 3. */
export interface SetStatus { ranked: number; saved: number; done: boolean; why: "same" | "max" | "all" | null; next: number | null; max: number }
export type StyleKey = "A" | "B" | "C" | "D" | "E";
export type Person = "i" | "we" | "both";
export type Ask = "none" | "quiet" | "direct";

export interface BringItem { label: string; text: string; social: boolean }
export interface Interview {
  across: string[]; avoid: string[]; person: Person | null; bring: BringItem[];
  who: string; ask: Ask | null; sample: string; unsure: Record<string, boolean>;
}
export interface Redo { reasons: string[]; note: string }
export interface Round { ranks: Partial<Record<StyleKey, number>>; redo: Partial<Record<StyleKey, Redo>>; skip: { note: string } | null; savedAt?: string }
export interface OrderRow { key: StyleKey; name: string; what: string; avg: number | null; n: number; redos: number; place: number; tie: boolean; close: boolean; low: boolean; weight: number }
export interface Order { saved: number; any: boolean; order: OrderRow[] }
export interface Result {
  social: Order; blog: Order | null; socialPicture: Order; socialDesign: Order; blogPicture: Order | null; blogDesign: Order | null; mix?: Mix;
  sampleCheck: null | { sampleKind: string; topKind: string | null; topName: string; nearest: { key: StyleKey; name: string } | null; match: boolean };
  avoidNotes: string[]; skippedTopics: string[]; provisionalVisuals: boolean;
}
export interface State {
  v: number; runId: string; step: StepKey; interview: Interview | null; businessType: "service" | "software" | null;
  blogOff: boolean; mix?: Mix; rounds: Record<Channel, Array<Round | null>>; result: Result | null;
  previous: { result: Result; archivedAt: string } | null; updatedAt: string;
}
export interface StyleCard { key: StyleKey; name: string; what: string; kind?: string }
export interface Topic { title: string; short: string; source: string }
export type SocialPost = { l1: string; l2: string; cap: string };
export type BlogSample = { title: string; body: string };
export interface VisualWords { l1?: string; l2?: string; headline?: string; subject: string; points: string[] }
export interface View {
  state: State;
  plan: { styles: StyleCard[]; topics: Topic[] } | null;
  social: Array<Partial<Record<StyleKey, SocialPost>> | null>;
  blog: Array<Partial<Record<StyleKey, BlogSample>> | null>;
  visual: { social: VisualWords[]; blog: VisualWords[] } | null;
  businessType: "service" | "software";
  directions: StyleCard[];
  designs?: Array<StyleCard & { design: string }>;
  sets?: Partial<Record<Channel, SetStatus>>;
  mixShares?: Record<Mix, number>;
  prefill: Partial<Interview> | null;
  paidCalls: number;
  choices: { across: string[]; textWhy: string[]; visualWhy: string[]; weights: number[] };
}

export const STYLE_KEYS: StyleKey[] = ["A", "B", "C", "D", "E"];
export const TEXT_TOPICS = 4;
/** Ranked rounds at most in a set; two in a row with the same order stop it sooner (LUMEN MAX_RANKED). */
export const MAX_RANKED = 3;
export const VISUAL_ROUNDS = MAX_RANKED;
export const VOICE_STYLE_PATH = "/api/v1/ida/voice-style";

/** The six steps, in order, with the words on the step strip. */
export const STEPS: ReadonlyArray<{ key: StepKey; label: string; title: string }> = Object.freeze([
  { key: "iv", label: "Interview", title: "Your brand and voice" },
  { key: "st", label: "Social text", title: "Your social text style" },
  { key: "bt", label: "Blog text", title: "Your blog text style" },
  { key: "sv", label: "Social look", title: "Your social look" },
  { key: "bv", label: "Blog images", title: "Your blog featured image" },
  { key: "done", label: "Done", title: "Your voice is set" },
]);

export const STEP_SUB: Record<StepKey, string> = {
  iv: "about 5 minutes",
  st: "2 or 3 topics, 5 posts each · words only, on one plain card",
  bt: "2 or 3 topics, 5 short reads each · you can skip this",
  sv: "two questions: the picture, then the design · 2 or 3 rounds each",
  bv: "the picture, then the design, for your blog image · you can skip this",
  done: "",
};

export type RankStepKey = "st" | "bt" | "sv" | "bv";
/** The sets each ranking step asks, in order (a look step: the picture type first, then the design). */
export const STEP_PARTS: Record<RankStepKey, Channel[]> = { st: ["social"], bt: ["blog"], sv: ["socialPicture", "socialDesign"], bv: ["blogPicture", "blogDesign"] };
/** The first set of each step (kept for older callers). */
export const CHANNEL_OF: Record<RankStepKey, Channel> = { st: "social", bt: "blog", sv: "socialPicture", bv: "blogPicture" };
export const SAMPLE_KIND: Record<Channel, "social" | "blog" | "visual"> = { social: "social", blog: "blog", socialPicture: "visual", socialDesign: "visual", blogPicture: "visual", blogDesign: "visual" };
export const isTextChannel = (ch: Channel) => ch === "social" || ch === "blog";
export const isDesignChannel = (ch: Channel) => ch === "socialDesign" || ch === "blogDesign";
export const isBlogChannel = (ch: Channel) => ch === "blog" || ch === "blogPicture" || ch === "blogDesign";
/** What a set is called on its tabs and in Results. */
export const PART_WORDS: Record<Channel, { tab: string; noun: string; heading: string }> = {
  social: { tab: "Topic", noun: "topic", heading: "Style" },
  blog: { tab: "Topic", noun: "topic", heading: "Style" },
  socialPicture: { tab: "Picture", noun: "round", heading: "Picture type" },
  socialDesign: { tab: "Design", noun: "round", heading: "Design" },
  blogPicture: { tab: "Picture", noun: "round", heading: "Picture type" },
  blogDesign: { tab: "Design", noun: "round", heading: "Design" },
};
/** "Mix it up more / less": how often a post tries a style outside the top two (LUMEN voiceBlock.MIX_SHARES). */
export const MIX_SHARES: Record<Mix, number> = { less: 0.08, normal: 0.17, more: 0.3 };
export const MIX_WORDS: Record<Mix, string> = { less: "Mix it up less", normal: "Normal", more: "Mix it up more" };
export function mixLine(mix: Mix, shares: Record<Mix, number> = MIX_SHARES): string {
  const n = Math.max(1, Math.round((shares[mix] ?? MIX_SHARES.normal) * 10));
  return `About ${n} in 10 posts try a style, picture or design outside your top two, marked "Trying something new". What you approve, edit or send back moves your order.`;
}

/** The interview's questions, in order: [id, heading, help]. */
export const QUESTIONS: ReadonlyArray<[keyof Interview, string, string]> = Object.freeze([
  ["across", "How do you come across?", "Pick up to 3. IDA writes so you sound like this."],
  ["avoid", "Words you never want used", "IDA never writes these. Tap one to remove it."],
  ["person", "\"I\" or \"we\"?", "How your posts talk about you."],
  ["bring", "What you bring", "Facts IDA can use. Untick \"OK for social\" for anything that should stay off social posts."],
  ["who", "Who you talk to", "In a sentence or two."],
  ["ask", "How you ask for work", "How a post or blog ends."],
  ["sample", "Paste something you wrote", "Optional. A post, an email or a page that sounds like you. IDA checks it against the style you rank first."],
] as Array<[keyof Interview, string, string]>);

export const ASK_WORDS: Record<Ask, [string, string]> = {
  none: ["No ask", "Posts end on the last useful thing."],
  quiet: ["Quiet", "A soft line that you're around, never pushy."],
  direct: ["Direct", "One plain ask, like \"Call us for a look this week.\""],
};

/** Each topic's (and round's) five cards are shown in a different order, so a style never sits in the same seat. */
const TEXT_ORDERS = ["CAEBD", "AECBD", "DBEAC", "BADEC"];
const VISUAL_ORDERS = ["BDAEC", "EACBD", "CBEDA", "DEBAC", "AECDB"];
const SHIFT: Record<Channel, number> = { social: 0, blog: 1, socialPicture: 0, socialDesign: 3, blogPicture: 2, blogDesign: 4 };
export function cardOrder(channel: Channel, index: number): StyleKey[] {
  const list = isTextChannel(channel) ? TEXT_ORDERS : VISUAL_ORDERS;
  return list[(index + SHIFT[channel]) % list.length].split("") as StyleKey[];
}

/** An empty interview, or the server's prefill (what the business already saved). PURE. */
export function interviewFrom(view: Pick<View, "state" | "prefill"> | null): Interview {
  const saved = view?.state?.interview;
  if (saved) return { ...saved, bring: (saved.bring || []).map((b) => ({ ...b })), unsure: { ...(saved.unsure || {}) } };
  const p = view?.prefill || {};
  const bring = (p.bring && p.bring.length ? p.bring : [{ label: "", text: "", social: true }]).map((b) => ({ label: b.label || "", text: b.text || "", social: b.social !== false }));
  return {
    across: (p.across || []).slice(0, 3), avoid: (p.avoid || []).slice(), person: (p.person as Person) || null, bring,
    who: p.who || "", ask: (p.ask as Ask) || null, sample: p.sample || "", unsure: {},
  };
}

/** How many topics or rounds there are to rank from (text: the topics written; a look set: 3). */
export function countOf(view: View | null, channel: Channel): number {
  if (isTextChannel(channel)) return Math.min(TEXT_TOPICS, view?.plan?.topics?.length || TEXT_TOPICS);
  return VISUAL_ROUNDS;
}

/** The saved round at an index, or null. */
export function roundAt(view: View | null, channel: Channel, i: number): Round | null {
  return (view?.state?.rounds?.[channel] || [])[i] || null;
}

/** A saved round's order as one comparable string (LUMEN calibration.orderKeyOf). PURE. */
export function orderKeyOf(r: Round | null): string | null {
  if (!r || r.skip) return null;
  const groups: Record<string, string[]> = {};
  for (const k of STYLE_KEYS) {
    const g = r.redo?.[k] ? "R" : String(r.ranks?.[k] || "R");
    (groups[g] = groups[g] || []).push(k);
  }
  return Object.keys(groups).sort().map((g) => groups[g].join("")).join("|");
}

/** Where a set stands: the server's (view.sets), else worked out the same way (LUMEN calibration.setStatusOf). PURE. */
export function setOf(view: View | null, channel: Channel): SetStatus {
  const given = view?.sets?.[channel];
  if (given) return given;
  const n = countOf(view, channel);
  const list = Array.from({ length: n }, (_, i) => roundAt(view, channel, i));
  const ranked = list.filter((r) => r && !r.skip) as Round[];
  const keys = ranked.map(orderKeyOf);
  let why: SetStatus["why"] = null;
  for (let i = 1; i < keys.length; i += 1) if (keys[i] === keys[i - 1]) { why = "same"; break; }
  if (!why && ranked.length >= MAX_RANKED) why = "max";
  if (!why && n > 0 && list.every(Boolean)) why = "all";
  const next = why ? -1 : list.findIndex((r) => !r);
  return { ranked: ranked.length, saved: list.filter(Boolean).length, done: !!why, why, next: next < 0 ? null : next, max: MAX_RANKED };
}

/** Is a ranking step finished (every set settled, or skipped as "we don't blog")? PURE. */
export function stepDone(view: View | null, step: StepKey): boolean {
  if (!view) return false;
  if (step === "iv") return !!view.state.interview;
  if (step === "done") return false;
  if ((step === "bt" || step === "bv") && view.state.blogOff) return true;
  return STEP_PARTS[step].every((ch) => setOf(view, ch).done);
}

/** One tab of a ranking step: a topic or round of one set, or Results. */
export type TabSel = { ch: Channel; i: number } | "res";
export interface TabRow { ch: Channel; i: number; label: string; saved: boolean }

/**
 * The tabs a ranking step shows: every saved topic or round, then the next one to rank (a look step's design
 * question only once the picture question is settled). Adaptive: a set that has settled shows no more. PURE.
 */
export function tabsOf(view: View | null, step: RankStepKey): TabRow[] {
  const out: TabRow[] = [];
  for (const ch of STEP_PARTS[step]) {
    const st = setOf(view, ch);
    const n = countOf(view, ch);
    for (let i = 0; i < n; i += 1) {
      const saved = !!roundAt(view, ch, i);
      if (saved || i === st.next) out.push({ ch, i, label: `${PART_WORDS[ch].tab} ${i + 1}`, saved });
    }
    if (!st.done) break;
  }
  return out;
}

/** The tab a ranking step opens on: the first set's next round, else Results. PURE. */
export function firstOpenTab(view: View | null, step: RankStepKey): TabSel {
  for (const ch of STEP_PARTS[step]) {
    const st = setOf(view, ch);
    if (!st.done) return { ch, i: st.next ?? 0 };
  }
  return "res";
}

/** The first topic or round of one set not saved yet; "res" when the set has settled. PURE. */
export function firstOpen(view: View | null, channel: Channel): number | "res" {
  const st = setOf(view, channel);
  return st.done || st.next == null ? "res" : st.next;
}

/** What the screen says when a set settles. PURE. */
export function settledWords(st: SetStatus, noun: string): string | null {
  if (!st.done) return null;
  if (st.why === "same") return `Your order was the same twice in a row, so this part is done.`;
  if (st.why === "max") return `Three ${noun}s is enough: this part is done.`;
  return `Every ${noun} is saved: this part is done.`;
}

/**
 * Can this topic be saved? Like the ranking page: every card not sent back has a rank, or the topic is skipped.
 * @returns null when it can, else the sentence to show.
 */
export function saveProblem(draft: Round): string | null {
  if (draft.skip) return null;
  const need = STYLE_KEYS.filter((k) => !draft.redo[k]);
  const have = need.filter((k) => draft.ranks[k]);
  return have.length < need.length ? `Rank every one not sent back (${have.length} of ${need.length}).` : null;
}

/** The rank menu's words. */
export function rankLabel(n: number): string {
  return n === 1 ? "1 (most like you)" : n === 5 ? "5 (least)" : String(n);
}

/** A blog sample's length line ("118 words · about 40 seconds"). PURE. */
export function readLength(body: string): string {
  const n = String(body || "").split(/\s+/).filter(Boolean).length;
  return `${n} words · about ${Math.max(20, Math.round(n / 3.2 / 5) * 5)} seconds`;
}

/** The order of one channel from the server's result, or null when nothing is ranked. */
export function orderOf(view: View | null, channel: Channel): Order | null {
  const r = view?.state?.result;
  const o = r ? (r as unknown as Record<string, Order | null>)[channel] : null;
  return o && o.any ? o : null;
}

/** The top pick of a channel, with whether it is a close call (low confidence). */
export function topPick(view: View | null, channel: Channel): { row: OrderRow; close: boolean; second: OrderRow | null } | null {
  const o = orderOf(view, channel);
  if (!o) return null;
  const row = o.order[0];
  return { row, close: row.tie || row.close, second: o.order[1] || null };
}

// -- the looks: IDA's REAL makers, never drawings ---------------------------------------------------------------------
// Brandon, 10 Dec 2026, on drawn looks: "They look very cheap and clip arty. This cannot be what we put into IDA or this
// will be shit." Every look card is drawn by what draws the business's real posts: ARION's infographic template
// ia-info-design, by the same code the render page runs (src/render/socialRender.ts idaSocialRender), with a picture
// from ARION's own picture maker (the business's Media Library photo first, else gpt-image-2; made once per business
// and cached, arion-api routes/arion/voiceLooks.js) or the business's own screenshots. Never generated drawings.

/** A plain-card colour for the text rounds: the Brand kit's, else a calm one picked from the business name. */
const CALM = ["#7a3b1c", "#1f4e79", "#2f6b47", "#5b3b8c", "#8a2f45", "#0f5f66"];
export function brandColour(name: string, given?: string | null): string {
  if (given && /^#[0-9a-f]{6}$/i.test(given)) return given;
  let h = 0;
  for (const c of String(name || "")) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return CALM[h % CALM.length];
}

/** The look words LUMEN wrote for one round (lib/voice/calibration.js parseVisualTexts). */
export interface LookWords extends VisualWords { before?: string[]; after?: string[]; result?: string; picture?: string }

/** The word set a look round is drawn under: the social posts or the blog headlines. */
export type LookSet = "social" | "blog";
/**
 * One picture ARION made for a picture type in ONE round (routes/arion/voiceLooks.js v 3): made from that round's own
 * words, so a spring headline never shows a winter photo made for another round, and a blog round never borrows a
 * social round's picture (click test 10 Dec 2026). `key` = the words it was made for.
 */
export interface LookPicture { look: StyleKey; set: LookSet; round: number; key: string; by: "library" | "ai"; data: string }
export interface LookPictures { v: number; businessType: "service" | "software"; made: LookPicture[]; missing: Array<{ look: StyleKey; set: LookSet; round: number; why: string }>; calls: number }
/** The cache shape the Portal reads (ARION PICTURES_VERSION). */
export const LOOK_PICTURES_VERSION = 3;

/**
 * Question (a), the picture type: what each card shows in the one plain frame (the light editorial design). A, B and
 * D need a picture (A for a software business is its own screens only); C is the points drawn as a diagram; E is words
 * only. LUMEN calibration.PICTURE_TYPES names them.
 */
export const PICTURE_PART: Record<StyleKey, { visual: "photo" | "diagram" | "type"; picture: boolean }> = {
  A: { visual: "photo", picture: true },
  B: { visual: "photo", picture: true },
  C: { visual: "diagram", picture: false },
  D: { visual: "photo", picture: true },
  E: { visual: "type", picture: false },
};
/**
 * Question (b), the design: each key is a whole design of ARION's ia-info-design template (LUMEN
 * calibration.DESIGN_STYLES), each a different layout family, light or dark, colour use and mood.
 */
export const DESIGN_OF: Record<StyleKey, "tech" | "editorial" | "poster" | "overlay" | "stats"> = { A: "tech", B: "editorial", C: "poster", D: "overlay", E: "stats" };
/** The plain frame the picture types are compared in. */
export const PICTURE_FRAME = "editorial" as const;

const words = (t: unknown, n: number) => String(t ?? "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean).slice(0, n).join(" ");
const countWords = (t: string) => t.split(" ").filter(Boolean).length;
/**
 * A card's headline: whole lines only, never cut mid-sentence (click test 10 Dec 2026: "It keeps driveways and").
 * Both lines when they fit in `n` words, else the first line alone, else the first line as it is (the template shrinks
 * the type to fit). PURE.
 */
export function headlineOf(l1: unknown, l2: unknown, n = 12): string {
  const a = words(l1, 99), b = words(l2, 99);
  const both = `${a} ${b}`.trim();
  if (countWords(both) <= n) return both;
  return a || b;
}

/** The set a look channel's words come from. PURE. */
export const lookSetOf = (channel: Channel): LookSet => (isBlogChannel(channel) ? "blog" : "social");

/** The picture made for this picture type in THIS round of this word set, or null (never another round's). PURE. */
export function pictureFor(pictures: LookPictures | null, look: StyleKey, set: LookSet, round: number): LookPicture | null {
  if (!pictures || pictures.v !== LOOK_PICTURES_VERSION) return null;
  return pictures.made.find((m) => m.look === look && m.set === set && m.round === round) || null;
}

/** Why a picture is not there for good (the owner's own screenshots, or the plan says no AI pictures). */
const LASTING = /own screenshots|no AI pictures/;

/**
 * The pictures a look round needs from ARION, or null when it has them all: the picture question needs each
 * picture type that has a picture (A, B, D), the design question only its top picture type. A picture missing for
 * good (own screenshots, no AI pictures) is not asked for again. PURE.
 */
export function picturesNeeded(o: { view: View | null; channel: Channel; round: number; pictures: LookPictures | null; businessType: "service" | "software" }): { set: LookSet; round: number; looks: StyleKey[] } | null {
  if (isTextChannel(o.channel)) return null;
  const set = lookSetOf(o.channel);
  let keys: StyleKey[];
  if (isDesignChannel(o.channel)) {
    const top = topPictureKey(o.view, o.channel);
    keys = top && PICTURE_PART[top].picture ? [top] : [];
  } else keys = STYLE_KEYS.filter((k) => PICTURE_PART[k].picture);
  const fresh = o.pictures && o.pictures.v === LOOK_PICTURES_VERSION && o.pictures.businessType === o.businessType ? o.pictures : null;
  const looks = keys.filter((k) => !pictureFor(fresh, k, set, o.round)
    && !(fresh?.missing || []).some((m) => m.look === k && m.set === set && m.round === o.round && LASTING.test(m.why)));
  return looks.length ? { set, round: o.round, looks } : null;
}

/** The pictures of a round that could not be made this time (Try again asks once more). PURE. */
export function picturesFailed(pictures: LookPictures | null, set: LookSet, round: number): StyleKey[] {
  return (pictures?.missing || []).filter((m) => m.set === set && m.round === round && !LASTING.test(m.why)).map((m) => m.look);
}

/** The top-ranked picture type of a look step (its picture set), or null before it is ranked. PURE. */
export function topPictureKey(view: View | null, channel: Channel): StyleKey | null {
  const pictureCh: Channel = channel.startsWith("blog") ? "blogPicture" : "socialPicture";
  const o = orderOf(view, pictureCh);
  return o ? o.order[0].key : null;
}

export type LookCard =
  | { kind: "render"; job: { kind: "tldr"; template_id: string; fields: Record<string, unknown>; outputs: ["post"]; business: string; kit: unknown; screens: string[]; size: "portrait" | "square" } }
  | { kind: "missing"; why: string };

/**
 * What one look card shows: a job for ARION's real infographic template (ia-info-design, drawn by idaSocialRender),
 * or why not yet. Picture question: the plain frame, the card's picture type. Design question: the card's design,
 * around the top-ranked picture type (its picture when there is one, else its diagram or words). The words are the
 * same on all five. PURE.
 */
export function lookCard(o: {
  type: "service" | "software"; key: StyleKey; channel: Channel; round: number; w: LookWords;
  pictures: LookPictures | null; business: string; kit: unknown; topPicture?: StyleKey | null;
}): LookCard {
  const design = isDesignChannel(o.channel);
  const partKey: StyleKey = design ? (o.topPicture || "C") : o.key;
  const part = PICTURE_PART[partKey];
  const set = lookSetOf(o.channel);
  const pic = part.picture ? pictureFor(o.pictures, partKey, set, o.round) : null;
  let visual = part.visual;
  if (part.picture && !pic) {
    const gone = (o.pictures?.missing || []).find((x) => x.look === partKey && x.set === set && x.round === o.round);
    if (!design) {
      const own = o.type === "software" && partKey === "A";
      return { kind: "missing", why: gone ? gone.why : own ? "This uses your own screenshots. Add some to your Media Library (Brand kit) and IDA uses them here." : "The picture for this one is being made..." };
    }
    // The designs keep the same words and part on all five: with no picture yet, the points as a diagram.
    visual = "diagram";
  }
  const blog = isBlogChannel(o.channel);
  // 12 words: the design card's own headline limit (tldrParts INFO_LIMITS.sentence), so it is never cut mid-line.
  const headline = blog ? headlineOf(o.w.headline, "", 12) : headlineOf(o.w.l1, o.w.l2);
  const tag = words(o.w.subject, 3) || undefined;
  const points = (o.w.points || []).filter(Boolean).slice(0, 3).map((t) => words(t, 6));
  if (!headline || points.length < 2) return { kind: "missing", why: "The words for this round did not fill the card." };
  const fields: Record<string, unknown> = { design: design ? DESIGN_OF[o.key] : PICTURE_FRAME, visual, tag, headline, points, ...(visual === "photo" && pic ? { photo: pic.data } : {}) };
  return { kind: "render", job: { kind: "tldr", template_id: "ia-info-design", fields, outputs: ["post"], business: o.business, kit: o.kit, screens: [], size: blog ? "square" : "portrait" } };
}

/** The PNG in a render answer (a bundle of files, or one PNG), as a data address; null when nothing came back. PURE. */
export function pngOfRender(out: { ok: boolean; base64?: string; mime?: string } | null): string | null {
  if (!out || !out.ok || !out.base64) return null;
  if (out.mime === "image/png") return `data:image/png;base64,${out.base64}`;
  try {
    const text = new TextDecoder().decode(Uint8Array.from(atob(out.base64), (c) => c.charCodeAt(0)));
    const files = (JSON.parse(text)?.files || []) as Array<{ name: string; mime: string; base64: string }>;
    const post = files.find((f) => f.name === "post.png") || files.find((f) => f.mime === "image/png");
    return post ? `data:image/png;base64,${post.base64}` : null;
  } catch {
    return null;
  }
}
