/**
 * design/widgets/types.ts — what a widget IS to the engine.
 *
 * A widget definition names its CONTENT SLOTS (what the author types or
 * picks), its OPTIONS (structure), the CSS its type needs ONCE per page (all
 * colors as theme/brand variables, so a theme restyles it), an optional tiny
 * script (only interactive widgets) and a render function that returns clean
 * semantic HTML with the root attributes the compiler hands it.
 */
import type { BrandKit } from "../../lib/brandKit";
import type { DesignDoc, DesignSite, ImageValue, LinkValue, ModeId, SlotValue, WidgetNode } from "../schema";

export type SlotType = "text" | "richtext" | "image" | "link" | "list" | "html" | "number" | "icon" | "bool" | "color" | "data" | "choice" | "datetime" | "network";

export interface SlotSpec {
  type: SlotType;
  label: string;
  default?: SlotValue;
  /** A list's item slots. */
  item?: Record<string, SlotSpec>;
  placeholder?: string;
  /** Long text gets a text area. */
  multiline?: boolean;
  /**
   * "choice": the values a person picks from (never typed). `help` is the line
   * under a choice drawn as a card; `chip` is the short name a list row's
   * header shows while that choice is picked ("two panels").
   */
  choices?: { value: string; label: string; help?: string; chip?: string }[];
  /** "choice": "cards" draws each choice as a card with its line under it (the Menu's Opens). */
  look?: "cards";
  /**
   * The field shows only while another field beside it has one of these values (its default when unset):
   * a list item's field reads the same item; a widget's own field reads the widget's content (slotShown).
   */
  when?: { key: string; is: string[] };
  /** A list's add button words ("+ Add a group"); "+ Add" when absent. */
  addLabel?: string;
  /** A small heading drawn above the field ("Both kinds"). */
  heading?: string;
  /** One line under the field. */
  help?: string;
}

export interface OptionSpec {
  label: string;
  type: "select" | "number" | "bool" | "text" | "color";
  /** A choice with a `tool` is listed only in a studio where that tool is on (Media Studio's clean-shape text effects, 16 Nov 2026). */
  choices?: { value: string; label: string; tool?: string }[];
  /**
   * The right-panel tab it shows in: the Content tab when absent; "style" or
   * "advanced" where the approved mockup puts it there (Media Studio: the
   * Icon's Look and the Text mark's Tagline are under Style, 16 Nov 2026;
   * Canvas parity: a Line's Color and Thickness, a Table's Cells, 16 Nov 2026).
   */
  tab?: "style" | "advanced";
  default: string | number | boolean;
  min?: number;
  max?: number;
  /** The panel group it shows in ("Icon", "Layout"...); the widget's own name when absent. */
  section?: string;
  /** Tablet and phone may each have their own value, stored as `<key>@tablet` and `<key>@phone` (item 13). */
  responsive?: boolean;
  /** Only these modes' compilers honor it, so only their panels show it (a control must work where it is shown). */
  modes?: ModeId[];
  /**
   * What a NEW widget starts with when it differs from `default` (the value an
   * older design without the option is read as, so its bytes stay): a new
   * Accordion opens one at a time; an older one keeps opening independently.
   */
  initial?: string | number | boolean;
  /**
   * The studio tool this control belongs to (design/tools.ts): the right panel
   * shows it only in a studio where that tool is on (11 Nov 2026 port).
   */
  tool?: string;
  /** Shown only while another option of the same widget has (or has not) one of these values. */
  when?: { key: string; is?: (string | number | boolean)[]; not?: (string | number | boolean)[] };
  /**
   * Shown only while this holds for the widget's other values (the plugin's
   * own "condition": Excerpt length only while Excerpt is on). `get` reads an
   * option's value as the panel shows it (its own, or its default).
   */
  showIf?: (get: (key: string) => string | number | boolean) => boolean;
  /** A small heading drawn above this field (the plugin's "Stat 1" heading over the first stat's fields). */
  heading?: string;
  /** One line under the field. */
  help?: string;
}

export interface ScriptPart {
  /** One copy per page however many widgets need it. */
  id: string;
  code: string;
}

export type WidgetGroup = "Layout" | "Basic" | "General" | "Site" | "Media" | "Forms" | "Posts" | "Document" | "Design" | "Logo" | "Social" | "Shop" | "Sections";

/**
 * What a website's header says about the business, read from its own widgets
 * (design/widgets/site.ts headerFactsOf): the first Phone / hours, the first
 * Button and the Site logo. A Menu in a header folds them into the phone menu
 * (approved mockup "Phone menu for AI-built websites", 6 Nov 2026).
 */
export interface HeaderFacts {
  phone: string;
  hours: string;
  /** The header's first Button; its id, Look, Size and "hidden on a phone" let the phone row draw it in its own look. */
  cta: { label: string; link: LinkValue; id?: string; variant?: string; size?: string; phoneHidden?: boolean } | null;
  /** The header's Site logo picture when it has its own; else the Brand kit logo is used. */
  logo: ImageValue | null;
  /** Where the logo goes (the Site logo's link, else "/"). */
  home: LinkValue;
  /** The header Site logo's id (absent when it is hidden on a phone): the phone row with the header's button lends its class to the row's logo. */
  logoId?: string;
  /** The header's Buttons with "Also show it in the phone menu" on (G15): rows in the folded menu. Absent when none. */
  menuLinks?: { label: string; link: LinkValue }[];
}

export interface RenderCtx {
  doc: DesignDoc;
  site?: DesignSite;
  kit: BrandKit;
  mode: ModeId;
  /** The root attributes for this widget: class list, and data-ds-id in the preview. */
  root: (baseClass: string, extra?: string) => string;
  /** Declarations for THIS widget's own rule (.d-<id>). Call before root(). */
  rule: (declarations: string) => void;
  /** The same, for tablets (<= 1024px) or phones (<= 767px) only: a Content-tab option with its own value per device (item 13). */
  ruleAt?: (device: "tablet" | "phone", declarations: string) => void;
  /** Inside the first screen (header + first section): pictures load eagerly. */
  aboveFold: boolean;
  /** The first eager picture takes fetchpriority=high; later ones do not. */
  claimLcp: () => boolean;
  /** Share of the content width this widget's column has (0–1). */
  colShare: number;
  contentWidth: number;
  formAction: string;
  /** This page's path ("/", "/about/"), for menus to mark the current page. */
  pagePath: string;
  /** Data the Documents mode fills ({{client.name}} …). */
  data?: Record<string, unknown>;
  /** What a mode's caller hands its own widgets (the proposal's render context, the currency, the money projection). */
  extras?: Record<string, unknown>;
  /** A Box draws its children through the compiler (same rules, one level down). */
  renderChildren: (children: WidgetNode[] | undefined, share?: number) => string;
  /** Record a fact the weight/brand readouts show. */
  note: (kind: string, detail: string) => void;
  /**
   * Turn on one of the widget's `extraCss` / `extraJs` pieces (parity spec
   * item 20): written once per page, and only on a page where a widget uses
   * that option, so older designs keep their bytes and pages stay light.
   */
  use?: (key: string) => void;
  /** Set only while drawing a website's header (or a header in Website Studio): what that header says. */
  header?: HeaderFacts;
  /**
   * True only in the Studio's preview (the compile's `annotate`): a widget may
   * draw a stand-in there (the Posts widget's Sample cards) that a published
   * page never carries.
   */
  preview?: boolean;
}

/**
 * What the Style tab offers for a part (parity spec item 20): words (color,
 * typography, alignment), a picture (size, border, corners, opacity, filters),
 * an icon (color, size, turn) or a box (colors, typography, padding, border,
 * corners, shadow).
 */
export type PartKind = "text" | "picture" | "icon" | "box";

export interface WidgetDef {
  type: string;
  label: string;
  group: WidgetGroup;
  /** The modes whose panel offers it. */
  modes: ModeId[];
  /** Elementor (and Elementor Pro) widget slugs this one covers on migration. */
  elementor: string[];
  slots: Record<string, SlotSpec>;
  options?: Record<string, OptionSpec>;
  /** CSS emitted once per page when the type is used. Variables only, no brand literals. */
  css: string;
  /**
   * Other types whose CSS this one's markup relies on, written with it (a Button group draws
   * `.ds-btn` buttons, whose look is the Button's CSS). Without it a page with a Button group and
   * no Button showed plain underlined links (DEFECT 11 Nov 2026).
   */
  cssNeeds?: string[];
  /** Only interactive widgets ship one. */
  js?: ScriptPart;
  /** CSS for one option's look, written once per page only when `ctx.use(key)` asked for it (after every type's CSS). */
  extraCss?: Record<string, string>;
  /** A script for one option (Carousel arrows), shipped only when `ctx.use(key)` asked for it. */
  extraJs?: Record<string, ScriptPart>;
  render: (w: WidgetNode, ctx: RenderCtx) => string;
  /** Short help shown under the panel tile. */
  hint?: string;
  /**
   * A compound widget's parts, each styled on its own under the Style tab
   * (Image box: picture, title, text, link). `selector` is CSS under the
   * widget's root; the email compiler reads the same keys.
   */
  parts?: Record<string, { label: string; selector: string; kind?: PartKind; modes?: ModeId[] }>;
  /**
   * What adding this widget puts on the page, when it is not a blank widget
   * of its own type (Document Studio's proposal parts: a proposal widget kept
   * whole, drawn by the proposal renderer). Absent = blankWidget.
   */
  make?: (id: string) => WidgetNode;
  /** The name on the settings panel for one placed widget (a proposal part says which part). */
  titleOf?: (w: WidgetNode) => string;
  /** The studio tool that offers this widget (design/tools.ts): a studio lists it only where the tool is on. */
  tool?: string;
}

/* ── Slot readers: tolerant, so a half-filled widget still draws ─────────── */

export const str = (v: unknown): string => (v === null || v === undefined ? "" : typeof v === "object" ? "" : String(v));

export function slot(w: WidgetNode, def: WidgetDef, key: string): SlotValue {
  const v = w.content?.[key];
  if (v !== undefined && v !== null && v !== "") return v;
  return def.slots[key]?.default ?? null;
}

/** A responsive option's own value on a tablet or a phone, or undefined (it follows the larger screen). */
export function optAt(w: WidgetNode, key: string, device: "tablet" | "phone"): string | number | boolean | undefined {
  const v = w.options?.[`${key}@${device}`];
  return v === "" ? undefined : v;
}

/** Should the panel show this option now (its `when`, read against the widget's own values)? */
export function optionShown(w: WidgetNode, def: WidgetDef, spec: OptionSpec): boolean {
  if (!spec.when) return true;
  const v = opt(w, def, spec.when.key);
  if (spec.when.is && !spec.when.is.includes(v)) return false;
  if (spec.when.not && spec.when.not.includes(v)) return false;
  return true;
}

/** Should the panel show this content field now (its `when`, read against the widget's own content)? The Video's Source. */
export function slotShown(w: WidgetNode, def: WidgetDef, spec: SlotSpec): boolean {
  if (!spec.when) return true;
  const other = def.slots[spec.when.key];
  const v = w.content?.[spec.when.key];
  const cur = v === undefined || v === null || v === "" ? String(other?.default ?? other?.choices?.[0]?.value ?? "") : String(v);
  return spec.when.is.includes(cur);
}

export function opt(w: WidgetNode, def: WidgetDef, key: string): string | number | boolean {
  const v = w.options?.[key];
  if (v !== undefined) return v;
  return def.options?.[key]?.default ?? "";
}

export function list(v: SlotValue): Record<string, SlotValue | undefined>[] {
  return Array.isArray(v) ? (v as Record<string, SlotValue | undefined>[]) : [];
}

/** A fresh widget of a type with its slot defaults filled. */
export function blankWidget(def: WidgetDef, id: string): WidgetNode {
  if (def.make) return def.make(id);
  const content: Record<string, SlotValue> = {};
  for (const [k, s] of Object.entries(def.slots)) if (s.default !== undefined) content[k] = s.default;
  const options: Record<string, string | number | boolean> = {};
  // A tool's controls (design/tools.ts) stay absent until set: they read their default, and a new widget's bytes stay as they were.
  for (const [k, o] of Object.entries(def.options ?? {})) if (!o.tool) options[k] = o.initial ?? o.default;
  const w: WidgetNode = { id, type: def.type, content };
  if (Object.keys(options).length) w.options = options;
  return w;
}
