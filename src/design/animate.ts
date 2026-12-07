/**
 * design/animate.ts — Animate in Canvas Studio (approved Canvas mockup
 * walks/MOCKUP_CANVAS_STUDIO_2026-11-11.html, build piece 14 "Animate and
 * video", 16 Nov 2026): the rules for how a widget arrives and leaves, how a
 * page comes in, and how long each page stays, when the design is shown as
 * slides (Present) or saved as MP4 or GIF.
 *
 *   Widget  Advanced > Animation: When it arrives (None, Fade, Rise, Pan, Pop,
 *           Wipe, Breathe, Tumble; Count up for words with numbers; Grow for a
 *           chart), When it leaves (None, Fade, Drop, Pan), Speed (Slow,
 *           Normal, Fast), Start after (seconds). Kept on the widget's frame.
 *   Page    This design > Page move (None, Dissolve, Slide, Circle wipe, Match
 *           and move): how this page comes in after the one before it; and
 *           Page length (seconds). Kept on the page's ext.
 *
 * Code converts, never a model: every frame of a video is the same engine's
 * SVG at a moment in time (design/animateFrames.ts), drawn and encoded in the
 * browser (design/ui/videoExport.ts). A still download (PNG, JPG, PDF, SVG)
 * shows every widget where it ends up, exactly as before.
 *
 * Pure: no DOM, no clock, no random.
 */
import type { CanvasMotion, DesignDoc, DesignSite, Frame } from "./schema";

export type ArriveMove = NonNullable<CanvasMotion["in"]>;
export type LeaveMove = NonNullable<CanvasMotion["out"]>;
export type MoveSpeed = NonNullable<CanvasMotion["speed"]>;
export type PageMove = "dissolve" | "slide" | "circle-wipe" | "match-move";

/** The mockup's list, in its order ("When it arrives"). */
export const ARRIVE_MOVES: { value: ArriveMove; label: string }[] = [
  { value: "fade", label: "Fade" },
  { value: "rise", label: "Rise" },
  { value: "pan", label: "Pan" },
  { value: "pop", label: "Pop" },
  { value: "wipe", label: "Wipe" },
  { value: "breathe", label: "Breathe" },
  { value: "tumble", label: "Tumble" },
];
/** Offered only where they mean something: words with a number, a chart. */
export const COUNT_UP = { value: "count" as const, label: "Count up (the numbers)" };
export const GROW = { value: "grow" as const, label: "Grow (bars, line and rings)" };

/** The mockup's list ("When it leaves"). */
export const LEAVE_MOVES: { value: LeaveMove; label: string }[] = [
  { value: "fade", label: "Fade" },
  { value: "drop", label: "Drop" },
  { value: "pan", label: "Pan" },
];

export const SPEEDS: { value: MoveSpeed; label: string }[] = [
  { value: "slow", label: "Slow" },
  { value: "normal", label: "Normal" },
  { value: "fast", label: "Fast" },
];

/** The mockup's Page move list. */
export const PAGE_MOVES: { value: PageMove; label: string }[] = [
  { value: "dissolve", label: "Dissolve" },
  { value: "slide", label: "Slide" },
  { value: "circle-wipe", label: "Circle wipe" },
  { value: "match-move", label: "Match and move" },
];

/** Seconds a move takes at each speed; counting and growing take twice as long so the eye can follow. */
const SPEED_S: Record<MoveSpeed, number> = { slow: 1, normal: 0.6, fast: 0.35 };
/** A page stays this long unless its Page length says otherwise. */
export const PAGE_SECONDS = 3;
export const MIN_PAGE_SECONDS = 1;
export const MAX_PAGE_SECONDS = 30;
/** A page move takes this long (at most half the page). */
export const PAGE_MOVE_SECONDS = 0.6;
/** Frames a second: MP4 smooth, GIF small (a GIF counts time in hundredths, so 10 a second is exact). */
export const MP4_FPS = 30;
export const GIF_FPS = 10;

/** The three video sizes (the brief: a reel, a square post, a wide video). */
export const VIDEO_SIZES = [
  { id: "reel", label: "Reel or story 1080 x 1920", width: 1080, height: 1920 },
  { id: "square", label: "Square 1080 x 1080", width: 1080, height: 1080 },
  { id: "portrait", label: "Portrait post 1080 x 1350", width: 1080, height: 1350 },
  { id: "wide", label: "Wide 1920 x 1080", width: 1920, height: 1080 },
] as const;
export type VideoSizeId = (typeof VIDEO_SIZES)[number]["id"];

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/* ── Reading and writing ─────────────────────────────────────────────────── */

/** A widget's moves, cleaned (anything unknown dropped). Null = still. */
export function motionOf(f: Frame | undefined | null): CanvasMotion | null {
  const m = f?.anim;
  if (!m || typeof m !== "object") return null;
  const out: CanvasMotion = {};
  if (m.in && (ARRIVE_MOVES.some((x) => x.value === m.in) || m.in === "count" || m.in === "grow")) out.in = m.in;
  if (m.out && LEAVE_MOVES.some((x) => x.value === m.out)) out.out = m.out;
  const drift = Array.isArray(m.drift) && m.drift.length === 2 ? m.drift.map((v) => Number(v)) : null;
  if (drift && drift.every((v) => Number.isFinite(v) && v >= 1 && v <= 1.5) && drift[0] !== drift[1]) out.drift = [drift[0], drift[1]];
  if (!out.in && !out.out && !out.drift) return null;
  if (m.speed === "slow" || m.speed === "fast") out.speed = m.speed;
  const after = num(m.after);
  if (after && after > 0) out.after = Math.min(30, Math.round(after * 100) / 100);
  if (m.dir === "down" && out.in === "wipe") out.dir = "down";
  return out;
}

/** The moves to keep on a frame: undefined when there is nothing to keep (no key is left behind). */
export function cleanMotion(m: CanvasMotion | null | undefined): CanvasMotion | undefined {
  return motionOf(m ? ({ x: 0, y: 0, w: 1, h: 1, anim: m } as Frame) : null) ?? undefined;
}

export interface PageMotion {
  move?: PageMove;
  /** Page length, seconds. */
  seconds?: number;
}

/** A page's own move and length (kept on the page's ext). */
export function pageMotionOf(doc: DesignDoc | null | undefined): PageMotion {
  const m = (doc?.ext as { motion?: PageMotion } | undefined)?.motion;
  if (!m || typeof m !== "object") return {};
  const out: PageMotion = {};
  if (PAGE_MOVES.some((x) => x.value === m.move)) out.move = m.move;
  const s = num(m.seconds);
  if (s !== null) out.seconds = clamp(Math.round(s * 10) / 10, MIN_PAGE_SECONDS, MAX_PAGE_SECONDS);
  return out;
}

/** How long a page stays, seconds. */
export function pageSeconds(doc: DesignDoc | null | undefined): number {
  return pageMotionOf(doc).seconds ?? PAGE_SECONDS;
}

/** Does anything on these pages move (a widget's moves or a page move)? */
export function anythingMoves(pages: DesignDoc[]): boolean {
  return pages.some((p, i) => (i > 0 && !!pageMotionOf(p).move) || p.sections.some((s) => s.columns.some((c) => c.widgets.some((w) => !!motionOf(w.frame)))));
}

/** Words that hold a number (Count up is offered for them). */
export function hasNumber(text: string): boolean {
  return /\d/.test(text.replace(/<[^>]*>|&[#\w]+;/g, ""));
}

/** Count up is offered for these widgets' words. */
export const COUNT_TYPES = new Set(["heading", "text", "text-combo"]);
/** The content fields Count up counts in. */
const COUNT_FIELDS = ["text", "body", "top", "bottom", "title", "label"];

/** The words of a widget that Count up would count (all its counted fields together). */
export function countableWords(content: Record<string, unknown> | undefined): string {
  return COUNT_FIELDS.map((k) => (typeof content?.[k] === "string" ? String(content[k]) : "")).join(" ");
}

/* ── The timeline ────────────────────────────────────────────────────────── */

export interface Timeline {
  /** Seconds, all pages. */
  total: number;
  starts: number[];
  lengths: number[];
}

export function timeline(pages: DesignDoc[]): Timeline {
  const lengths = pages.map((p) => pageSeconds(p));
  const starts: number[] = [];
  let at = 0;
  for (const l of lengths) { starts.push(at); at += l; }
  return { total: Math.round(at * 1000) / 1000, starts, lengths };
}

export interface FrameAt {
  page: number;
  /** Seconds into that page. */
  local: number;
  /** While the page is coming in: from which page, which move, how far (0 to 1, eased). */
  move: { from: number; kind: PageMove; p: number } | null;
}

/** Which page shows at `t` seconds, how far into it, and whether its page move is playing. */
export function frameAt(pages: DesignDoc[], t: number, tl: Timeline = timeline(pages)): FrameAt {
  const n = pages.length;
  if (!n) return { page: 0, local: 0, move: null };
  const time = clamp(t, 0, tl.total);
  let page = n - 1;
  for (let i = 0; i < n; i++) if (time < tl.starts[i] + tl.lengths[i]) { page = i; break; }
  const local = time - tl.starts[page];
  const kind = page > 0 ? pageMotionOf(pages[page]).move : undefined;
  const len = Math.min(PAGE_MOVE_SECONDS, tl.lengths[page] / 2);
  const move = kind && local < len ? { from: page - 1, kind, p: easeInOut(local / len) } : null;
  return { page, local, move };
}

/** The frame times of a video: frame i at i / fps seconds, every frame inside the timeline. */
export function frameTimes(total: number, fps: number): number[] {
  const count = Math.max(1, Math.round(total * fps));
  return Array.from({ length: count }, (_, i) => i / fps);
}

/* ── One widget at one moment ────────────────────────────────────────────── */

export const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
export const easeIn = (x: number) => Math.pow(clamp(x, 0, 1), 3);
export const easeInOut = (x: number) => { const t = clamp(x, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
/** A little past and back (Pop). */
export const easeOutBack = (x: number) => { const t = clamp(x, 0, 1); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

export interface MotionState {
  opacity: number;
  /** px, page units. */
  dx: number;
  dy: number;
  /** About its center. */
  scale: number;
  /** Degrees, about its center, added to its own turn. */
  rotate: number;
  /** Wipe: the share of its width shown, from the left (1 = all). */
  wipe: number;
  /** Wipe: "down" reveals from the top, else from the left. */
  wipeDir?: "down";
  /** Count up and Grow: how far (0 to 1). */
  progress: number;
}

export const STILL: MotionState = { opacity: 1, dx: 0, dy: 0, scale: 1, rotate: 0, wipe: 1, progress: 1 };

/** Seconds an arrival or a leave takes. */
export function moveSeconds(m: CanvasMotion, which: "in" | "out"): number {
  const s = SPEED_S[m.speed ?? "normal"];
  return which === "in" && (m.in === "count" || m.in === "grow") ? s * 2 : s;
}

/**
 * Where a widget is at `local` seconds into a page `length` seconds long, on a
 * page `box` big. Before its start it is not there yet (counting and growing
 * widgets show at nothing); after its arrival it is still until its leave,
 * which ends with the page.
 */
export function motionState(m: CanvasMotion | null | undefined, local: number, length: number, box: { width: number; height: number }): MotionState {
  const mo = m ? cleanMotion(m) : undefined;
  if (!mo) return STILL;
  const s: MotionState = { ...STILL };
  if (mo.in) {
    const start = mo.after ?? 0;
    const p = (local - start) / moveSeconds(mo, "in");
    if (p < 1) {
      const e = easeOut(p);
      switch (mo.in) {
        case "fade": s.opacity = e; break;
        case "rise": s.opacity = e; s.dy = (1 - e) * box.height * 0.06; break;
        case "pan": s.opacity = e; s.dx = -(1 - e) * box.width * 0.12; break;
        case "pop": s.opacity = clamp(p / 0.4, 0, 1); s.scale = 0.5 + 0.5 * easeOutBack(p); break;
        case "wipe": s.wipe = e; if (mo.dir === "down") s.wipeDir = "down"; break;
        case "breathe": s.opacity = e; s.scale = 1.25 - 0.25 * e; break;
        case "tumble": s.opacity = e; s.rotate = -120 * (1 - e); s.scale = 0.4 + 0.6 * e; break;
        case "count": case "grow": s.progress = e; break;
      }
      if (p <= 0 && mo.in !== "count" && mo.in !== "grow") s.opacity = 0;
    }
  }
  if (mo.out) {
    const d = moveSeconds(mo, "out");
    const p = (local - (length - d)) / d;
    if (p > 0) {
      const e = easeIn(p);
      switch (mo.out) {
        case "fade": s.opacity *= 1 - e; break;
        case "drop": s.opacity *= 1 - e; s.dy += e * box.height * 0.06; break;
        case "pan": s.opacity *= 1 - e; s.dx += e * box.width * 0.12; break;
      }
    }
  }
  // Drift: a slow, even zoom from the page's first moment to its last.
  if (mo.drift) s.scale *= mo.drift[0] + (mo.drift[1] - mo.drift[0]) * clamp(length > 0 ? local / length : 1, 0, 1);
  s.opacity = clamp(s.opacity, 0, 1);
  return s;
}

/* ── Count up ────────────────────────────────────────────────────────────── */

const NUMBER = /\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/g;

/** One number at `p` of its way from 0, written the way it was written (its decimals, its thousands commas). */
function countNumber(written: string, p: number): string {
  const commas = written.includes(",");
  const plain = written.replace(/,/g, "");
  const decimals = plain.includes(".") ? plain.split(".")[1].length : 0;
  const v = Number(plain) * clamp(p, 0, 1);
  const fixed = v.toFixed(decimals);
  if (!commas) return fixed;
  const [whole, frac] = fixed.split(".");
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (frac ? `.${frac}` : "");
}

/** Words with every number counted to `p` (markup and entities untouched). */
export function countUpWords(text: string, p: number): string {
  if (p >= 1) return text;
  return text.split(/(<[^>]*>|&[#\w]+;)/).map((part) => (part.startsWith("<") || /^&[#\w]+;$/.test(part) ? part : part.replace(NUMBER, (n) => countNumber(n, p)))).join("");
}

/** A widget's content with its numbers counted to `p` (only the fields Count up counts). */
export function countUpContent(content: Record<string, unknown>, p: number): Record<string, unknown> {
  if (p >= 1) return content;
  const out = { ...content };
  for (const k of COUNT_FIELDS) if (typeof out[k] === "string") out[k] = countUpWords(String(out[k]), p);
  return out;
}

/* ── Writing a page's settings ───────────────────────────────────────────── */

/** This design > Page move and Page length, on page `page` (nothing kept when both are the defaults). */
export function setPageMotion(site: DesignSite, page: number, patch: PageMotion): DesignSite {
  return {
    ...site,
    pages: site.pages.map((p, i) => {
      if (i !== page) return p;
      const cur = pageMotionOf(p);
      const next: PageMotion = { ...cur, ...patch };
      if (!next.move) delete next.move;
      if (next.seconds === undefined || !Number.isFinite(next.seconds) || next.seconds === PAGE_SECONDS) delete next.seconds;
      else next.seconds = clamp(Math.round(next.seconds * 10) / 10, MIN_PAGE_SECONDS, MAX_PAGE_SECONDS);
      const ext = { ...(p.ext ?? {}) } as Record<string, unknown>;
      if (Object.keys(next).length) ext.motion = next; else delete ext.motion;
      const out = { ...p, ext };
      if (!Object.keys(ext).length) delete (out as { ext?: unknown }).ext;
      return out;
    }),
  };
}

/** The video size a design gets unless one is picked: its own shape (tall: reel, wide: wide, else square). */
export function defaultVideoSize(doc: DesignDoc | null | undefined): VideoSizeId {
  const s = doc?.size;
  if (!s || !s.width || !s.height) return "square";
  const r = s.width / s.height;
  return r < 0.8 ? "reel" : r > 1.25 ? "wide" : "square";
}
