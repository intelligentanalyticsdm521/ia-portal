/**
 * design/schema.ts — THE Design Builder's own document format (ARION redesign
 * scope 2026-10-22, work step 4, phase 1).
 *
 * One engine for every mode (Website, Documents, Design Studio, Logo, Social,
 * Email Studio).
 * A document is OUR JSON, never Elementor's:
 *
 *     doc ── sections[] ── columns[] ── widgets[]
 *
 * Every widget keeps CONTENT and LOOK apart:
 *
 *   content  named slots (a heading's `text`, a button's `label` and `link`,
 *            an image's `image`). Words, pictures, links, lists. A theme
 *            never touches them.
 *   options  structural choices that are not words and not looks (a heading's
 *            level, a gallery's column count, a button's variant).
 *   style    the look, per device (base → tablet → phone), colors as theme or
 *            brand TOKENS ("@primary") or literals the brand check can flag.
 *
 * A theme is a reference on the document (`theme`), applied by the compiler as
 * CSS variables. Switching it rewrites one field and no slot.
 *
 * PURE: no React, no DOM, no Date, no random. The Portal preview and the
 * server publish import the same module (node runs it through the Portal's TS
 * loader; Vite bundles it).
 */

export const DESIGN_SCHEMA = "ia-design" as const;
export const DESIGN_SITE_SCHEMA = "ia-design-site" as const;
/** Bump on any change a reader must know about; `normalizeDoc` upgrades. */
export const DESIGN_SCHEMA_VERSION = 1 as const;

export type ModeId = "website" | "document" | "designhub" | "logo" | "social" | "email";

/** Every mode id, in one list (normalizeDoc and the JSON schema read it). */
export const MODE_IDS: readonly ModeId[] = ["website", "document", "designhub", "logo", "social", "email"];

/* ── Content slot values ─────────────────────────────────────────────────── */

export interface ImageVariant {
  /** A modern-format source, e.g. "image/avif" or "image/webp". */
  type: string;
  /** A srcset string: "a.avif 480w, b.avif 960w". */
  srcset: string;
}

export interface ImageValue {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  /** Width-described fallbacks in the original format: [{w, src}]. */
  sizes?: { w: number; src: string }[];
  /** Modern formats, emitted as <source> inside <picture>. */
  variants?: ImageVariant[];
  /** Where the picture came from: "upload" | "ai" | "library" | "url". */
  origin?: string;
  /**
   * The Creative Studio asset it is. Library addresses are signed and expire,
   * so the builder refreshes `src` from this id when a design opens, and the
   * publish copies the file into the site.
   */
  assetId?: string;
}

export interface LinkValue {
  href: string;
  /** Open in a new tab. */
  newTab?: boolean;
  /** Ask search engines not to follow it (rel="nofollow"). */
  nofollow?: boolean;
}

/**
 * An icon from the library or an uploaded SVG (parity spec item 8): the
 * drawing travels WITH the design, so the compiler and the published page
 * never need the library (a plain string is one of the built-in names).
 */
export interface IconValue {
  name: string;
  /** Inner SVG markup, sanitized (no script, no events, no outside links), drawn in currentColor. */
  svg: string;
  /** "0 0 24 24" when absent. */
  viewBox?: string;
  /** "stroke" (drawn with lines, the library's) or "fill" (an uploaded mark). */
  paint?: "stroke" | "fill";
}

/** A slot holds one of these. Lists hold records of the same. */
export type SlotValue =
  | string
  | number
  | boolean
  | ImageValue
  | LinkValue
  | IconValue
  | SlotRecord[]
  | null;

export interface SlotRecord {
  [slot: string]: SlotValue | undefined;
}

/* ── Style ───────────────────────────────────────────────────────────────── */

/**
 * A color is a TOKEN ("@primary", "@accent", "@text", "@muted", "@bg",
 * "@surface", "@border", "@secondary", "@brand-accent", "@on-primary") or a CSS
 * literal ("#1a2b3c", "rgb(…)"). Tokens follow the brand kit and the theme;
 * literals do not, which is what the brand check flags.
 */
export type ColorValue = string;

/**
 * Four sides of a margin or padding. A number is in `unit` (px when absent, so
 * older designs keep their bytes); a margin side may be "auto" (parity spec
 * item 12: auto margins push a box over).
 */
export interface Sides {
  top?: number | "auto";
  right?: number | "auto";
  bottom?: number | "auto";
  left?: number | "auto";
  unit?: "px" | "%" | "em" | "rem" | "vw";
}

export interface StyleProps {
  color?: ColorValue;
  background?: ColorValue;
  /** A background picture behind the box (sections and columns). */
  backgroundImage?: ImageValue;
  /** A color laid over the background picture, with its opacity 0–1. */
  overlay?: { color: ColorValue; opacity: number };
  /** "heading" | "body" (the brand kit's fonts) or a literal family. */
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  lineHeight?: number;
  letterSpacing?: number;
  textTransform?: "none" | "uppercase" | "capitalize" | "lowercase";
  align?: "left" | "center" | "right" | "justify";
  padding?: Sides;
  margin?: Sides;
  radius?: number;
  border?: { width: number; color: ColorValue; style?: "solid" | "dashed" | "dotted" };
  shadow?: "none" | "sm" | "md" | "lg";
  maxWidth?: number;
  minHeight?: number;
  gap?: number;
  /** Columns: how children sit vertically. */
  alignItems?: "start" | "center" | "end" | "stretch";
  hidden?: boolean;
  /* Added 28 Oct 2026 (Elementor's Style and Advanced tabs). Absent = no CSS, so older designs compile byte for byte. */
  fontStyle?: "normal" | "italic";
  textDecoration?: "none" | "underline" | "line-through";
  /** Canvas only (Style > Typography > List, Canvas parity 16 Nov 2026): a bullet or the line's number in front of each line. */
  list?: "bullet" | "number";
  /** Canvas only (an Image's Style > Shadow, Canvas parity 16 Nov 2026): a drop shadow, a glow, an outline or a curved shadow under it. */
  pictureShadow?: "drop" | "glow" | "outline" | "curved";
  /** Canvas only (This design > Photo or pattern behind it, Canvas parity 16 Nov 2026): a pattern over the page's color. */
  bgPattern?: { kind: "stripes" | "dots" | "grid" | "checks"; color?: ColorValue; size?: number };
  /** Advanced: a fixed width in px (Elementor's Custom width). */
  width?: number;
  /** Advanced: stacking order (website and documents). */
  zIndex?: number;
  /** Advanced: "relative" lets a z-index apply; "absolute" takes it out of the flow; "sticky" stays on screen while the page scrolls (website only). */
  position?: "relative" | "absolute" | "sticky";
  /** Advanced: offsets for an absolute position, in px. */
  offset?: Sides;
  /*
   * Added 1 Nov 2026 (parity spec items 5, 9, 11, 12, 15). Absent = no CSS, so
   * older designs compile byte for byte; each is appended after the props above.
   */
  /** Advanced > Layout > Width: Default (as the widget is), Full width, Inline (as wide as its content), Custom (width + widthUnit). */
  widthMode?: "default" | "full" | "inline" | "custom";
  widthUnit?: "px" | "%" | "vw";
  /** Advanced > Layout > Align self: where the box sits across its column or Container. */
  alignSelf?: "start" | "center" | "end" | "stretch" | "baseline";
  maxWidthUnit?: "px" | "%" | "vw";
  /** Style > Typography: size unit (px when absent), word spacing (px), text shadow. */
  fontSizeUnit?: "px" | "em" | "rem" | "vw";
  wordSpacing?: number;
  textShadow?: { x: number; y: number; blur: number; color: ColorValue };
  /** Style: 0-1. */
  opacity?: number;
  /** Style > CSS filters (Image, Video, Map): blur px, the others in % (100 = as it is), hue in degrees. */
  filter?: { blur?: number; brightness?: number; contrast?: number; saturate?: number; hue?: number; grayscale?: number };
  /**
   * Style > Background type: a gradient (wins over the plain background color). Linear (an angle)
   * or radial, with an optional middle color. Radial is `kind: "radial"` (11 Nov 2026 port, drawn
   * from the middle) or `type: "radial"` (G7, 12 Nov 2026: from a center point `at`); either one
   * means radial, and the builder writes both. Absent `kind`, `type`, `via` and `at` = the two-color
   * linear gradient, byte for byte.
   */
  gradient?: { from: ColorValue; to: ColorValue; angle?: number; kind?: "linear" | "radial"; via?: ColorValue; type?: "linear" | "radial"; at?: { x: number; y: number } };
  /** Style > Colors > Text gradient (11 Nov 2026 port): the words painted with a two-color gradient (wins over the text color). */
  textGradient?: { from: ColorValue; to: ColorValue; angle?: number; kind?: "linear" | "radial" };
  /**
   * Style > Background > Glows (G7, 12 Nov 2026): soft round glows laid over the background color
   * or gradient, first on top (the getida.ai dark bands' purple and aqua). Up to 4.
   */
  glows?: Glow[];
  /** Style > Box shadow, custom: wins over the preset `shadow`. */
  boxShadow?: { x: number; y: number; blur: number; spread?: number; color: ColorValue; inset?: boolean };
  /** Advanced > Transform: rotate (degrees), scale (1 = as it is), move x/y (px). Used by Hover too. */
  transform?: { rotate?: number; scale?: number; x?: number; y?: number };
  /** A fixed height in px (a part's icon or picture size, parity spec item 20). Absent = no CSS. */
  height?: number;
}



/** A soft round glow (Style > Background > Glows, G7). Positions in % of the box, sizes in px. */
export interface Glow {
  color: ColorValue;
  /** Center, % across and down (50 = the middle). */
  x: number;
  y: number;
  /** px; height defaults to the width (a circle). */
  width: number;
  height?: number;
  /** Where it has faded to clear, % of its size (default 60). */
  fade?: number;
  /** 0-100, how strong the color is (default 100: the color as it is). */
  strength?: number;
}

/**
 * Elementor's Flexbox Container settings, for a section's columns, a column's
 * widgets, and (as options) a Box. Absent = the layout as it always was.
 */
export interface FlexSpec {
  direction?: "row" | "column";
  /** Right-to-left / bottom-to-top. */
  reverse?: boolean;
  justify?: "start" | "center" | "end" | "between" | "around" | "evenly";
  align?: "start" | "center" | "end" | "stretch";
  wrap?: boolean;
  /** px */
  gap?: number;
}

export type AnimationName = "fade" | "rise" | "zoom" | "slide-left" | "slide-right"
  /* Added 1 Nov 2026 (parity spec item 27). */
  | "fall" | "zoom-out" | "bounce" | "flip" | "turn"
  /* Word by word (15 Nov 2026, getida.ai's hero, approved): a Heading's words rise into place one at a time, once, when the page opens. */
  | "words";

export interface AnimationSpec {
  name: AnimationName;
  /** ms */
  duration?: number;
  /** ms */
  delay?: number;
  /** "load" plays on page load; "scroll" plays as it enters the screen (CSS only). */
  trigger?: "load" | "scroll";
}

/**
 * Advanced > Motion effects > Ambient effect (15 Nov 2026): a continuous effect, CSS only, that
 * keeps playing while the element is on screen (getida.ai's shimmering "AI on every one").
 *   shimmer: a light sweeps across (the words themselves when they have a Text gradient);
 *   glow:    the glow around the box breathes (its Box shadow color, else its first Glow, else the brand color);
 *   float:   a gentle up and down;
 *   drift:   the Background gradient and Glows slowly move;
 *   shine:   a light runs along the Border (needs a Border and a Background color or gradient).
 * Added 15 Nov 2026 (Intelligent Analytics' quiet effects; Subtle is the approved mockup's look):
 *   light:   Moving light: the Glows, softened, drift behind what it holds on a layer of their own (needs Glows);
 *   ring:    a soft ring spreads out from it and fades (its color, else its Border color, else the action color);
 *   sheen:   now and then a light sweeps across it (made for buttons).
 * Added 15 Nov 2026 (getida.ai's bold effects, approved):
 *   aurora:  a big, slow field of two or three colors flows behind what a section or column holds, dim under the words.
 */
export type AmbientName = "shimmer" | "glow" | "float" | "drift" | "shine" | "light" | "ring" | "sheen" | "aurora";

export interface AmbientSpec {
  name: AmbientName;
  /** "subtle" (the default: slower, softer, smaller) or "bold" (getida.ai's mockup). */
  strength?: "subtle" | "bold";
  /** Start after, in seconds (0-30): things that take turns (Ring on steps 1 to 4). Absent = at once (the bytes as before). */
  delay?: number;
  /**
   * Ring: the ring's color. Absent = its Border color, else the action color.
   * Glow pulse (15 Nov 2026): a ring of this color pulses around the glow (getida.ai's Start free). Absent = the glow alone, as before.
   */
  color?: ColorValue;
  /** Aurora: its two or three colors. Absent = the Brand kit's primary, accent and action colors. */
  colors?: ColorValue[];
  /** Aurora: where the light is kept dim so the words stay easy to read. Absent = "left" (the words on the left, the mockup). */
  dim?: "left" | "right" | "even";
}

export interface StyleSet {
  base?: StyleProps;
  tablet?: StyleProps;
  phone?: StyleProps;
  animation?: AnimationSpec;
  /** A continuous effect (Ambient effect). Absent = no CSS (older designs keep their bytes). */
  ambient?: AmbientSpec;
  /** Extra class names for the author's own CSS (sanitized). */
  className?: string;
  /** Advanced: the element's id for the author's own CSS or links (sanitized). */
  cssId?: string;
  /**
   * Advanced, Responsive: hide on these screens only (Elementor's Hide on
   * Desktop / Tablet / Mobile). Each is its own band: desktop above 1024px,
   * tablet 768-1024px, phone up to 767px.
   */
  hideOn?: { desktop?: boolean; tablet?: boolean; phone?: boolean };
  /**
   * Style, per part of a compound widget (Image box: picture, title, text,
   * link): each part styled on its own. Keys are the widget definition's
   * `parts`; all screens.
   */
  parts?: Record<string, StyleProps>;
  /**
   * Style > Hover (parity spec item 9): the look while the pointer is over it
   * (all screens that have a pointer), how long the change takes, and a hover
   * animation. Absent = no CSS (older designs keep their bytes).
   */
  hover?: StyleProps;
  /** ms, 0-3000; 300 when a hover is set and this is absent. */
  transition?: number;
  hoverAnimation?: HoverAnimation;
  /**
   * Style > Hover > Spinning gradient border (15 Nov 2026, getida.ai's product cards): while the pointer is over it,
   * a border of its own color and up to three more runs around it, and its shadow takes its color.
   * `color`: its own color (absent: its Box shadow color, else its Border color, else the action color);
   * `colors`: the others (absent: the Brand kit's primary and accent). Absent = no CSS (older designs keep their bytes).
   */
  hoverSpin?: { color?: ColorValue; colors?: ColorValue[] };
}

export type HoverAnimation = "grow" | "shrink" | "pulse" | "push" | "bob" | "hang" | "skew" | "rotate" | "float";

/* ── The tree ────────────────────────────────────────────────────────────── */

export interface WidgetNode {
  id: string;
  type: string;
  content: Record<string, SlotValue>;
  options?: Record<string, string | number | boolean>;
  style?: StyleSet;
  /**
   * Data a mode carries through untouched (Documents keeps the proposal
   * widget it came from, so a proposal opened here saves back byte for byte).
   * Never rendered, never styled.
   */
  ext?: Record<string, unknown>;
  /** A Box (`group`) holds widgets, laid out by its options; a Tabs widget holds one Box per tab (G10). Every other type has none. */
  children?: WidgetNode[];
  /** Canvas modes (Design Studio, Logo, Social): where the widget sits on the canvas, in px. */
  frame?: Frame;
  /** A name only the author sees (Structure: double-click to rename). Never published. */
  label?: string;
  /** Structure's eye: hidden in the EDITOR only, to work around it; the published page still shows it. */
  editorHidden?: boolean;
}

export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Degrees, clockwise. */
  rotate?: number;
  /** 0–1. */
  opacity?: number;
  /** Lock ratio: resizing keeps the width and height in step (canvas basics, K1). */
  ratioLock?: boolean;
  /** Locked: it cannot be moved, resized or turned on the canvas until unlocked (K5). */
  lock?: boolean;
  /** Members of one group share this id: a click on one selects them all (K5). */
  group?: string;
  /** Hidden: kept in the design but not drawn in the exports; faint in the editor (K5). */
  hidden?: boolean;
  /** Flipped words and shapes (Canvas parity 16 Nov 2026; a picture flips with its own Flip). */
  flipH?: boolean;
  flipV?: boolean;
  /**
   * Advanced > Animation (Canvas Studio, approved Canvas mockup row 14, 16 Nov 2026): how it arrives and
   * leaves when the page is shown as slides or saved as MP4 or GIF (design/animate.ts). Absent = still.
   */
  anim?: CanvasMotion;
}

/** A canvas widget's moves (design/animate.ts holds the rules). */
export interface CanvasMotion {
  /** When it arrives; count = the numbers count up, grow = a chart's bars and line grow. */
  in?: "fade" | "rise" | "pan" | "pop" | "wipe" | "breathe" | "tumble" | "count" | "grow";
  /** When it leaves (at the end of its page). */
  out?: "fade" | "drop" | "pan";
  /** Absent = normal. */
  speed?: "slow" | "normal" | "fast";
  /** Start after this many seconds of its page (0-30). Absent = at once. */
  after?: number;
  /** Wipe only: which way it reveals. Absent = from the left; "down" = from the top (a line that draws down). */
  dir?: "down";
  /**
   * A slow zoom for the whole page (a background picture that drifts, 7 Dec 2026 infographics): its scale at the
   * page's start and at its end, about its center (1 = its own size; each 1 to 1.5). Works with or without an arrival.
   */
  drift?: [number, number];
}

/** How deep boxes may nest (Briarwood's deepest page is 7 with its section and column). */
export const MAX_BOX_DEPTH = 6;

export interface Column {
  id: string;
  /** Share of the row, 1–12. Absent = equal shares. */
  span?: number;
  /** "stack" (default) puts widgets under each other; "row" side by side, wrapping. */
  layout?: "stack" | "row";
  /** The column as a flex container (direction, reverse, justify, align, wrap, gap). Wins over `layout`. */
  flex?: FlexSpec;
  style?: StyleSet;
  widgets: WidgetNode[];
  ext?: Record<string, unknown>;
  /** Structure's eye: hidden in the editor only. */
  editorHidden?: boolean;
}

export interface Section {
  id: string;
  /** The landmark it compiles to. Website header/footer regions use their own. */
  tag?: "section" | "header" | "footer" | "nav" | "aside";
  /** A name the author sees in the navigator (never published). */
  label?: string;
  /** "contained" = content max width; "full" = edge to edge; "narrow" = reading width. */
  width?: "contained" | "full" | "narrow";
  /** How many columns sit in one row before wrapping (a grid). Absent = all in one row. */
  perRow?: number;
  /** On a phone, how many per row (default 1). */
  perRowPhone?: number;
  /**
   * On a phone: "fit" keeps every column in one row, the first and last as
   * wide as what they hold (a header's logo, menu and button; G15). Wins over
   * perRowPhone. Absent = as before.
   */
  phoneLayout?: "fit";
  /** "scheme" flips this band to the theme's other scheme (a dark band on a light page). */
  invert?: boolean;
  /** Anchor id a menu can link to (#services). */
  anchor?: string;
  /** Documents: number this section ("01 · Scope") with its label as the eyebrow. */
  numbered?: boolean;
  /** "internal" sections are notes for the team: drawn for the author, never published or printed. */
  audience?: "customer" | "internal";
  /** Documents: start a new printed page before this section. */
  pageBreakBefore?: boolean;
  /**
   * The section as a flex container of its columns (Elementor's Container):
   * direction, reverse, justify, align, wrap, gap. Absent = the column grid.
   */
  flex?: FlexSpec;
  style?: StyleSet;
  /** Structure's eye: hidden in the editor only. */
  editorHidden?: boolean;
  columns: Column[];
  ext?: Record<string, unknown>;
}

export interface ThemeRef {
  /** An IA Posts skin id (signal, spotlight, …). */
  skin: string;
  scheme: "light" | "dark";
  preset: "simple" | "classic" | "bold";
  /** Buttons and links follow the brand kit's primary color (default true). */
  useBrandColors?: boolean;
}

export interface PageMeta {
  /** The search title (the browser tab and Google's blue line); the page name and the business name when unset. */
  title?: string;
  description?: string;
  slug?: string;
  lang?: string;
  canonical?: string;
  noindex?: boolean;
  /** Social share picture. */
  image?: string;
  /** The page this one sits under (New page > Parent page): its id. Its address starts with the parent's. */
  parent?: string;
  /** This page > Page > Structured data (studio build B2, design/searchData.ts): what this page is, for search engines. */
  schema?: PageSearchData;
  /** This page > Page > Show when this page was last updated (studio build B4): a small dated line at the end. */
  showUpdated?: boolean;
}

/** What a page is, for search engines (B2). The home page is automatic (the business, arion-api). */
export type PageKind = "service" | "software" | "about" | "contact" | "articles";

export interface PageSearchData {
  /** Absent = Nothing extra. */
  kind?: PageKind;
  /** Service or Software product: its name (default the page's name). */
  name?: string;
  /** Service: the area it is offered in (default the business's). */
  area?: string;
  /** Service: who it is for. */
  audience?: string;
  /** Software product: its category (default BusinessApplication). */
  category?: string;
}

/** Page-sized modes (documents, print, social) carry a size. */
export interface PageSize {
  /** A named size from the mode ("letter", "a4", "instagram-square", …). */
  name?: string;
  width: number;
  height: number;
  unit: "px" | "in" | "mm";
  /** Print bleed, in the same unit. */
  bleed?: number;
  /** Page margins, in the same unit. */
  margin?: number;
}

/**
 * Email Studio: what an email is beyond its body. Kept on the document so a
 * campaign, a newsletter issue and a workflow email reopen with their subject.
 */
export interface EmailMeta {
  /** "email" (a campaign or a workflow email) or "newsletter" (Newsletter Studio). */
  kind?: "email" | "newsletter";
  subject?: string;
  /** The line inboxes show after the subject. */
  preheader?: string;
  /** Load the Brand kit's fonts from Google Fonts (off by default: safe font stacks). */
  webFonts?: boolean;
  /** Newsletter: the issue number shown in the masthead. */
  issue?: number;
}

export interface DesignDoc {
  schema: typeof DESIGN_SCHEMA;
  version: number;
  mode: ModeId;
  id: string;
  title: string;
  meta?: PageMeta;
  /** Content max width (website) in px. Default 1200. */
  contentWidth?: number;
  /** Page settings > Style: the page's own background (a token or a color). Absent = the theme's. */
  background?: ColorValue;
  /** Documents: words at the top and bottom of every printed page, and page numbers (parity spec item 18, D2). */
  print?: { header?: string; footer?: string; pageNumbers?: boolean };
  size?: PageSize;
  theme: ThemeRef;
  sections: Section[];
  /** Email Studio only. */
  email?: EmailMeta;
  /**
   * Website: this page's own header and footer (New page > Header and footer),
   * beating the rules in Brand & Layout. A part's id, or "none"; absent = by
   * the rules (design/siteParts.ts).
   */
  parts?: PartChoice;
  ext?: Record<string, unknown>;
}

/** A page's or post's own header and footer: a part id, "none", or absent (the rules decide). */
export interface PartChoice {
  header?: string;
  footer?: string;
}

/** A website: shared header and footer, a theme, and its pages. */
export interface DesignSite {
  schema: typeof DESIGN_SITE_SCHEMA;
  version: number;
  id: string;
  name: string;
  lang?: string;
  /** Absolute origin when published ("https://example.com"). */
  origin?: string;
  theme: ThemeRef;
  header: Section[];
  footer: Section[];
  pages: DesignDoc[];
  /** Where forms post. Dev publish target serves "/__forms". */
  formAction?: string;
  /** Site settings (item 24): global colors, fonts, buttons, layout, form fields. Absent = the theme's. */
  settings?: import("./siteSettings").SiteSettings;
  /**
   * The headers and footers built in Brand & Layout > Headers & footers (6 Nov
   * 2026), each with where it shows. Absent = the site's one `header` and
   * `footer` above, shown on every page (every site before this change);
   * design/siteParts.ts reads both.
   */
  parts?: import("./siteParts").SitePart[];
}

/* ── Defaults and normalisation ──────────────────────────────────────────── */

export const DEFAULT_THEME: ThemeRef = { skin: "signal", scheme: "light", preset: "simple", useBrandColors: true };

/** Letters, digits, dashes and underscores: class-safe, and wide enough for the proposal builder's own ids. */
const ID_OK = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;

/** An id safe in a class name and an anchor. */
export function cleanId(raw: unknown, fallback: string): string {
  const s = String(raw ?? "").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^[-_]+|-+$/g, "").slice(0, 64);
  return ID_OK.test(s) ? s : fallback;
}

function isObj(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

export function normalizeTheme(t: unknown): ThemeRef {
  const o = isObj(t) ? t : {};
  return {
    skin: typeof o.skin === "string" && o.skin ? o.skin : DEFAULT_THEME.skin,
    scheme: o.scheme === "dark" ? "dark" : "light",
    preset: o.preset === "classic" || o.preset === "bold" ? o.preset : "simple",
    useBrandColors: o.useBrandColors === false ? false : true,
  };
}

function normalizeWidget(w: unknown, fallbackId: string, seen: Set<string>, depth = 0): WidgetNode | null {
  if (!isObj(w) || typeof w.type !== "string" || !w.type) return null;
  const id = uniqueId(cleanId(w.id, fallbackId), seen);
  const out: WidgetNode = { id, type: w.type, content: isObj(w.content) ? (w.content as Record<string, SlotValue>) : {} };
  if (isObj(w.options)) out.options = w.options as WidgetNode["options"];
  if (isObj(w.style)) out.style = w.style as StyleSet;
  if (isObj(w.ext)) out.ext = w.ext;
  if (isObj(w.frame)) out.frame = w.frame as unknown as Frame;
  if (Array.isArray(w.children) && depth < MAX_BOX_DEPTH) {
    out.children = w.children.map((c, i) => normalizeWidget(c, `${id}-${i + 1}`, seen, depth + 1)).filter((c): c is WidgetNode => !!c);
  }
  return out;
}

function uniqueId(id: string, seen: Set<string>): string {
  let out = id;
  let n = 2;
  while (seen.has(out)) out = `${id}-${n++}`;
  seen.add(out);
  return out;
}

export function normalizeSections(list: unknown, prefix: string, seen: Set<string>): Section[] {
  if (!Array.isArray(list)) return [];
  return list.filter(isObj).map((s, si) => {
    const sid = uniqueId(cleanId(s.id, `${prefix}${si + 1}`), seen);
    const cols = Array.isArray(s.columns) ? s.columns.filter(isObj) : [];
    const section: Section = {
      ...(s as unknown as Section),
      id: sid,
      columns: (cols.length ? cols : [{ id: `${sid}-c1`, widgets: [] }]).map((c, ci) => ({
        ...(c as unknown as Column),
        id: uniqueId(cleanId((c as Record<string, unknown>).id, `${sid}-c${ci + 1}`), seen),
        widgets: (Array.isArray((c as Record<string, unknown>).widgets) ? ((c as Record<string, unknown>).widgets as unknown[]) : [])
          .map((w, wi) => normalizeWidget(w, `${sid}-c${ci + 1}-w${wi + 1}`, seen))
          .filter((w): w is WidgetNode => !!w),
      })),
    };
    return section;
  });
}

/**
 * Read anything that claims to be a design document into a valid one.
 * Unknown widget types survive (the compiler draws a placeholder and the
 * builder lists them); ids are made unique and class-safe.
 */
export function normalizeDoc(raw: unknown): DesignDoc {
  const o = isObj(raw) ? raw : {};
  const seen = new Set<string>();
  const mode = MODE_IDS.includes(o.mode as ModeId)
    ? (o.mode as ModeId) : "website";
  const doc: DesignDoc = {
    schema: DESIGN_SCHEMA,
    version: DESIGN_SCHEMA_VERSION,
    mode,
    id: cleanId(o.id, "page"),
    title: typeof o.title === "string" ? o.title : "Untitled",
    theme: normalizeTheme(o.theme),
    sections: normalizeSections(o.sections, "s", seen),
  };
  if (isObj(o.meta)) doc.meta = o.meta as PageMeta;
  if (typeof o.contentWidth === "number") doc.contentWidth = o.contentWidth;
  if (typeof o.background === "string" && o.background) doc.background = o.background;
  if (isObj(o.print)) doc.print = o.print as DesignDoc["print"];
  if (isObj(o.size)) doc.size = o.size as unknown as PageSize;
  if (isObj(o.email)) doc.email = o.email as EmailMeta;
  if (isObj(o.parts)) {
    const pc: PartChoice = {};
    const pp = o.parts as Record<string, unknown>;
    if (typeof pp.header === "string" && pp.header) pc.header = pp.header;
    if (typeof pp.footer === "string" && pp.footer) pc.footer = pp.footer;
    if (pc.header || pc.footer) doc.parts = pc;
  }
  if (isObj(o.ext)) doc.ext = o.ext;
  return doc;
}

export function normalizeSite(raw: unknown): DesignSite {
  const o = isObj(raw) ? raw : {};
  const seen = new Set<string>();
  return {
    schema: DESIGN_SITE_SCHEMA,
    version: DESIGN_SCHEMA_VERSION,
    id: cleanId(o.id, "site"),
    name: typeof o.name === "string" ? o.name : "Website",
    lang: typeof o.lang === "string" ? o.lang : "en",
    origin: typeof o.origin === "string" ? o.origin : undefined,
    theme: normalizeTheme(o.theme),
    header: normalizeSections(o.header, "hd", seen),
    footer: normalizeSections(o.footer, "ft", seen),
    pages: (Array.isArray(o.pages) ? o.pages : []).map((p) => normalizeDoc(p)),
    formAction: typeof o.formAction === "string" ? o.formAction : undefined,
    ...(isObj(o.settings) ? { settings: o.settings as DesignSite["settings"] } : {}),
    // Each header and footer keeps its own ids (like a page): a working copy of one never renames the other.
    ...(Array.isArray(o.parts) ? { parts: normalizeParts(o.parts) } : {}),
  };
}

/** The headers and footers, read into valid ones (a part with no kind or id is dropped). */
export function normalizeParts(list: unknown[]): import("./siteParts").SitePart[] {
  const out: import("./siteParts").SitePart[] = [];
  const ids = new Set<string>();
  for (const raw of list) {
    if (!isObj(raw)) continue;
    const kind = raw.kind === "header" || raw.kind === "footer" ? raw.kind : null;
    if (!kind) continue;
    const id = cleanId(raw.id, "");
    if (!id || ids.has(id)) continue;
    ids.add(id);
    const rules = (Array.isArray(raw.rules) ? raw.rules : []).filter(isObj).map((r) => ({
      show: r.show !== false,
      place: (["site", "pages", "posts", "blog", "page", "post"].includes(String(r.place)) ? r.place : "site") as import("./siteParts").PartPlace,
      ...(Array.isArray(r.ids) ? { ids: (r.ids as unknown[]).map(String).filter(Boolean) } : {}),
    }));
    out.push({
      id, kind, name: typeof raw.name === "string" && raw.name.trim() ? raw.name : kind === "header" ? "Header" : "Footer",
      rules,
      sections: normalizeSections(raw.sections, `${id}-s`, new Set<string>()),
      ...(isObj(raw.settings) ? { settings: raw.settings as import("./siteParts").PartSettings } : {}),
      ...(typeof raw.updatedAt === "string" ? { updatedAt: raw.updatedAt } : {}),
    });
  }
  return out;
}

/* ── Validation (what the JSON schema says, as code) ─────────────────────── */

export interface SchemaProblem {
  path: string;
  message: string;
}

/**
 * Check a stored document against the schema without changing it. The
 * builder refuses to save a document with problems; `normalizeDoc` repairs.
 */
export function validateDoc(raw: unknown, knownTypes?: ReadonlySet<string>): SchemaProblem[] {
  const out: SchemaProblem[] = [];
  if (!isObj(raw)) return [{ path: "", message: "A design document is an object." }];
  if (raw.schema !== DESIGN_SCHEMA) out.push({ path: "schema", message: `schema must be "${DESIGN_SCHEMA}".` });
  if (typeof raw.version !== "number" || raw.version < 1 || raw.version > DESIGN_SCHEMA_VERSION) {
    out.push({ path: "version", message: `version must be 1..${DESIGN_SCHEMA_VERSION}.` });
  }
  if (!Array.isArray(raw.sections)) out.push({ path: "sections", message: "sections must be a list." });
  const ids = new Set<string>();
  (Array.isArray(raw.sections) ? raw.sections : []).forEach((s: unknown, si: number) => {
    const sp = `sections[${si}]`;
    if (!isObj(s)) { out.push({ path: sp, message: "a section is an object." }); return; }
    checkId(s.id, sp, ids, out);
    if (!Array.isArray(s.columns) || !s.columns.length) out.push({ path: `${sp}.columns`, message: "a section holds at least one column." });
    (Array.isArray(s.columns) ? s.columns : []).forEach((c: unknown, ci: number) => {
      const cp = `${sp}.columns[${ci}]`;
      if (!isObj(c)) { out.push({ path: cp, message: "a column is an object." }); return; }
      checkId(c.id, cp, ids, out);
      const checkWidget = (w: unknown, wp: string, depth: number) => {
        if (!isObj(w)) { out.push({ path: wp, message: "a widget is an object." }); return; }
        checkId(w.id, wp, ids, out);
        if (typeof w.type !== "string") out.push({ path: `${wp}.type`, message: "a widget has a type." });
        else if (knownTypes && !knownTypes.has(w.type)) out.push({ path: `${wp}.type`, message: `unknown widget type "${w.type}".` });
        if (!isObj(w.content)) out.push({ path: `${wp}.content`, message: "content is an object of named slots." });
        if (isObj(w.content)) {
          for (const k of Object.keys(w.content)) {
            if (k === "style" || k === "color" || k === "background") {
              out.push({ path: `${wp}.content.${k}`, message: "a look is not content: move it to style." });
            }
          }
        }
        if (w.children !== undefined) {
          // A Box holds widgets; a Tabs widget holds one Container per tab (G10).
          // The same for a Carousel whose slides hold widgets and for an Off-canvas's one panel (26 Nov 2026).
          const panelled = w.type === "tabs" || w.type === "carousel" || w.type === "off-canvas";
          if (w.type !== "group" && !panelled) out.push({ path: `${wp}.children`, message: "only a Box (or a Tabs widget's panels) holds widgets." });
          if (panelled && Array.isArray(w.children) && w.children.some((x: unknown) => !isObj(x) || x.type !== "group")) out.push({ path: `${wp}.children`, message: w.type === "tabs" ? "a Tabs widget's panels are Containers." : w.type === "carousel" ? "a Carousel's slides are Containers." : "an Off-canvas's panel is a Container." });
          if (w.type === "off-canvas" && Array.isArray(w.children) && w.children.length > 1) out.push({ path: `${wp}.children`, message: "an Off-canvas has one panel." });
          if (depth >= MAX_BOX_DEPTH) out.push({ path: `${wp}.children`, message: `boxes nest at most ${MAX_BOX_DEPTH} deep.` });
          (Array.isArray(w.children) ? w.children : []).forEach((x: unknown, i: number) => checkWidget(x, `${wp}.children[${i}]`, depth + 1));
        }
      };
      (Array.isArray(c.widgets) ? c.widgets : []).forEach((w: unknown, wi: number) => checkWidget(w, `${cp}.widgets[${wi}]`, 0));
    });
  });
  return out;
}

function checkId(id: unknown, p: string, ids: Set<string>, out: SchemaProblem[]) {
  if (typeof id !== "string" || !ID_OK.test(id)) { out.push({ path: `${p}.id`, message: "id must be letters, digits, dashes or underscores." }); return; }
  if (ids.has(id)) out.push({ path: `${p}.id`, message: `id "${id}" is used twice.` });
  ids.add(id);
}

/** Every widget in document order, with where it sits. */
export function eachWidget(sections: Section[], fn: (w: WidgetNode, s: Section, c: Column, si: number) => void) {
  const visit = (list: WidgetNode[], s: Section, c: Column, si: number) => list.forEach((w) => { fn(w, s, c, si); if (w.children) visit(w.children, s, c, si); });
  sections.forEach((s, si) => s.columns.forEach((c) => visit(c.widgets, s, c, si)));
}

/** The JSON Schema (draft 2020-12) for external tools and the server. */
export const DESIGN_JSON_SCHEMA = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "https://intelligentanalyticsdm.com/schemas/ia-design-1.json",
  title: "IA Design Builder document",
  type: "object",
  required: ["schema", "version", "mode", "id", "title", "theme", "sections"],
  properties: {
    schema: { const: DESIGN_SCHEMA },
    version: { type: "integer", minimum: 1, maximum: DESIGN_SCHEMA_VERSION },
    mode: { enum: [...MODE_IDS] },
    id: { type: "string", pattern: ID_OK.source },
    title: { type: "string" },
    theme: {
      type: "object", required: ["skin", "scheme", "preset"],
      properties: { skin: { type: "string" }, scheme: { enum: ["light", "dark"] }, preset: { enum: ["simple", "classic", "bold"] }, useBrandColors: { type: "boolean" } },
    },
    sections: {
      type: "array",
      items: {
        type: "object", required: ["id", "columns"],
        properties: {
          id: { type: "string", pattern: ID_OK.source },
          columns: {
            type: "array", minItems: 1,
            items: {
              type: "object", required: ["id", "widgets"],
              properties: {
                id: { type: "string", pattern: ID_OK.source },
                widgets: {
                  type: "array",
                  items: {
                    type: "object", required: ["id", "type", "content"],
                    properties: {
                      id: { type: "string", pattern: ID_OK.source },
                      type: { type: "string" },
                      content: { type: "object", not: { anyOf: [{ required: ["style"] }, { required: ["color"] }, { required: ["background"] }] } },
                      options: { type: "object" },
                      style: { type: "object" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
} as const;
