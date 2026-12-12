/**
 * design/widgets/basic.ts — the words-and-pictures widgets every mode uses:
 * Heading, Text, Button, Image, Raw HTML, Spacer, Divider, Icon, Menu anchor,
 * Video and Map. Elementor equivalents named on each.
 */
import { attrs, esc, safeHref, sanitizeRich, textOf } from "../html";
import { cssColor, wordsTiming } from "../tokens";
import { asImage, pictureHtml } from "../images";
import { svgIcon, hasIcon, ICON_NAMES } from "../icons";
import type { LinkValue } from "../schema";
import { opt, optAt, slot, str, type WidgetDef, type RenderCtx } from "./types";
import type { WidgetNode } from "../schema";
import { asCurve, asEffect, curveSvgHtml, effectCss } from "../textEffects";
import { IMAGE_LOOK_CSS, imageLook, imageLookWeb } from "../imageTools";
import { IMAGE_TOOL_OPTIONS, TEXT_TOOL_OPTIONS } from "./toolOptions";

const ALL_PAGES: WidgetDef["modes"] = ["website", "document", "designhub", "social", "email"];
/** An inbox cannot paint words with a gradient: the Highlight look is not offered in Email Studio (its words take the first color). */
const NO_EMAIL: WidgetDef["modes"] = ["website", "document", "designhub", "social", "logo"];

export function linkOf(v: unknown): LinkValue | null {
  if (typeof v === "string" && v) return { href: v };
  if (v && typeof v === "object" && typeof (v as LinkValue).href === "string" && (v as LinkValue).href) return v as LinkValue;
  return null;
}

export function linkAttrs(l: LinkValue): string {
  const rel = [l.newTab ? "noopener" : "", l.nofollow ? "nofollow" : ""].filter(Boolean).join(" ");
  return attrs([["href", safeHref(l.href)], ["target", l.newTab ? "_blank" : undefined], ["rel", rel || undefined]]);
}

/** A number option inside a range, or the fallback. */
export function numOpt(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v);
  return v !== "" && v !== null && v !== undefined && Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

/**
 * Text effects and Curve on a web page (11 Nov 2026 port): the effect as CSS
 * on the widget's own rule, and, when curved, the words on an arc (inline
 * SVG) in place of the straight line. Absent options = nothing written.
 */
export function webTextTools(w: WidgetNode, ctx: RenderCtx, words: string): string | null {
  const effect = asEffect(w.options?.effect);
  if (effect !== "none") ctx.rule(effectCss(effect, cssColor(String(w.options?.effectColor ?? ""))).join(";"));
  const curve = asCurve(w.options?.curve);
  if (curve === "none" || !words.trim()) return null;
  const amount = Number(w.options?.curveAmount ?? 50);
  return curveSvgHtml(w.id, words, curve, Number.isFinite(amount) ? amount : 50, esc);
}

const ICON_CHOICES = ICON_NAMES.map((n) => ({ value: n, label: n.replace(/-/g, " ") }));

export const HEADING: WidgetDef = {
  type: "heading", label: "Heading", group: "Basic", modes: [...ALL_PAGES, "logo"], elementor: ["heading", "theme-page-title", "theme-post-title", "theme-archive-title", "animated-headline"],
  slots: {
    text: { type: "text", label: "Words", default: "Your heading" },
    link: { type: "link", label: "Link" },
    // G5 (12 Nov 2026): part of the words in a gradient or a color, as Elementor's Animated Headline's highlighted text.
    highlight: { type: "text", label: "Highlight these words (type them as they are in the heading)", placeholder: "run with AI." },
  },
  options: {
    level: { label: "Level", type: "select", default: "h2", choices: ["h1", "h2", "h3", "h4", "h5", "h6", "p"].map((v) => ({ value: v, label: v.toUpperCase() })) },
    size: { label: "Size", type: "select", default: "auto", choices: [{ value: "auto", label: "Automatic" }, { value: "xl", label: "Extra large" }, { value: "l", label: "Large" }, { value: "m", label: "Medium" }, { value: "s", label: "Small" }] },
    // Text effects and Curve (11 Nov 2026 port), shown where the tools are on.
    ...TEXT_TOOL_OPTIONS,
    hlLook: { label: "Highlight look", type: "select", default: "gradient", choices: [{ value: "gradient", label: "Gradient" }, { value: "color", label: "One color" }, { value: "split", label: "Two colors (the last word in the last color)" }], section: "Highlight", modes: NO_EMAIL },
    hlFrom: { label: "Highlight: first color (or the one color)", type: "color", default: "@action", section: "Highlight" },
    hlVia: { label: "Highlight: color between (optional)", type: "color", default: "", section: "Highlight", modes: NO_EMAIL },
    hlTo: { label: "Highlight: last color", type: "color", default: "@accent", section: "Highlight", modes: NO_EMAIL },
    hlAngle: { label: "Highlight: angle (degrees)", type: "number", default: 90, min: 0, max: 360, section: "Highlight", modes: NO_EMAIL },
    // Brandon 15 Nov 2026: the highlighted line ("The tools to grow it.", "Intelligent Analytics.") on a line of
    // its own that stays on one line on a computer: sleeker. Phones and tablets may still wrap it.
    hlLine: { label: "Highlight: line", type: "select", default: "inline", choices: [{ value: "inline", label: "In the sentence" }, { value: "own", label: "On its own line (one line on a computer)" }], section: "Highlight" },
    // Brandon 15 Nov 2026 (IA's "Analytics."): a 3 px line draws in under the last word once, when the page opens,
    // in the last color (Two colors) or the highlight's own color or gradient. Not for visitors who ask for less motion.
    hlDraw: { label: "Underline draws in (once, when the page opens)", type: "bool", default: false, section: "Highlight", modes: NO_EMAIL },
    // Brandon 15 Nov 2026 (getida.ai's "The tools to grow it.", approved): the highlighted words are drawn in from the
    // left by a bright edge of light in their first color, once, when the page opens (after the words when the heading
    // comes in Word by word). Same once-only rule and timing (1.1 s) as Underline draws in.
    hlWipe: { label: "Words draw in (once, when the page opens)", type: "bool", default: false, section: "Highlight", modes: NO_EMAIL },
  },
  // Style > Highlighted words: their own color, weight, italics (wins over the look above).
  parts: { highlight: { label: "Highlighted words", selector: ".ds-hl", kind: "text" } },
  // Level and Size weigh what one class weighs (:where), so the widget's own Style rule (.d-ID) always wins
  // (parity spec item 7). Sizes come after levels: a Small H1 is small.
  css: ".ds-h{font-family:var(--ds-font-heading);font-weight:var(--ds-heading-weight);line-height:1.15;margin:0 0 .5em;text-wrap:balance}"
    + ".ds-h:where(h1){font-size:clamp(2.1rem,4.5vw,3.4rem)}.ds-h:where(h2){font-size:clamp(1.7rem,3vw,2.4rem)}.ds-h:where(h3){font-size:1.4rem}.ds-h:where(h4,h5,h6){font-size:1.1rem}"
    + ".ds-h:where(.ds-xl){font-size:clamp(2.1rem,4.5vw,3.4rem)}.ds-h:where(.ds-l){font-size:clamp(1.7rem,3vw,2.4rem)}.ds-h:where(.ds-m){font-size:1.4rem}.ds-h:where(.ds-s){font-size:1.1rem}"
    + ".ds-h a{color:inherit;text-decoration:none}",
  extraCss: {
    curve: ".ds-curve{display:block;width:100%;height:auto;overflow:visible}",
    hlOwn: ".ds-h .ds-hl-own{display:block}@media (min-width:1025px){.ds-h .ds-hl-own{white-space:nowrap}}",
    hlSplit: ".ds-h .ds-hl-s .ds-hl-l{color:var(--ds-hl2)}",
    // On a line of its own the span is only as wide as its words, so the edge stops where they end.
    hlWipe: "@media (prefers-reduced-motion:no-preference){.ds-h .ds-hl-own.ds-hl-wi{width:fit-content;max-width:100%}.ds-h .ds-hl-wi{position:relative;animation:ds-hl-wipe 1.1s cubic-bezier(.6,0,.2,1) var(--ds-hl-wd,.5s) both}.ds-h .ds-hl-wi::after{content:\"\";position:absolute;top:4%;bottom:4%;width:4px;border-radius:4px;background:var(--ds-hl-e);box-shadow:0 0 18px 6px color-mix(in srgb,var(--ds-hl-e) 80%,transparent);pointer-events:none;animation:ds-hl-edge 1.1s cubic-bezier(.6,0,.2,1) var(--ds-hl-wd,.5s) both}@keyframes ds-hl-wipe{from{clip-path:inset(-10% 100% -10% 0)}to{clip-path:inset(-10% 0 -10% 0)}}@keyframes ds-hl-edge{from{left:0;opacity:1}90%{opacity:1}to{left:calc(100% - 4px);opacity:0}}}",
    hlDraw: "@media (prefers-reduced-motion:no-preference){.ds-h .ds-hl-d .ds-hl-l{position:relative}.ds-h .ds-hl-d .ds-hl-l::after{content:\"\";position:absolute;left:0;right:6%;bottom:-2px;height:3px;border-radius:2px;background:var(--ds-hl);transform:scaleX(0);transform-origin:left;pointer-events:none;animation:ds-hl-draw 1.1s .5s cubic-bezier(.2,.7,.2,1) forwards}.ds-h .ds-hl-d.ds-hl-s .ds-hl-l::after{background:var(--ds-hl2)}.ds-h .ds-hl-d.ds-hl-g .ds-hl-l{background-image:var(--ds-hl);-webkit-background-clip:text;background-clip:text;-webkit-box-decoration-break:clone;box-decoration-break:clone}@keyframes ds-hl-draw{to{transform:scaleX(1)}}}",
    hl: ".ds-h .ds-hl-g{background-image:var(--ds-hl);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;-webkit-box-decoration-break:clone;box-decoration-break:clone}.ds-h .ds-hl-c{color:var(--ds-hl)}",
  },
  render(w, ctx) {
    const level = String(opt(w, HEADING, "level"));
    const tag = /^(h[1-6]|p)$/.test(level) ? level : "h2";
    const size = String(opt(w, HEADING, "size"));
    const words = str(slot(w, HEADING, "text"));
    const curved = webTextTools(w, ctx, words);
    // A curved heading is one run of words on an arc: its highlight (G5) is drawn only on straight words.
    const hl = curved ? null : highlightOf(w, words);
    if (hl) ctx.use?.("hl");
    if (hl) ctx.rule(`--ds-hl:${hl.look}`);
    if (hl?.look2) { ctx.use?.("hlSplit"); ctx.rule(`--ds-hl2:${hl.look2}`); }
    const own = !!hl && String(opt(w, HEADING, "hlLine")) === "own";
    if (own) ctx.use?.("hlOwn");
    const hw = hl ? words.slice(hl.at, hl.at + hl.len) : "";
    const cut = hl?.look2 ? hw.lastIndexOf(" ") : -1;
    // Underline draws in: under the last word (Two colors) or under all the highlighted words (their own span, only when it is on;
    // a Gradient look paints its words on that span too: a placed span is left out of its parent's text clip, clicked 15 Nov 2026).
    const draw = !!hl && ctx.mode !== "email" && opt(w, HEADING, "hlDraw") === true;
    if (draw) ctx.use?.("hlDraw");
    // Word by word (Motion effects > Entrance effect, 15 Nov 2026): each word outside the highlight is its own span,
    // numbered in turn (--i) for tokens.ts wordsCss. Words draw in: the highlight on a span of its own that is drawn in.
    const byWord = !curved && ctx.mode !== "email" && w.style?.animation?.name === "words";
    const wipe = !!hl && ctx.mode !== "email" && opt(w, HEADING, "hlWipe") === true;
    let n = 0;
    const said = (t: string) => (byWord ? t.split(/(\s+)/).map((x) => (!x || /^\s+$/.test(x) ? x : `<span class="ds-w" style="--i:${n++}">${esc(x)}</span>`)).join("") : esc(t));
    const before = hl ? said(words.slice(0, hl.at)) : "";
    const ahead = n;
    if (wipe) {
      ctx.use?.("hlWipe");
      // The edge of light is the highlight's first color; after the words when they come in Word by word (the mockup's 0.75 s for six words).
      const t = byWord && w.style?.animation ? wordsTiming(w.style.animation) : null;
      ctx.rule(`--ds-hl-e:${hl!.edge}${t ? `;--ds-hl-wd:${t.delay + Math.max(0, ahead - 1) * t.step + 200}ms` : ""}`);
    }
    const hlInner = cut > 0 ? `${esc(hw.slice(0, cut + 1))}<span class="ds-hl-l">${esc(hw.slice(cut + 1))}</span>` : hl?.look2 || draw ? `<span class="ds-hl-l">${esc(hw)}</span>` : esc(hw);
    // The highlight on a span of its own when it draws in or comes in as one word (the shimmer and the gradient stay on .ds-hl).
    const wrap = !!hl && (wipe || byWord);
    const hlSpan = hl ? `<span class="ds-hl ${hl.cls}${own && !wrap ? " ds-hl-own" : ""}${draw ? " ds-hl-d" : ""}">${hlInner}</span>` : "";
    const hlHtml = wrap ? `<span class="ds-hl-wp${own ? " ds-hl-own" : ""}${wipe ? " ds-hl-wi" : " ds-wh"}"${wipe ? "" : ` style="--i:${n++}"`}>${hlSpan}</span>` : hlSpan;
    const text = curved ?? (hl ? `${before}${hlHtml}${said(words.slice(hl.at + hl.len))}` : said(words));
    const link = linkOf(w.content.link);
    const inner = link ? `<a${linkAttrs(link)}>${text}</a>` : text;
    if (curved) ctx.use?.("curve");
    return `<${tag}${ctx.root(`ds-h${size !== "auto" ? ` ds-${size}` : ""}`)}>${inner}</${tag}>`;
  },
};

/**
 * The heading's highlighted words (G5): where they are in the words, and their look as one CSS
 * value (a gradient or a color). Null when unset, not in the heading, or its colors are not safe.
 */
export function highlightOf(w: { content: Record<string, unknown>; options?: Record<string, string | number | boolean> }, raw: string): { at: number; len: number; look: string; cls: string; look2?: string; edge: string } | null {
  const words = typeof w.content.highlight === "string" ? w.content.highlight.trim() : "";
  if (!words) return null;
  const at = raw.indexOf(words);
  if (at < 0) return null;
  const o = w.options ?? {};
  const pick = (k: string, d: string) => cssColor(typeof o[k] === "string" && o[k] ? String(o[k]) : d);
  const from = pick("hlFrom", "@action");
  if (o.hlLook === "color") return from ? { at, len: words.length, look: from, cls: "ds-hl-c", edge: from } : null;
  const to = pick("hlTo", "@accent");
  // Two colors (Brandon 15 Nov 2026): a two-color wordmark in a heading, "Intelligent" in Core Blue (white on dark)
  // and "Analytics." in Action Orange: the words in the first color, the LAST word in the last color.
  if (o.hlLook === "split") return from && to ? { at, len: words.length, look: from, cls: "ds-hl-c ds-hl-s", look2: to, edge: from } : null;
  const via = typeof o.hlVia === "string" && o.hlVia ? cssColor(o.hlVia) : "";
  if (!from || !to) return null;
  const angle = numOpt(o.hlAngle, 0, 360, 90);
  return { at, len: words.length, look: `linear-gradient(${angle}deg,${[from, via, to].filter(Boolean).join(",")})`, cls: "ds-hl-g", edge: from };
}

export const TEXT: WidgetDef = {
  type: "text", label: "Text", group: "Basic", modes: ALL_PAGES, elementor: ["text-editor", "theme-post-content", "theme-post-excerpt", "post-excerpt"],
  slots: { body: { type: "richtext", label: "Text", default: "<p>Write something your customers want to read.</p>", multiline: true } },
  // Text effects and Curve (11 Nov 2026 port), shown where the tools are on.
  options: { ...TEXT_TOOL_OPTIONS },
  css: ".ds-t{line-height:1.65}.ds-t>:first-child{margin-top:0}.ds-t>:last-child{margin-bottom:0}.ds-t a:not(.ds-btn){color:var(--ds-action)}",
  extraCss: { curve: ".ds-curve{display:block;width:100%;height:auto;overflow:visible}" },
  render(w, ctx) {
    const body = str(slot(w, TEXT, "body"));
    const curved = webTextTools(w, ctx, textOf(body));
    if (curved) ctx.use?.("curve");
    return `<div${ctx.root("ds-t")}>${curved ?? sanitizeRich(body)}</div>`;
  },
};

/** A button's Look (outline, ghost) and Size (XS to XL); Site settings writes it again after its own button style (item 24). */
export const BUTTON_LOOK_CSS = ".ds-btn:where(.ds-outline){background:transparent;color:var(--ds-action)}.ds-btn:where(.ds-ghost){background:transparent;border-color:transparent;color:var(--ds-action);padding-left:0;padding-right:0}"
  + ".ds-btn:where(.ds-s){font-size:.875rem;padding:.55em 1em}.ds-btn:where(.ds-l){font-size:1.125rem;padding:1em 1.8em}"
  + ".ds-btn:where(.ds-xs){font-size:.75rem;padding:.4em .8em}.ds-btn:where(.ds-xl){font-size:1.35rem;padding:1.15em 2.2em}";

export const BUTTON: WidgetDef = {
  type: "button", label: "Button", group: "Basic", modes: ["website", "document", "designhub", "social", "email"], elementor: ["button", "read-more"],
  slots: { label: { type: "text", label: "Words", default: "Get started" }, link: { type: "link", label: "Link", default: { href: "#" } }, icon: { type: "icon", label: "Icon" } },
  options: {
    variant: { label: "Look", type: "select", default: "primary", choices: [{ value: "primary", label: "Filled" }, { value: "outline", label: "Outline" }, { value: "ghost", label: "Text only" }] },
    size: { label: "Size", type: "select", default: "m", choices: [{ value: "xs", label: "Extra small" }, { value: "s", label: "Small" }, { value: "m", label: "Medium" }, { value: "l", label: "Large" }, { value: "xl", label: "Extra large" }] },
    // Icon position, spacing and size (parity spec item 6). The defaults draw what a button always drew.
    iconPosition: { label: "Icon position", type: "select", default: "after", choices: [{ value: "before", label: "Before the words" }, { value: "after", label: "After the words" }], section: "Icon" },
    iconGap: { label: "Icon spacing (px)", type: "number", default: 8, min: 0, max: 60, section: "Icon" },
    iconSize: { label: "Icon size (px)", type: "number", default: 18, min: 8, max: 96, section: "Icon" },
    // G15 (12 Nov 2026): a header button hidden on a phone (Advanced > Hide on phone) is still reachable there.
    phoneMenu: { label: "Also show it in the phone menu (a button in the header)", type: "bool", default: false, modes: ["website"], section: "Phone menu" },
  },
  // Words centered in a button wider than them (Width: Full, Custom), as Elementor draws it (IA site 14 Nov 2026: they sat on the left).
  css: ".ds-btn{display:inline-flex;align-items:center;justify-content:center;gap:.5em;padding:.8em 1.4em;border-radius:var(--ds-radius);background:var(--ds-action);color:var(--ds-on-action);font-weight:600;text-decoration:none;text-transform:var(--ds-button-case);letter-spacing:var(--ds-button-spacing);border:2px solid var(--ds-action);line-height:1.2;transition:filter .15s}"
    + ".ds-btn:hover{filter:brightness(1.08)}.ds-btn:focus-visible{outline:3px solid var(--ds-accent);outline-offset:2px}"
    // Look and Size weigh one class (:where), so the Style tab's color, background, padding and size always win (item 7).
    + BUTTON_LOOK_CSS
    // A button in a column or a Container is as wide as its words (item 5, the full-width button); Width > Full width stretches it.
    + ":where(.ds-col,.ds-box)>.ds-btn{width:fit-content;max-width:100%}",
  render(w, ctx) {
    const variant = String(opt(w, BUTTON, "variant"));
    const size = String(opt(w, BUTTON, "size"));
    const link = linkOf(slot(w, BUTTON, "link")) ?? { href: "#" };
    const icon = hasIcon(w.content.icon);
    const cls = `ds-btn${variant !== "primary" ? ` ds-${variant}` : ""}${size !== "m" ? ` ds-${size}` : ""}`;
    // Icon spacing: the default 8px is the .5em the button always had, so no rule is written for it.
    const gap = numOpt(opt(w, BUTTON, "iconGap"), 0, 60, 8);
    if (icon && gap !== 8) ctx.rule(`gap:${gap}px`);
    const svg = icon ? svgIcon(w.content.icon, numOpt(opt(w, BUTTON, "iconSize"), 8, 96, 18)) : "";
    const words = esc(str(slot(w, BUTTON, "label")));
    return `<a${ctx.root(cls)}${linkAttrs(link)}>${opt(w, BUTTON, "iconPosition") === "before" ? svg + words : words + svg}</a>`;
  },
};

export const BUTTONS: WidgetDef = {
  type: "buttons", label: "Button group", group: "Basic", modes: ["website", "document", "designhub", "social", "email"], elementor: [],
  hint: "Two or more buttons side by side.",
  cssNeeds: ["button"],
  slots: {
    items: {
      type: "list", label: "Buttons",
      // Look is picked, never typed (parity spec item 17); each button may carry an icon (item 6).
      item: { label: { type: "text", label: "Words" }, link: { type: "link", label: "Link" }, variant: { type: "choice", label: "Look", choices: [{ value: "primary", label: "Filled" }, { value: "outline", label: "Outline" }, { value: "ghost", label: "Text only" }] }, icon: { type: "icon", label: "Icon" } },
      default: [{ label: "Get started", link: { href: "#" }, variant: "primary" }, { label: "Learn more", link: { href: "#" }, variant: "outline" }],
    },
  },
  options: {
    size: BUTTON.options!.size,
    align: { label: "Alignment", type: "select", default: "start", choices: [{ value: "start", label: "Left" }, { value: "center", label: "Center" }, { value: "end", label: "Right" }, { value: "between", label: "Spread out" }, { value: "stretch", label: "Justified (fill the width)" }] },
    gap: { label: "Space between (px)", type: "number", default: 12, min: 0, max: 80 },
    stackPhone: { label: "Stack on a phone", type: "bool", default: false },
  },
  css: ".ds-btns{display:flex;flex-wrap:wrap;gap:.75em;align-items:center}.ds-btns:where(.ds-fill)>.ds-btn{flex:1 1 0;justify-content:center}@media (max-width:767px){.ds-btns:where(.ds-stack){flex-direction:column;align-items:stretch}}",
  render(w, ctx) {
    const size = String(opt(w, BUTTONS, "size"));
    const align = String(opt(w, BUTTONS, "align"));
    const J: Record<string, string> = { center: "center", end: "flex-end", between: "space-between" };
    const gap = numOpt(opt(w, BUTTONS, "gap"), 0, 80, 12);
    const rules: string[] = [];
    if (J[align]) rules.push(`justify-content:${J[align]}`);
    if (gap !== 12) rules.push(`gap:${gap}px`);
    if (rules.length) ctx.rule(rules.join(";"));
    const items = (Array.isArray(slot(w, BUTTONS, "items")) ? slot(w, BUTTONS, "items") as Record<string, unknown>[] : []).map((r) => {
      const v = ["outline", "ghost"].includes(str(r.variant)) ? ` ds-${str(r.variant)}` : "";
      const link = linkOf(r.link) ?? { href: "#" };
      return `<a class="ds-btn${v}${size !== "m" ? ` ds-${size}` : ""}"${linkAttrs(link)}>${esc(str(r.label))}${hasIcon(r.icon) ? svgIcon(r.icon, 18) : ""}</a>`;
    }).join("");
    return `<div${ctx.root(`ds-btns${align === "stretch" ? " ds-fill" : ""}${opt(w, BUTTONS, "stackPhone") === true ? " ds-stack" : ""}`)}>${items}</div>`;
  },
};

/**
 * Signal paths (Image, 15 Nov 2026): the approved mockup's "data flows into the core". Each light is a soft dot
 * (its color, blurred, with a white heart) that fades in at its line's start, travels to its end, then into the
 * center point and out; as they arrive the center flares and a ring spreads out. Drawn over the picture in an SVG
 * the picture's shape (900 units across). It moves only for visitors who have not asked for less motion; for
 * them nothing is drawn over the picture.
 */
export const SIGNAL_CSS = ".ds-sig{position:relative;display:block}.ds-sig>svg{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;opacity:0}"
  + "@media (prefers-reduced-motion:no-preference){.ds-sig>svg{opacity:1}"
  + ".ds-sig .ds-pl{animation:ds-pl var(--ds-sig-t,3.2s) cubic-bezier(.45,0,.75,1) infinite}"
  + "@keyframes ds-pl{0%{transform:translate(var(--x0),var(--y0)) scale(.6);opacity:0}10%{opacity:1;transform:translate(var(--x0),var(--y0)) scale(1)}46%{transform:translate(var(--x1),var(--y1)) scale(1);opacity:1}56%{transform:translate(var(--cx),var(--cy)) scale(.4);opacity:0}100%{transform:translate(var(--cx),var(--cy)) scale(.4);opacity:0}}"
  + ".ds-sig .ds-core{transform-origin:var(--cx) var(--cy);animation:ds-core var(--ds-sig-t,3.2s) ease-out infinite}"
  + "@keyframes ds-core{0%,44%{opacity:0;transform:scale(.7)}54%{opacity:1;transform:scale(1.12)}80%,100%{opacity:0;transform:scale(1)}}"
  + ".ds-sig .ds-wave{transform-origin:var(--cx) var(--cy);animation:ds-wave var(--ds-sig-t,3.2s) ease-out infinite}"
  + "@keyframes ds-wave{0%,52%{opacity:0;transform:scale(1)}56%{opacity:.95}100%{opacity:0;transform:scale(3.4)}}}";

/** A number from a list item or an option, kept inside a range, or null. */
const pctOf = (v: unknown): number | null => { const n = Number(v); return v === "" || v === null || v === undefined || !Number.isFinite(n) ? null : Math.max(0, Math.min(100, n)); };
const r1 = (n: number) => String(Math.round(n * 10) / 10);

/** The Signal paths SVG over the picture, or "" when no line is set. */
export function signalsSvg(w: WidgetNode, img: { width?: number; height?: number }, ctx: RenderCtx): string {
  if (ctx.mode === "email") return "";
  const lines = (Array.isArray(w.content.signals) ? (w.content.signals as Record<string, unknown>[]) : []).slice(0, 12)
    .map((l) => ({ x0: pctOf(l?.x0), y0: pctOf(l?.y0), x1: pctOf(l?.x1), y1: pctOf(l?.y1), color: cssColor(String(l?.color || "@accent")), delay: Number(l?.delay) }))
    .filter((l) => l.x0 !== null && l.y0 !== null && l.x1 !== null && l.y1 !== null && l.color);
  if (!lines.length) return "";
  const W = 900;
  const H = img.width && img.height ? Math.round((W * img.height) / img.width) : W;
  const X = (p: number) => r1((p * W) / 100), Y = (p: number) => r1((p * H) / 100);
  const cx = X(numOpt(opt(w, IMAGE, "sigX"), 0, 100, 50)), cy = Y(numOpt(opt(w, IMAGE, "sigY"), 0, 100, 50));
  const every = numOpt(opt(w, IMAGE, "sigEvery"), 1.5, 12, 3.2);
  const flare = cssColor(String(opt(w, IMAGE, "sigFlare"))) || "#fff";
  const glow = cssColor(String(opt(w, IMAGE, "sigGlow"))) || "currentColor";
  const g = `s${w.id.replace(/[^A-Za-z0-9_-]/g, "")}`;
  const dots = lines.map((l) => {
    const early = Number.isFinite(l.delay) && l.delay > 0 ? `;animation-delay:-${r1(Math.min(1, l.delay))}s` : "";
    return `<g class="ds-pl" style="--x0:${X(l.x0!)}px;--y0:${Y(l.y0!)}px;--x1:${X(l.x1!)}px;--y1:${Y(l.y1!)}px${early}"><circle r="30" fill="${esc(l.color)}" filter="url(#${g}b)"/><circle r="12" fill="#fff"/></g>`;
  }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false" style="--cx:${cx}px;--cy:${cy}px${every !== 3.2 ? `;--ds-sig-t:${r1(every)}s` : ""}">`
    + `<defs><filter id="${g}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>`
    + `<radialGradient id="${g}c"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".35" stop-color="${esc(flare)}" stop-opacity=".9"/><stop offset=".7" stop-color="${esc(glow)}" stop-opacity=".45"/><stop offset="1" stop-color="${esc(glow)}" stop-opacity="0"/></radialGradient></defs>`
    + `<circle class="ds-core" cx="${cx}" cy="${cy}" r="118" fill="url(#${g}c)" opacity="0"/>`
    + `<circle class="ds-wave" cx="${cx}" cy="${cy}" r="100" fill="none" stroke="${esc(flare)}" stroke-width="5" opacity="0"/>`
    + `${dots}</svg>`;
}

export const IMAGE: WidgetDef = {
  type: "image", label: "Image", group: "Basic", modes: [...ALL_PAGES, "logo"], elementor: ["image", "theme-post-featured-image", "theme-site-logo"],
  slots: {
    image: { type: "image", label: "Picture" }, caption: { type: "text", label: "Caption" }, link: { type: "link", label: "Link" },
    // Signal paths (15 Nov 2026, getida.ai's hero logo, approved): lines on the picture, drawn once as start and end points
    // in % of the picture (0 0 is the top left); lights travel each line into the center point, which flares and sends a ring.
    signals: {
      type: "list", label: "Signal paths (lights travel these lines into the center point)", addLabel: "+ Add a line", heading: "Signal paths",
      help: "Each line in % of the picture: across from the left, down from the top. Set the center point under Signal paths in the options.",
      item: {
        x0: { type: "number", label: "Start: across (%)" }, y0: { type: "number", label: "Start: down (%)" },
        x1: { type: "number", label: "End: across (%)" }, y1: { type: "number", label: "End: down (%)" },
        color: { type: "color", label: "Light color", default: "@accent" },
        delay: { type: "number", label: "Starts early by (s, 0 to 1)" },
      },
    },
  },
  // Fit, Shape (aspect ratio), Height and the picture-on-click view (parity spec item 15).
  options: {
    sigX: { label: "Center point: across (%)", type: "number", default: 50, min: 0, max: 100, section: "Signal paths" },
    sigY: { label: "Center point: down (%)", type: "number", default: 50, min: 0, max: 100, section: "Signal paths" },
    sigEvery: { label: "A round every (s)", type: "number", default: 3.2, min: 1.5, max: 12, section: "Signal paths" },
    sigFlare: { label: "Center flare color", type: "color", default: "@accent", section: "Signal paths" },
    sigGlow: { label: "Center glow color", type: "color", default: "@primary", section: "Signal paths" },
    fit: { label: "Fit", type: "select", default: "natural", choices: [{ value: "natural", label: "As it is" }, { value: "cover", label: "Fill the box (crop)" }, { value: "contain", label: "Fit inside the box" }, { value: "fill", label: "Stretch to the box" }] },
    ratio: { label: "Shape", type: "select", default: "", choices: [{ value: "", label: "As the picture is" }, { value: "1/1", label: "Square (1:1)" }, { value: "4/3", label: "4:3" }, { value: "3/2", label: "3:2" }, { value: "16/9", label: "Wide (16:9)" }, { value: "2/3", label: "Tall (2:3)" }, { value: "9/16", label: "Story (9:16)" }] },
    height: { label: "Height (px, 0 = automatic)", type: "number", default: 0, min: 0, max: 2000, responsive: true },
    lightbox: { label: "Click to see it large", type: "bool", default: false },
    // Crop, Flip and Adjust (11 Nov 2026 port), shown where the tools are on.
    ...IMAGE_TOOL_OPTIONS,
  },
  extraCss: { look: IMAGE_LOOK_CSS, signals: SIGNAL_CSS },
  css: ".ds-img{margin:0}.ds-img img{display:block;max-width:100%;height:auto;border-radius:var(--ds-radius)}.ds-img.ds-cover img{width:100%;aspect-ratio:16/10;object-fit:cover}.ds-img figcaption{font-size:.875rem;color:var(--ds-muted);margin-top:.5em}"
    + ".ds-img:where(.ds-shape) img{width:100%;aspect-ratio:var(--ds-ratio,auto);height:var(--ds-imgh,auto);object-fit:var(--ds-fit,cover)}"
    + ".ds-img .ds-lb{display:none;position:fixed;inset:0;z-index:999;background:rgba(0,0,0,.86);place-items:center;padding:2rem}.ds-img .ds-lb:target{display:grid}.ds-img .ds-lb img{width:auto;height:auto;max-width:100%;max-height:88vh;aspect-ratio:auto;object-fit:contain;border-radius:0}.ds-img .ds-lbx{position:absolute;top:.75rem;right:1rem;color:#fff;font-size:2rem;line-height:1;text-decoration:none}",
  render(w, ctx) {
    const img = asImage(w.content.image);
    if (!img) return `<div${ctx.root("ds-img ds-empty")}></div>`;
    const pic = pictureHtml(img, ctx);
    const link = linkOf(w.content.link);
    const fit = String(opt(w, IMAGE, "fit"));
    const ratio = String(opt(w, IMAGE, "ratio"));
    const RATIOS = new Set(["1/1", "4/3", "3/2", "16/9", "2/3", "9/16"]);
    const h = numOpt(opt(w, IMAGE, "height"), 0, 2000, 0);
    const shaped = RATIOS.has(ratio) || h > 0 || fit === "contain" || fit === "fill";
    const vars: string[] = [];
    if (RATIOS.has(ratio)) vars.push(`--ds-ratio:${ratio}`);
    if (h > 0) vars.push(`--ds-imgh:${h}px`);
    if (fit === "contain" || fit === "fill") vars.push(`--ds-fit:${fit}`);
    if (vars.length) ctx.rule(vars.join(";"));
    for (const d of ["tablet", "phone"] as const) { const v = optAt(w, "height", d); if (v !== undefined && Number.isFinite(Number(v))) ctx.ruleAt?.(d, `--ds-imgh:${Number(v) > 0 ? `${Math.min(2000, Number(v))}px` : "auto"}`); }
    // Click to see it large: a CSS-only view (#lb-<id>), no script; Esc or the X closes it.
    const lb = !link && opt(w, IMAGE, "lightbox") === true;
    const lbId = `lb-${w.id}`;
    // Crop, straighten, flip and adjust: the same clip and filter the canvas draws, referenced from CSS.
    const look = imageLookWeb(w.id, imageLook(w.options), img.width && img.height ? img.width / img.height : 1.5, (c) => cssColor(c));
    let shown = pic;
    if (look) {
      ctx.use?.("look");
      if (look.vars.length) ctx.rule(look.vars.join(";"));
      shown = `<span class="ds-fx">${pic}</span>${look.defs}`;
    }
    const sig = signalsSvg(w, img, ctx);
    if (sig) { ctx.use?.("signals"); shown = `<span class="ds-sig">${shown}${sig}</span>`; }
    const inner = link ? `<a${linkAttrs(link)}>${shown}</a>` : lb ? `<a href="#${lbId}" aria-label="See the picture large">${shown}</a>` : shown;
    const big = lb ? `<div class="ds-lb" id="${lbId}" role="dialog" aria-label="${esc(img.alt || "Picture")}"><a class="ds-lbx" href="#_" aria-label="Close">&times;</a><img src="${esc(img.sizes?.length ? img.sizes[img.sizes.length - 1].src : img.src)}" alt="${esc(img.alt ?? "")}" loading="lazy"></div>` : "";
    const cap = str(w.content.caption);
    return `<figure${ctx.root(`ds-img${fit === "cover" && !shaped ? " ds-cover" : ""}${shaped ? " ds-shape" : ""}`)}>${inner}${cap ? `<figcaption>${esc(cap)}</figcaption>` : ""}${big}</figure>`;
  },
};

export const HTML: WidgetDef = {
  type: "html", label: "Raw HTML", group: "Basic", modes: ["website", "email"], elementor: ["html", "shortcode"],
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
  // Space in px or vh, with its own value on a tablet and a phone (parity spec items 13 and 16).
  options: {
    height: { label: "Height", type: "number", default: 40, min: 0, max: 400, responsive: true },
    unit: { label: "Unit", type: "select", default: "px", choices: [{ value: "px", label: "px" }, { value: "vh", label: "vh (share of the screen height)" }] },
  },
  css: ".ds-sp{display:block}",
  render(w, ctx) {
    const unit = opt(w, SPACER, "unit") === "vh" ? "vh" : "px";
    const max = unit === "vh" ? 100 : 400;
    const h = Math.max(0, Math.min(max, Number(opt(w, SPACER, "height")) || 0));
    ctx.rule(`height:${h}${unit}`);
    for (const d of ["tablet", "phone"] as const) {
      const v = optAt(w, "height", d);
      if (v !== undefined && Number.isFinite(Number(v))) ctx.ruleAt?.(d, `height:${Math.max(0, Math.min(max, Number(v)))}${unit}`);
    }
    return `<div${ctx.root("ds-sp")} aria-hidden="true"></div>`;
  },
};

export const DIVIDER: WidgetDef = {
  type: "divider", label: "Divider", group: "Basic", modes: ALL_PAGES, elementor: ["divider"],
  // Line style, color, width, alignment, gap and words or an icon in the middle (parity spec item 16).
  slots: { text: { type: "text", label: "Words in the middle (optional)" }, icon: { type: "icon", label: "Icon in the middle (optional)" } },
  options: {
    weight: { label: "Thickness", type: "number", default: 1, min: 1, max: 12 },
    lineStyle: { label: "Line", type: "select", default: "solid", choices: [{ value: "solid", label: "Solid" }, { value: "dashed", label: "Dashed" }, { value: "dotted", label: "Dotted" }, { value: "double", label: "Double" }] },
    lineColor: { label: "Line color", type: "color", default: "" },
    width: { label: "Width (%)", type: "number", default: 100, min: 5, max: 100 },
    align: { label: "Line up", type: "select", default: "center", choices: [{ value: "start", label: "Left" }, { value: "center", label: "Center" }, { value: "end", label: "Right" }] },
    gap: { label: "Space above and below (px, 0 = as the theme)", type: "number", default: 0, min: 0, max: 200 },
  },
  css: ".ds-hr{border:0;border-top:1px solid var(--ds-border);margin:1.5em 0}"
    + ".ds-hr:where(.ds-hrt){border-top:0;display:flex;align-items:center;gap:1em;color:var(--ds-muted);font-size:.9rem}.ds-hrt::before,.ds-hrt::after{content:\"\";flex:1;border-top:var(--ds-hrw,1px) var(--ds-hrs,solid) var(--ds-hrc,var(--ds-border))}",
  render(w, ctx) {
    const t = Math.max(1, Math.min(12, Number(opt(w, DIVIDER, "weight")) || 1));
    const ls = String(opt(w, DIVIDER, "lineStyle"));
    const style = ["dashed", "dotted", "double"].includes(ls) ? ls : "solid";
    // The line's color: its own, else the Style tab's text color (it was ignored before), else the theme's line.
    const lc = cssColor(String(opt(w, DIVIDER, "lineColor"))) || (w.style?.base?.color ? "currentColor" : "");
    const width = numOpt(opt(w, DIVIDER, "width"), 5, 100, 100);
    const align = String(opt(w, DIVIDER, "align"));
    const gap = numOpt(opt(w, DIVIDER, "gap"), 0, 200, 0);
    const words = str(w.content.text);
    const mid = words || hasIcon(w.content.icon);
    const r: string[] = [];
    if (mid) {
      if (t !== 1) r.push(`--ds-hrw:${t}px`);
      if (style !== "solid") r.push(`--ds-hrs:${style}`);
      if (lc) r.push(`--ds-hrc:${lc}`);
    } else {
      if (t !== 1 || style === "double") r.push(`border-top-width:${style === "double" ? Math.max(3, t) : t}px`);
      if (style !== "solid") r.push(`border-top-style:${style}`);
      if (lc) r.push(`border-top-color:${lc}`);
    }
    if (width < 100) r.push(`width:${width}%`, align === "start" ? "margin-left:0" : align === "end" ? "margin-left:auto" : "margin-left:auto", align === "end" ? "margin-right:0" : align === "start" ? "margin-right:auto" : "margin-right:auto");
    if (gap > 0) r.push(`margin-top:${gap}px`, `margin-bottom:${gap}px`);
    if (r.length) ctx.rule(r.join(";"));
    if (mid) return `<div${ctx.root("ds-hr ds-hrt")} role="separator">${hasIcon(w.content.icon) ? svgIcon(w.content.icon, 20) : ""}${words ? `<span>${esc(words)}</span>` : ""}</div>`;
    return `<hr${ctx.root("ds-hr")}>`;
  },
};

export const ICON: WidgetDef = {
  type: "icon", label: "Icon", group: "Basic", modes: [...ALL_PAGES, "logo"], elementor: ["icon"],
  slots: { icon: { type: "icon", label: "Icon", default: "star" }, label: { type: "text", label: "What it means (for screen readers)" }, link: { type: "link", label: "Link" } },
  // View, Shape and Rotate (parity spec item 8). "In a circle" (framed) from older designs is the Stacked view.
  options: {
    size: { label: "Size (px)", type: "number", default: 40, min: 12, max: 200 },
    view: { label: "View", type: "select", default: "default", choices: [{ value: "default", label: "Default" }, { value: "stacked", label: "Stacked (on a filled shape)" }, { value: "framed", label: "Framed (in an outline)" }] },
    shape: { label: "Shape", type: "select", default: "circle", choices: [{ value: "circle", label: "Circle" }, { value: "square", label: "Square" }] },
    rotate: { label: "Rotate (degrees)", type: "number", default: 0, min: -360, max: 360 },
    // Look (approved Media Studio mockup: Icon widget > Style > Look, 16 Nov 2026): drawn by the canvas.
    look: { label: "Outline or solid", type: "select", default: "outline", choices: [{ value: "outline", label: "Outline" }, { value: "solid", label: "Solid" }], section: "Look", tab: "style", modes: ["designhub", "logo", "social"] },
    lineWidth: { label: "Line thickness (1 to 4)", type: "number", default: 2, min: 1, max: 4, section: "Look", tab: "style", modes: ["designhub", "logo", "social"] },
    flip: { label: "Flip left to right", type: "bool", default: false, section: "Look", tab: "style", modes: ["designhub", "logo", "social"] },
  },
  css: ".ds-icon{display:inline-flex;color:var(--ds-action)}.ds-icon:where(.ds-framed){padding:.5em;border-radius:50%;background:var(--ds-action);color:var(--ds-on-action)}:where(.ds-col,.ds-box)>.ds-icon{width:fit-content}"
    + ".ds-icon:where(.ds-ring){padding:.45em;border-radius:50%;border:2px solid currentColor}.ds-icon:where(.ds-sq){border-radius:var(--ds-radius)}",
  render(w, ctx) {
    const size = Math.max(12, Math.min(200, Number(opt(w, ICON, "size")) || 40));
    const svg = svgIcon(slot(w, ICON, "icon"), size, str(w.content.label));
    const link = linkOf(w.content.link);
    const view = String(opt(w, ICON, "view"));
    const stacked = view === "stacked" || (view === "default" && w.options?.framed === true);
    const shaped = stacked || view === "framed";
    const square = shaped && opt(w, ICON, "shape") === "square";
    const rot = numOpt(opt(w, ICON, "rotate"), -360, 360, 0);
    if (rot) ctx.rule(`--ds-rot:${rot}deg`);
    const inner = rot ? svg.replace('<svg class="ds-ic"', '<svg class="ds-ic" style="transform:rotate(var(--ds-rot))"') : svg;
    const body = link ? `<a${linkAttrs(link)} style="color:inherit">${inner}</a>` : inner;
    return `<span${ctx.root(`ds-icon${stacked ? " ds-framed" : view === "framed" ? " ds-ring" : ""}${square ? " ds-sq" : ""}`)}>${body}</span>`;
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

/**
 * Self hosted (Elementor's Video > Source > Self Hosted, 15 Nov 2026): the
 * site's own .mp4 in a plain <video>, a poster picture and an optional
 * captions file. Nothing loads until it plays (preload=none). "Play on its
 * own" waits for a tiny script that never starts it for a visitor who asks
 * for less motion (they get the poster and the controls instead).
 * "Before it plays, load" (15 Nov 2026, Brandon: "can we preload them so they
 * aren't black screen"): Nothing (preload=none, the default, so every design
 * made before it compiles the same) or Its length (preload=metadata: only
 * the start of the file, never the whole video).
 */
const VIDEO_SELF_CSS = ".ds-video video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}";
const VIDEO_AUTOPLAY_JS = `(function(){var r=matchMedia("(prefers-reduced-motion:reduce)").matches;document.querySelectorAll("video[data-ds-autoplay]").forEach(function(v){if(r){v.controls=true;return;}v.muted=true;var p=v.play();if(p&&p.catch)p.catch(function(){v.controls=true;});});})();`;

/** Is the Video widget set to play the site's own file (Source: Self hosted)? */
export function videoSelfHosted(w: WidgetNode): boolean {
  return str(w.content?.source) === "self";
}

const SELF = { key: "source", is: ["self"] };
const EMBED = { key: "source", is: ["embed"] };

export const VIDEO: WidgetDef = {
  type: "video", label: "Video", group: "Media", modes: ["website", "email"], elementor: ["video", "video-playlist"],
  slots: {
    source: { type: "choice", label: "Source", default: "embed", choices: [{ value: "embed", label: "YouTube or Vimeo" }, { value: "self", label: "Self hosted (your own .mp4 file)" }] },
    url: { type: "text", label: "YouTube or Vimeo address", default: "", placeholder: "https://www.youtube.com/watch?v=...", when: EMBED },
    file: { type: "text", label: "Video file (.mp4)", default: "", placeholder: "/videos/tour.mp4", when: SELF, help: "The address of the .mp4 file: a link, or the address of a file in your Media." },
    poster: { type: "image", label: "Poster picture (shown before it plays)", when: SELF },
    captions: { type: "text", label: "Captions file (.vtt, optional)", default: "", placeholder: "/videos/tour.vtt", when: SELF },
    controls: { type: "bool", label: "Show the play controls", default: true, when: SELF },
    autoplay: { type: "bool", label: "Play on its own, muted (not for visitors who ask for less motion)", default: false, when: SELF },
    loop: { type: "bool", label: "Play again when it ends", default: false, when: SELF },
    preload: { type: "choice", label: "Before it plays, load", default: "none", when: SELF, choices: [{ value: "none", label: "Nothing (lightest page)" }, { value: "metadata", label: "Its length (only the start of the file, never the whole video)" }], help: "With a poster picture the video is never a black box either way. Its length lets the player show how long the video runs before it is played." },
    title: { type: "text", label: "Title (for screen readers)", default: "Video" },
  },
  css: ".ds-video{position:relative;aspect-ratio:16/9;border-radius:var(--ds-radius);overflow:hidden;background:#000}.ds-video iframe{position:absolute;inset:0;width:100%;height:100%;border:0}",
  extraCss: { self: VIDEO_SELF_CSS },
  extraJs: { autoplay: { id: "video-autoplay", code: VIDEO_AUTOPLAY_JS } },
  render(w, ctx) {
    const title = str(slot(w, VIDEO, "title"));
    if (videoSelfHosted(w)) {
      const file = str(w.content.file).trim();
      if (!file) return `<div${ctx.root("ds-video ds-empty")}></div>`;
      const poster = asImage(w.content.poster)?.src ?? (typeof w.content.poster === "string" ? w.content.poster : "");
      const captions = str(w.content.captions).trim();
      const on = (k: string) => slot(w, VIDEO, k) === true;
      ctx.use?.("self");
      if (on("autoplay")) ctx.use?.("autoplay");
      ctx.note("embed", `${w.id}: video file loads only when played`);
      const a = attrs([
        ["controls", on("controls") ? true : undefined],
        ["preload", slot(w, VIDEO, "preload") === "metadata" ? "metadata" : "none"],
        ["poster", poster ? safeHref(poster) : undefined],
        ["playsinline", true],
        ["loop", on("loop") ? true : undefined],
        ["muted", on("autoplay") ? true : undefined],
        ["data-ds-autoplay", on("autoplay") ? true : undefined],
        ["aria-label", title],
      ]);
      const track = captions ? `<track kind="captions" src="${esc(safeHref(captions))}" srclang="en" label="English" default>` : "";
      return `<div${ctx.root("ds-video")}><video${a}><source src="${esc(safeHref(file))}" type="video/mp4">${track}</video></div>`;
    }
    const url = str(w.content.url);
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
    direction: { label: "Lay out", type: "select", default: "column", choices: [{ value: "column", label: "Under each other" }, { value: "row", label: "Side by side" }, { value: "grid", label: "Grid" }], responsive: true },
    columns: { label: "Grid columns", type: "number", default: 2, min: 1, max: 6, responsive: true },
    gap: { label: "Space between (px)", type: "number", default: 16, min: 0, max: 120, responsive: true },
    align: { label: "Line up", type: "select", default: "stretch", choices: [{ value: "stretch", label: "Fill" }, { value: "start", label: "Start" }, { value: "center", label: "Center" }, { value: "end", label: "End" }] },
    justify: { label: "Spread", type: "select", default: "start", choices: [{ value: "start", label: "Start" }, { value: "center", label: "Center" }, { value: "end", label: "End" }, { value: "between", label: "Space between" }, { value: "around", label: "Space around" }, { value: "evenly", label: "Space evenly" }] },
    reverse: { label: "Reverse the order (right to left, bottom to top)", type: "bool", default: false },
    wrap: { label: "Wrap onto the next line when full", type: "bool", default: true },
  },
  // Side by side, every widget shares the row equally, except a Button: it stays as wide as its words
  // (IA site 14 Nov 2026, S5: two buttons were stretched to equal halves; Width > Full still stretches one).
  css: ".ds-box{display:flex;flex-direction:column;gap:var(--ds-box-gap,16px);min-width:0}.ds-box:where(.ds-row){flex-direction:row;flex-wrap:wrap}.ds-box.ds-row>*{flex:1 1 0;min-width:min(100%,12rem)}.ds-box.ds-row>.ds-btn{flex:0 1 auto;min-width:0}.ds-box.ds-row>.ds-empty{flex:0 1 0;min-width:0}.ds-box:where(.ds-grid){display:grid;grid-template-columns:repeat(var(--ds-box-cols,2),minmax(0,1fr))}@media (max-width:767px){.ds-box:where(.ds-grid){grid-template-columns:1fr}}.ds-note{flex-basis:100%;grid-column:1/-1;margin:0;font-size:.8rem;color:var(--ds-muted)}",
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
    // Per device (item 13): a tablet or phone value of Lay out, Grid columns or Space between, in that screen's media query only.
    for (const d of ["tablet", "phone"] as const) {
      const at: string[] = [];
      const dd = optAt(w, "direction", d);
      if (dd === "column") at.push("display:flex", "flex-direction:column");
      else if (dd === "row") at.push("display:flex", "flex-direction:row", "flex-wrap:wrap");
      else if (dd === "grid") at.push("display:grid", `grid-template-columns:repeat(var(--ds-box-cols,2),minmax(0,1fr))`);
      const cd = optAt(w, "columns", d);
      if (cd !== undefined && Number.isFinite(Number(cd))) at.push(`--ds-box-cols:${Math.max(1, Math.min(6, Number(cd)))}`, `grid-template-columns:repeat(${Math.max(1, Math.min(6, Number(cd)))},minmax(0,1fr))`);
      const gd = optAt(w, "gap", d);
      if (gd !== undefined && Number.isFinite(Number(gd))) at.push(`--ds-box-gap:${Math.max(0, Math.min(120, Number(gd)))}px`);
      if (at.length) ctx.ruleAt?.(d, at.join(";"));
    }
    const share = dir === "row" ? 1 / Math.max(1, (w.children ?? []).length) : dir === "grid" ? 1 / cols : 1;
    const cls = `ds-box${dir === "row" ? " ds-row" : dir === "grid" ? " ds-grid" : ""}`;
    const root = ctx.root(cls);
    // The money rule, said on the page (builder/totals.ts rule 1): a set of
    // options in a document is a choice, never a sum.
    const offers = (w.children ?? []).filter((c) => c.type === "price-table" || (c.type === "proposal-block" && ["card", "catalog_card"].includes(String(c.content.kind)))).length;
    const note = ctx.mode === "document" && offers >= 2 ? `<p class="ds-note">Comparison only: the plan you choose becomes the priced line. These figures are not added to any total.</p>` : "";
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
