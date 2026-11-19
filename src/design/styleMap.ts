/**
 * design/styleMap.ts — the Style tab's look, said in the stored document's own
 * style (one Creative Studio loose end, 11 Nov 2026).
 *
 * Brandon: "Style-tab changes in Document Studio don't reach the customer's
 * copy or the PDF." A proposal (and a WordPress page) is stored in the older
 * document format, whose own `style` (builder/style.ts ElementStyle, §11.8) is
 * what the customer's page (builder/render.ts), oliver-api's PDF
 * (lib/documentModel.js flattenDocument) and arion-api's publish
 * (`__style` → Elementor settings) already read. The studios edit a design
 * StyleSet (design/schema.ts). These two functions say one in the other, so
 * the document the studio edits is the document the customer, the PDF and the
 * website get.
 *
 *   designFromElement(es)            the stored look as the Style tab shows it
 *   elementFromDesign(ss, base)      the Style tab's look written back onto the
 *                                    stored style. ONLY the keys that changed
 *                                    (against designFromElement(base)) are
 *                                    written, so a look the Style tab cannot
 *                                    show (a video background, a sticky box) is
 *                                    kept, and an untouched document keeps its
 *                                    bytes.
 *
 * What the stored format can say: padding, margin, background (color,
 * picture, gradient), border, corners, shadow, min height, gap, text
 * alignment, typography (size, weight, line height, letter spacing, font,
 * color), hide on tablet / phone, CSS id and classes; per screen (base,
 * tablet, phone). The rest of the Style tab (hover, entrance effects,
 * transforms, filters) is the studio's own and is kept by the caller beside
 * the document (`_ds` on a proposal).
 *
 * Colors: the Style tab may hold a brand token ("@primary"); the stored format
 * holds a CSS color, so a token is resolved through `opts.color` (the studio's
 * colorResolver) and dropped when nothing resolves it.
 *
 * Pure: no React.
 */
import { cssColour, TYPE_DECORATIONS, TYPE_STYLES, TYPE_TRANSFORMS, type ElementStyle, type StyleLayer } from "../builder/style";
import type { Sides, StyleProps, StyleSet } from "./schema";

type Json = Record<string, any>;

export interface StyleMapOpts {
  /** A Style-tab color ("@primary" or a literal) as a CSS color, or undefined. */
  color?: (v: string) => string | undefined;
  /** A Style-tab font ("heading", "body" or a family) as a family, or undefined. */
  font?: (v: string) => string | undefined;
  /** Design keys left alone in both directions (a section's background rides elsewhere). */
  skip?: string[];
}

const clone = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function colorOut(v: unknown, o: StyleMapOpts): string | undefined {
  if (typeof v !== "string" || !v.trim()) return undefined;
  const s = v.trim();
  const r = o.color ? o.color(s) : s.startsWith("@") ? undefined : s;
  return cssColour(r);
}

function fontOut(v: unknown, o: StyleMapOpts): string | undefined {
  if (typeof v !== "string" || !v.trim()) return undefined;
  const r = o.font ? o.font(v.trim()) : v.trim() === "heading" || v.trim() === "body" ? undefined : v.trim();
  return r && r.trim() ? r.trim() : undefined;
}

function sidesIn(v: unknown): Sides | undefined {
  if (!v || typeof v !== "object") return undefined;
  const out: Sides = {};
  for (const k of ["top", "right", "bottom", "left"] as const) if (isNum((v as Json)[k])) out[k] = (v as Json)[k];
  return Object.keys(out).length ? out : undefined;
}

function sidesOut(v: unknown): StyleLayer["padding"] | undefined {
  if (!v || typeof v !== "object") return undefined;
  const s = v as Sides;
  // The stored format is px; em and rem are 16px; % and vw have no px of their own.
  const unit = s.unit ?? "px";
  const k = unit === "px" ? 1 : unit === "em" || unit === "rem" ? 16 : 0;
  if (!k) return undefined;
  const out: Json = {};
  for (const side of ["top", "right", "bottom", "left"] as const) if (isNum(s[side])) out[side] = Math.round((s[side] as number) * k);
  return Object.keys(out).length ? out : undefined;
}

/**
 * One design key ⇄ the stored layer. `get` reads the stored layer as the Style
 * tab's value; `set` writes the Style tab's value (undefined clears it).
 */
interface Mapper { key: keyof StyleProps; get: (el: Json) => unknown; set: (el: Json, v: any, o: StyleMapOpts) => void }

const classicBg = (el: Json): Json | null => {
  const bg = el.background;
  return bg && typeof bg === "object" && (!bg.type || bg.type === "classic") ? bg : null;
};
function putBg(el: Json, bg: Json | null) {
  if (bg && Object.keys(bg).filter((k) => k !== "type").length) el.background = bg;
  else delete el.background;
}

/** The words a stored Capitals / Style / Line may hold (builder/style.ts TYPE_*). */
const TYPE_WORDS: Record<string, readonly string[]> = { transform: TYPE_TRANSFORMS, style: TYPE_STYLES, decoration: TYPE_DECORATIONS };

function typo(key: keyof StyleProps, stored: string, kind: "num" | "color" | "font" | "word"): Mapper {
  return {
    key,
    get: (el) => el.typography?.[stored],
    set: (el, v, o) => {
      const t: Json = { ...(el.typography ?? {}) };
      const out = kind === "num" ? (isNum(v) ? v : undefined) : kind === "color" ? colorOut(v, o)
        : kind === "word" ? (TYPE_WORDS[stored]?.includes(String(v)) ? String(v) : undefined) : fontOut(v, o);
      if (out === undefined) delete t[stored]; else t[stored] = out;
      if (Object.keys(t).length) el.typography = t; else delete el.typography;
    },
  };
}

function plainNum(key: keyof StyleProps): Mapper {
  return { key, get: (el) => (isNum(el[key]) ? el[key] : undefined), set: (el, v) => { if (isNum(v)) el[key] = v; else delete el[key]; } };
}

const SHADOW_IN: Record<string, StyleProps["shadow"]> = { none: "none", soft: "sm", strong: "lg" };
const SHADOW_OUT: Record<string, string> = { none: "none", sm: "soft", md: "soft", lg: "strong" };
const BORDER_KINDS = ["solid", "dashed", "dotted"];

const MAPPERS: Mapper[] = [
  { key: "padding", get: (el) => sidesIn(el.padding), set: (el, v) => { const s = sidesOut(v); if (s) el.padding = s; else delete el.padding; } },
  { key: "margin", get: (el) => sidesIn(el.margin), set: (el, v) => { const s = sidesOut(v); if (s) el.margin = s; else delete el.margin; } },
  {
    key: "background",
    get: (el) => classicBg(el)?.color,
    set: (el, v, o) => {
      const c = colorOut(v, o);
      const bg: Json = { ...(classicBg(el) ?? {}) };
      if (c) bg.color = c; else delete bg.color;
      putBg(el, bg);
    },
  },
  {
    key: "backgroundImage",
    get: (el) => { const src = classicBg(el)?.image; return typeof src === "string" && src ? { src } : undefined; },
    set: (el, v) => {
      const bg: Json = { ...(classicBg(el) ?? {}) };
      const src = v && typeof v === "object" ? String((v as Json).src ?? "") : "";
      if (src) bg.image = src; else delete bg.image;
      putBg(el, bg);
    },
  },
  {
    key: "gradient",
    get: (el) => {
      const bg = el.background;
      if (!bg || bg.type !== "gradient") return undefined;
      return { from: bg.color, to: bg.colorB, ...(isNum(bg.angle) ? { angle: bg.angle } : {}) };
    },
    set: (el, v, o) => {
      if (v && typeof v === "object") {
        const from = colorOut((v as Json).from, o); const to = colorOut((v as Json).to, o);
        if (from && to) { el.background = { type: "gradient", gradient: "linear", color: from, colorB: to, ...(isNum((v as Json).angle) ? { angle: (v as Json).angle } : {}) }; return; }
      }
      if (el.background?.type === "gradient") delete el.background;
    },
  },
  {
    key: "border",
    get: (el) => {
      const b = el.border;
      if (!b || typeof b !== "object" || !isNum(b.width)) return undefined;
      return { width: b.width, color: b.color ?? "", ...(BORDER_KINDS.includes(b.style) ? { style: b.style } : {}) };
    },
    set: (el, v, o) => {
      if (v && typeof v === "object" && isNum((v as Json).width)) {
        const c = colorOut((v as Json).color, o);
        el.border = { width: (v as Json).width, ...(c ? { color: c } : {}), ...(BORDER_KINDS.includes((v as Json).style) ? { style: (v as Json).style } : {}) };
      } else delete el.border;
    },
  },
  plainNum("radius"),
  {
    key: "shadow",
    get: (el) => (typeof el.shadow === "string" ? SHADOW_IN[el.shadow] : undefined),
    set: (el, v) => { const s = typeof v === "string" ? SHADOW_OUT[v] : undefined; if (s) el.shadow = s; else delete el.shadow; },
  },
  plainNum("minHeight"),
  plainNum("gap"),
  {
    key: "align",
    get: (el) => (["left", "center", "right", "justify"].includes(el.align) ? el.align : undefined),
    set: (el, v) => { if (["left", "center", "right", "justify"].includes(v)) el.align = v; else delete el.align; },
  },
  { key: "hidden", get: (el) => (el.hidden === true ? true : undefined), set: (el, v) => { if (v === true) el.hidden = true; else delete el.hidden; } },
  typo("fontSize", "size", "num"),
  typo("fontWeight", "weight", "num"),
  typo("lineHeight", "lineHeight", "num"),
  typo("letterSpacing", "letterSpacing", "num"),
  typo("color", "color", "color"),
  typo("fontFamily", "font", "font"),
  // Capitals, Style and Line (18 Nov 2026): they changed the canvas only.
  typo("textTransform", "transform", "word"),
  typo("fontStyle", "style", "word"),
  typo("textDecoration", "decoration", "word"),
];

const LAYERS: [keyof StyleSet, "tablet" | "phone" | null][] = [["base", null], ["tablet", "tablet"], ["phone", "phone"]];

function layerIn(el: Json | undefined, o: StyleMapOpts): StyleProps | undefined {
  if (!el) return undefined;
  const out: Json = {};
  for (const m of MAPPERS) {
    if (o.skip?.includes(m.key as string)) continue;
    const v = m.get(el);
    if (v !== undefined && v !== null && v !== "") out[m.key as string] = v;
  }
  return Object.keys(out).length ? (out as StyleProps) : undefined;
}

/** The stored look as the Style tab shows it; undefined when it says nothing the tab can show. */
export function designFromElement(es: ElementStyle | undefined | null, o: StyleMapOpts = {}): StyleSet | undefined {
  if (!es || typeof es !== "object") return undefined;
  const out: StyleSet = {};
  for (const [dk, ek] of LAYERS) {
    const l = layerIn(ek ? (es as Json)[ek] : (es as Json), o);
    if (l) (out as Json)[dk] = l;
  }
  if (typeof es.cssId === "string" && es.cssId) out.cssId = es.cssId;
  if (typeof es.cssClasses === "string" && es.cssClasses) out.className = es.cssClasses;
  return Object.keys(out).length ? out : undefined;
}

/**
 * The Style tab's look written onto the stored style. Only what changed
 * against `designFromElement(base)` is written; everything else in `base`
 * stays exactly as it was (same object shape, same key order where untouched).
 */
export function elementFromDesign(ss: StyleSet | undefined | null, base: ElementStyle | undefined | null, o: StyleMapOpts = {}): ElementStyle | undefined {
  const prev = designFromElement(base ?? undefined, o) ?? {};
  const now = ss ?? {};
  const out: Json = clone(base ?? {}) ?? {};
  for (const [dk, ek] of LAYERS) {
    const dNow = ((now as Json)[dk] ?? {}) as Json;
    const dPrev = ((prev as Json)[dk] ?? {}) as Json;
    const el: Json = ek ? { ...(out[ek] ?? {}) } : out;
    for (const m of MAPPERS) {
      const k = m.key as string;
      if (o.skip?.includes(k)) continue;
      if (same(dNow[k], dPrev[k])) continue;
      m.set(el, dNow[k], o);
    }
    if (ek) { if (Object.keys(el).length) out[ek] = el; else delete out[ek]; }
  }
  if (!same(now.cssId, prev.cssId)) { if (now.cssId) out.cssId = now.cssId; else delete out.cssId; }
  if (!same(now.className, prev.className)) { if (now.className) out.cssClasses = now.className; else delete out.cssClasses; }
  return Object.keys(out).length ? (out as ElementStyle) : undefined;
}

/* ── A section's look ───────────────────────────────────────────────────────
   A stored section draws its background from its own `background` field (an
   inline style, so it wins over anything in `style`), and the customer's page,
   the PDF and arion-api all read it there. So the Style tab's section
   background is that field; the rest of the look is the section's `style`. */

export interface SectionLook { background?: string; style?: ElementStyle }

export function sectionDesignStyle(s: SectionLook, o: StyleMapOpts = {}): StyleSet | undefined {
  const d: StyleSet = designFromElement(s.style, { ...o, skip: [...(o.skip ?? []), "background"] }) ?? {};
  if (typeof s.background === "string" && s.background.trim()) d.base = { ...(d.base ?? {}), background: s.background.trim() };
  return Object.keys(d).length ? d : undefined;
}

/** The section's `background` and `style` after the Style tab's look; `changed` false = leave the section as it was. */
export function sectionFromDesign(ss: StyleSet | undefined | null, s: SectionLook, o: StyleMapOpts = {}): { changed: boolean; background: string; style: ElementStyle | undefined } {
  const loaded = sectionDesignStyle(s, o);
  if (same(ss ?? undefined, loaded)) return { changed: false, background: s.background ?? "", style: s.style };
  const bgNow = ss?.base?.background;
  const bgWas = loaded?.base?.background;
  const background = same(bgNow, bgWas) ? (s.background ?? "") : colorOut(bgNow, o) ?? "";
  const style = elementFromDesign(ss, s.style, { ...o, skip: [...(o.skip ?? []), "background"] });
  return { changed: true, background, style };
}
