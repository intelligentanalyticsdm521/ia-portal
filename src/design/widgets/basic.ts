/**
 * design/widgets/basic.ts — the words-and-pictures widgets every mode uses:
 * Heading, Text, Button, Image, Raw HTML, Spacer, Divider, Icon, Menu anchor,
 * Video and Map. Elementor equivalents named on each.
 */
import { attrs, esc, safeHref, sanitizeRich } from "../html";
import { asImage, pictureHtml } from "../images";
import { svgIcon, ICON_NAMES } from "../icons";
import type { LinkValue } from "../schema";
import { opt, slot, str, type WidgetDef } from "./types";

const ALL_PAGES: WidgetDef["modes"] = ["website", "document", "designhub", "social", "email"];

export function linkOf(v: unknown): LinkValue | null {
  if (typeof v === "string" && v) return { href: v };
  if (v && typeof v === "object" && typeof (v as LinkValue).href === "string" && (v as LinkValue).href) return v as LinkValue;
  return null;
}

export function linkAttrs(l: LinkValue): string {
  return attrs([["href", safeHref(l.href)], ["target", l.newTab ? "_blank" : undefined], ["rel", l.newTab ? "noopener" : undefined]]);
}

const ICON_CHOICES = ICON_NAMES.map((n) => ({ value: n, label: n.replace(/-/g, " ") }));

export const HEADING: WidgetDef = {
  type: "heading", label: "Heading", group: "Basic", modes: [...ALL_PAGES, "logo"], elementor: ["heading", "theme-page-title", "theme-post-title", "theme-archive-title", "animated-headline"],
  slots: { text: { type: "text", label: "Words", default: "Your heading" }, link: { type: "link", label: "Link" } },
  options: {
    level: { label: "Level", type: "select", default: "h2", choices: ["h1", "h2", "h3", "h4", "h5", "h6", "p"].map((v) => ({ value: v, label: v.toUpperCase() })) },
    size: { label: "Size", type: "select", default: "auto", choices: [{ value: "auto", label: "Automatic" }, { value: "xl", label: "Extra large" }, { value: "l", label: "Large" }, { value: "m", label: "Medium" }, { value: "s", label: "Small" }] },
  },
  // Level and Size weigh what one class weighs (:where), so the widget's own Style rule (.d-ID) always wins
  // (parity spec item 7). Sizes come after levels: a Small H1 is small.
  css: ".ds-h{font-family:var(--ds-font-heading);font-weight:var(--ds-heading-weight);line-height:1.15;margin:0 0 .5em;text-wrap:balance}"
    + ".ds-h:where(h1){font-size:clamp(2.1rem,4.5vw,3.4rem)}.ds-h:where(h2){font-size:clamp(1.7rem,3vw,2.4rem)}.ds-h:where(h3){font-size:1.4rem}.ds-h:where(h4,h5,h6){font-size:1.1rem}"
    + ".ds-h:where(.ds-xl){font-size:clamp(2.1rem,4.5vw,3.4rem)}.ds-h:where(.ds-l){font-size:clamp(1.7rem,3vw,2.4rem)}.ds-h:where(.ds-m){font-size:1.4rem}.ds-h:where(.ds-s){font-size:1.1rem}"
    + ".ds-h a{color:inherit;text-decoration:none}",
  render(w, ctx) {
    const level = String(opt(w, HEADING, "level"));
    const tag = /^(h[1-6]|p)$/.test(level) ? level : "h2";
    const size = String(opt(w, HEADING, "size"));
    const text = esc(str(slot(w, HEADING, "text")));
    const link = linkOf(w.content.link);
    const inner = link ? `<a${linkAttrs(link)}>${text}</a>` : text;
    return `<${tag}${ctx.root(`ds-h${size !== "auto" ? ` ds-${size}` : ""}`)}>${inner}</${tag}>`;
  },
};

export const TEXT: WidgetDef = {
  type: "text", label: "Text", group: "Basic", modes: ALL_PAGES, elementor: ["text-editor", "theme-post-content", "theme-post-excerpt", "post-excerpt"],
  slots: { body: { type: "richtext", label: "Text", default: "<p>Write something your customers want to read.</p>", multiline: true } },
  css: ".ds-t{line-height:1.65}.ds-t>:first-child{margin-top:0}.ds-t>:last-child{margin-bottom:0}.ds-t a{color:var(--ds-action)}",
  render(w, ctx) {
    return `<div${ctx.root("ds-t")}>${sanitizeRich(str(slot(w, TEXT, "body")))}</div>`;
  },
};

export const BUTTON: WidgetDef = {
  type: "button", label: "Button", group: "Basic", modes: ["website", "document", "designhub", "social", "email"], elementor: ["button", "read-more"],
  slots: { label: { type: "text", label: "Words", default: "Get started" }, link: { type: "link", label: "Link", default: { href: "#" } }, icon: { type: "icon", label: "Icon" } },
  options: {
    variant: { label: "Look", type: "select", default: "primary", choices: [{ value: "primary", label: "Filled" }, { value: "outline", label: "Outline" }, { value: "ghost", label: "Text only" }] },
    size: { label: "Size", type: "select", default: "m", choices: [{ value: "s", label: "Small" }, { value: "m", label: "Medium" }, { value: "l", label: "Large" }] },
  },
  css: ".ds-btn{display:inline-flex;align-items:center;gap:.5em;padding:.8em 1.4em;border-radius:var(--ds-radius);background:var(--ds-action);color:var(--ds-on-action);font-weight:600;text-decoration:none;text-transform:var(--ds-button-case);letter-spacing:var(--ds-button-spacing);border:2px solid var(--ds-action);line-height:1.2;transition:filter .15s}"
    + ".ds-btn:hover{filter:brightness(1.08)}.ds-btn:focus-visible{outline:3px solid var(--ds-accent);outline-offset:2px}"
    // Look and Size weigh one class (:where), so the Style tab's color, background, padding and size always win (item 7).
    + ".ds-btn:where(.ds-outline){background:transparent;color:var(--ds-action)}.ds-btn:where(.ds-ghost){background:transparent;border-color:transparent;color:var(--ds-action);padding-left:0;padding-right:0}"
    + ".ds-btn:where(.ds-s){font-size:.875rem;padding:.55em 1em}.ds-btn:where(.ds-l){font-size:1.125rem;padding:1em 1.8em}"
    // A button in a column or a Container is as wide as its words (item 5, the full-width button); Width > Full width stretches it.
    + ":where(.ds-col,.ds-box)>.ds-btn{width:fit-content;max-width:100%}",
  render(w, ctx) {
    const variant = String(opt(w, BUTTON, "variant"));
    const size = String(opt(w, BUTTON, "size"));
    const link = linkOf(slot(w, BUTTON, "link")) ?? { href: "#" };
    const icon = str(w.content.icon);
    const cls = `ds-btn${variant !== "primary" ? ` ds-${variant}` : ""}${size !== "m" ? ` ds-${size}` : ""}`;
    return `<a${ctx.root(cls)}${linkAttrs(link)}>${esc(str(slot(w, BUTTON, "label")))}${icon ? svgIcon(icon, 18) : ""}</a>`;
  },
};

export const BUTTONS: WidgetDef = {
  type: "buttons", label: "Button group", group: "Basic", modes: ["website", "document", "designhub", "social", "email"], elementor: [],
  hint: "Two or more buttons side by side.",
  slots: {
    items: {
      type: "list", label: "Buttons",
      item: { label: { type: "text", label: "Words" }, link: { type: "link", label: "Link" }, variant: { type: "text", label: "Look (primary, outline, ghost)" } },
      default: [{ label: "Get started", link: { href: "#" }, variant: "primary" }, { label: "Learn more", link: { href: "#" }, variant: "outline" }],
    },
  },
  options: { size: BUTTON.options!.size },
  css: ".ds-btns{display:flex;flex-wrap:wrap;gap:.75em;align-items:center}",
  render(w, ctx) {
    const size = String(opt(w, BUTTONS, "size"));
    const items = (Array.isArray(slot(w, BUTTONS, "items")) ? slot(w, BUTTONS, "items") as Record<string, unknown>[] : []).map((r) => {
      const v = ["outline", "ghost"].includes(str(r.variant)) ? ` ds-${str(r.variant)}` : "";
      const link = linkOf(r.link) ?? { href: "#" };
      return `<a class="ds-btn${v}${size !== "m" ? ` ds-${size}` : ""}"${linkAttrs(link)}>${esc(str(r.label))}</a>`;
    }).join("");
    return `<div${ctx.root("ds-btns")}>${items}</div>`;
  },
};

export const IMAGE: WidgetDef = {
  type: "image", label: "Image", group: "Basic", modes: [...ALL_PAGES, "logo"], elementor: ["image", "theme-post-featured-image", "theme-site-logo"],
  slots: { image: { type: "image", label: "Picture" }, caption: { type: "text", label: "Caption" }, link: { type: "link", label: "Link" } },
  options: { fit: { label: "Fit", type: "select", default: "natural", choices: [{ value: "natural", label: "As it is" }, { value: "cover", label: "Fill the box" }] } },
  css: ".ds-img{margin:0}.ds-img img{display:block;max-width:100%;height:auto;border-radius:var(--ds-radius)}.ds-img.ds-cover img{width:100%;aspect-ratio:16/10;object-fit:cover}.ds-img figcaption{font-size:.875rem;color:var(--ds-muted);margin-top:.5em}",
  render(w, ctx) {
    const img = asImage(w.content.image);
    if (!img) return `<div${ctx.root("ds-img ds-empty")}></div>`;
    const pic = pictureHtml(img, ctx);
    const link = linkOf(w.content.link);
    const inner = link ? `<a${linkAttrs(link)}>${pic}</a>` : pic;
    const cap = str(w.content.caption);
    const fit = String(opt(w, IMAGE, "fit"));
    return `<figure${ctx.root(`ds-img${fit === "cover" ? " ds-cover" : ""}`)}>${inner}${cap ? `<figcaption>${esc(cap)}</figcaption>` : ""}</figure>`;
  },
};

export const HTML: WidgetDef = {
  type: "html", label: "Raw HTML", group: "Basic", modes: ["website"], elementor: ["html", "shortcode"],
  hint: "Your own code, published as written. Its weight is not checked.",
  slots: { code: { type: "html", label: "HTML", default: "<!-- your code -->", multiline: true } },
  css: "",
  render(w, ctx) {
    const code = str(slot(w, HTML, "code"));
    ctx.note("raw-html", `${w.id}: ${code.length} characters`);
    if (/\[[a-z_][\w-]*[^\]]*\]/i.test(code) && !/<\w/.test(code)) ctx.note("shortcode", `${w.id}: a WordPress shortcode does nothing on a static site`);
    return `<div${ctx.root("ds-raw")}>${code}</div>`;
  },
};

export const SPACER: WidgetDef = {
  type: "spacer", label: "Spacer", group: "Basic", modes: ALL_PAGES, elementor: ["spacer"],
  slots: {},
  options: { height: { label: "Height (px)", type: "number", default: 40, min: 0, max: 400 } },
  css: ".ds-sp{display:block}",
  render(w, ctx) {
    const h = Math.max(0, Math.min(400, Number(opt(w, SPACER, "height")) || 0));
    ctx.rule(`height:${h}px`);
    return `<div${ctx.root("ds-sp")} aria-hidden="true"></div>`;
  },
};

export const DIVIDER: WidgetDef = {
  type: "divider", label: "Divider", group: "Basic", modes: ALL_PAGES, elementor: ["divider"],
  slots: {},
  options: { weight: { label: "Thickness", type: "number", default: 1, min: 1, max: 12 } },
  css: ".ds-hr{border:0;border-top:1px solid var(--ds-border);margin:1.5em 0}",
  render(w, ctx) {
    const t = Math.max(1, Math.min(12, Number(opt(w, DIVIDER, "weight")) || 1));
    if (t !== 1) ctx.rule(`border-top-width:${t}px`);
    return `<hr${ctx.root("ds-hr")}>`;
  },
};

export const ICON: WidgetDef = {
  type: "icon", label: "Icon", group: "Basic", modes: [...ALL_PAGES, "logo"], elementor: ["icon"],
  slots: { icon: { type: "icon", label: "Icon", default: "star" }, label: { type: "text", label: "What it means (for screen readers)" }, link: { type: "link", label: "Link" } },
  options: { size: { label: "Size (px)", type: "number", default: 40, min: 12, max: 200 }, framed: { label: "In a circle", type: "bool", default: false } },
  css: ".ds-icon{display:inline-flex;color:var(--ds-action)}.ds-icon:where(.ds-framed){padding:.5em;border-radius:50%;background:var(--ds-action);color:var(--ds-on-action)}:where(.ds-col,.ds-box)>.ds-icon{width:fit-content}",
  render(w, ctx) {
    const size = Math.max(12, Math.min(200, Number(opt(w, ICON, "size")) || 40));
    const svg = svgIcon(slot(w, ICON, "icon"), size, str(w.content.label));
    const link = linkOf(w.content.link);
    const framed = opt(w, ICON, "framed") === true;
    const body = link ? `<a${linkAttrs(link)} style="color:inherit">${svg}</a>` : svg;
    return `<span${ctx.root(`ds-icon${framed ? " ds-framed" : ""}`)}>${body}</span>`;
  },
};
export const ICON_OPTIONS = ICON_CHOICES;

export const ANCHOR: WidgetDef = {
  type: "anchor", label: "Menu anchor", group: "Basic", modes: ["website"], elementor: ["menu-anchor"],
  hint: "A place on the page a menu link can jump to (#name).",
  slots: { name: { type: "text", label: "Anchor name", default: "section" } },
  css: "",
  render(w) {
    const name = String(str(w.content.name) || "section").toLowerCase().replace(/[^a-z0-9-]+/g, "-");
    return `<span id="${esc(name)}"></span>`;
  },
};

/**
 * Video as a FACADE: a picture and a play link, loaded as an iframe only
 * when it reaches the screen (loading=lazy + srcdoc). No player script on the
 * page until somebody presses play.
 */
export function youTubeId(url: string): string {
  const m = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,15})/.exec(url);
  return m ? m[1] : "";
}

export const VIDEO: WidgetDef = {
  type: "video", label: "Video", group: "Media", modes: ["website", "email"], elementor: ["video", "video-playlist"],
  slots: { url: { type: "text", label: "YouTube or Vimeo address", default: "" }, title: { type: "text", label: "Title (for screen readers)", default: "Video" } },
  css: ".ds-video{position:relative;aspect-ratio:16/9;border-radius:var(--ds-radius);overflow:hidden;background:#000}.ds-video iframe{position:absolute;inset:0;width:100%;height:100%;border:0}",
  render(w, ctx) {
    const url = str(w.content.url);
    const title = str(slot(w, VIDEO, "title"));
    const yt = youTubeId(url);
    const vimeo = /vimeo\.com\/(\d+)/.exec(url)?.[1] ?? "";
    if (!yt && !vimeo) return `<div${ctx.root("ds-video ds-empty")}></div>`;
    const embed = yt ? `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1` : `https://player.vimeo.com/video/${vimeo}?autoplay=1`;
    const thumb = yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : "";
    const facade = `<style>*{margin:0}a{position:absolute;inset:0;display:grid;place-items:center;background:#000 center/cover no-repeat${thumb ? ` url(${thumb})` : ""}}span{width:68px;height:48px;border-radius:12px;background:rgba(0,0,0,.75);display:grid;place-items:center}span::after{content:'';border-left:18px solid #fff;border-top:11px solid transparent;border-bottom:11px solid transparent}</style><a href="${embed}" aria-label="Play ${esc(title)}"><span></span></a>`;
    ctx.note("embed", `${w.id}: video loads only when played`);
    return `<div${ctx.root("ds-video")}><iframe src="${esc(embed)}" srcdoc="${esc(facade)}" title="${esc(title)}" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`;
  },
};

export const MAP: WidgetDef = {
  type: "map", label: "Map", group: "Media", modes: ["website"], elementor: ["google_maps"],
  slots: { address: { type: "text", label: "Address", default: "" }, title: { type: "text", label: "Title", default: "Map" } },
  options: { height: { label: "Height (px)", type: "number", default: 320, min: 160, max: 800 } },
  css: ".ds-map{width:100%;border:0;border-radius:var(--ds-radius);display:block}",
  render(w, ctx) {
    const address = str(w.content.address);
    if (!address) return `<div${ctx.root("ds-map ds-empty")}></div>`;
    const h = Number(opt(w, MAP, "height")) || 320;
    ctx.note("embed", `${w.id}: map loads when it reaches the screen`);
    return `<iframe${ctx.root("ds-map")} src="https://maps.google.com/maps?q=${encodeURIComponent(address)}&amp;output=embed" title="${esc(str(slot(w, MAP, "title")))}" height="${h}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
  },
};

/**
 * BOX — a container that holds widgets and lays them out: under each other,
 * side by side, or in a grid. Elementor's Container; the proposal builder's
 * `container`. Boxes nest (MAX_BOX_DEPTH).
 */
export const GROUP: WidgetDef = {
  type: "group", label: "Container", group: "Layout", modes: ["website", "document", "designhub", "social", "logo", "email"], elementor: ["container", "section", "column", "inner-section", "container:grid"],
  hint: "A box that holds other widgets. Drop widgets inside it and set them side by side, stacked or in a grid.",
  slots: {},
  options: {
    direction: { label: "Lay out", type: "select", default: "column", choices: [{ value: "column", label: "Under each other" }, { value: "row", label: "Side by side" }, { value: "grid", label: "Grid" }] },
    columns: { label: "Grid columns", type: "number", default: 2, min: 1, max: 6 },
    gap: { label: "Space between (px)", type: "number", default: 16, min: 0, max: 120 },
    align: { label: "Line up", type: "select", default: "stretch", choices: [{ value: "stretch", label: "Fill" }, { value: "start", label: "Start" }, { value: "center", label: "Center" }, { value: "end", label: "End" }] },
    justify: { label: "Spread", type: "select", default: "start", choices: [{ value: "start", label: "Start" }, { value: "center", label: "Center" }, { value: "end", label: "End" }, { value: "between", label: "Space between" }, { value: "around", label: "Space around" }, { value: "evenly", label: "Space evenly" }] },
    reverse: { label: "Reverse the order (right to left, bottom to top)", type: "bool", default: false },
    wrap: { label: "Wrap onto the next line when full", type: "bool", default: true },
  },
  css: ".ds-box{display:flex;flex-direction:column;gap:var(--ds-box-gap,16px);min-width:0}.ds-box.ds-row{flex-direction:row;flex-wrap:wrap}.ds-box.ds-row>*{flex:1 1 0;min-width:min(100%,12rem)}.ds-box.ds-row>.ds-empty{flex:0 1 0;min-width:0}.ds-box.ds-grid{display:grid;grid-template-columns:repeat(var(--ds-box-cols,2),minmax(0,1fr))}@media (max-width:767px){.ds-box.ds-grid{grid-template-columns:1fr}}.ds-note{flex-basis:100%;grid-column:1/-1;margin:0;font-size:.8rem;color:var(--ds-muted)}",
  render(w, ctx) {
    const dir = String(opt(w, GROUP, "direction"));
    const cols = Math.max(1, Math.min(6, Number(opt(w, GROUP, "columns")) || 2));
    const gap = Math.max(0, Math.min(120, Number(opt(w, GROUP, "gap"))));
    const align = String(opt(w, GROUP, "align"));
    const justify = String(opt(w, GROUP, "justify"));
    const rules: string[] = [];
    if (gap !== 16 && Number.isFinite(gap)) rules.push(`--ds-box-gap:${gap}px`);
    if (dir === "grid" && cols !== 2) rules.push(`--ds-box-cols:${cols}`);
    const flexAlign: Record<string, string> = { start: "flex-start", center: "center", end: "flex-end" };
    if (align !== "stretch" && flexAlign[align]) rules.push(`align-items:${flexAlign[align]}`);
    if (justify !== "start") rules.push(`justify-content:${justify === "between" ? "space-between" : justify === "around" ? "space-around" : justify === "evenly" ? "space-evenly" : flexAlign[justify] ?? "flex-start"}`);
    // Elementor's direction arrows: reversed rows and columns; and "no wrap" for a row that must stay on one line.
    if (opt(w, GROUP, "reverse") === true && dir !== "grid") rules.push(`flex-direction:${dir === "row" ? "row" : "column"}-reverse`);
    if (opt(w, GROUP, "wrap") === false && dir === "row") rules.push("flex-wrap:nowrap");
    if (rules.length) ctx.rule(rules.join(";"));
    const share = dir === "row" ? 1 / Math.max(1, (w.children ?? []).length) : dir === "grid" ? 1 / cols : 1;
    const cls = `ds-box${dir === "row" ? " ds-row" : dir === "grid" ? " ds-grid" : ""}`;
    const root = ctx.root(cls);
    // The money rule, said on the page (builder/totals.ts rule 1): a set of
    // options in a document is a choice, never a sum.
    const offers = (w.children ?? []).filter((c) => c.type === "price-table" || (c.type === "proposal-block" && ["card", "catalog_card"].includes(String(c.content.kind)))).length;
    const note = ctx.mode === "document" && offers >= 2 ? `<p class="ds-note">Comparison only — the plan you choose becomes the priced line. These figures are not added to any total.</p>` : "";
    return `<div${root}>${ctx.renderChildren(w.children, share)}${note}</div>`;
  },
};

/** Elementor Pro's Code Highlight: code shown as written (no highlighting script). */
export const CODE: WidgetDef = {
  type: "code", label: "Code", group: "Basic", modes: ["website", "document"], elementor: ["code-highlight"],
  hint: "Code shown as written, in a monospace box. Nothing runs.",
  slots: { code: { type: "text", label: "Code", default: "npm install", multiline: true }, language: { type: "text", label: "Language (for screen readers)", default: "" } },
  parts: { box: { label: "Box", selector: "pre", kind: "box" } },
  css: ".ds-code{margin:0}.ds-code pre{margin:0;padding:1em 1.2em;overflow-x:auto;background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:var(--ds-radius);font:0.9rem/1.5 ui-monospace,Consolas,monospace;white-space:pre}",
  render(w, ctx) {
    const lang = str(w.content.language);
    return `<figure${ctx.root("ds-code")}${lang ? ` aria-label="${esc(lang)} code"` : ""}><pre><code>${esc(str(slot(w, CODE, "code")))}</code></pre></figure>`;
  },
};

/** Elementor's SoundCloud (and an audio file): the player loads only when it reaches the screen. */
export const AUDIO: WidgetDef = {
  type: "audio", label: "Audio", group: "Media", modes: ["website"], elementor: ["audio", "soundcloud"],
  slots: { url: { type: "text", label: "SoundCloud address or an .mp3 file", default: "" }, title: { type: "text", label: "Title (for screen readers)", default: "Audio" } },
  css: ".ds-audio{width:100%;border:0;display:block}audio.ds-audio{height:54px}",
  render(w, ctx) {
    const url = str(w.content.url).trim();
    const title = str(slot(w, AUDIO, "title"));
    if (!url) return `<div${ctx.root("ds-audio ds-empty")}></div>`;
    if (/soundcloud\.com\//i.test(url)) {
      ctx.note("embed", `${w.id}: SoundCloud player loads when it reaches the screen`);
      return `<iframe${ctx.root("ds-audio")} height="166" title="${esc(title)}" loading="lazy" allow="autoplay" src="https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&amp;visual=false"></iframe>`;
    }
    return `<audio${ctx.root("ds-audio")} controls preload="none" src="${esc(safeHref(url))}" aria-label="${esc(title)}"></audio>`;
  },
};

export const BASIC_WIDGETS: WidgetDef[] = [GROUP, HEADING, TEXT, BUTTON, BUTTONS, IMAGE, HTML, SPACER, DIVIDER, ICON, ANCHOR, VIDEO, MAP, CODE, AUDIO];
