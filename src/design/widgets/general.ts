/**
 * design/widgets/general.ts — lists, cards and panels: Icon list, Icon box,
 * Image box, Social icons, Testimonial, Counter, Star rating, Price table,
 * Call to action, Accordion, Tabs, Gallery, Carousel, Flip box.
 *
 * Interactivity without scripts wherever the platform allows it: the
 * accordion is <details>, the carousel is CSS scroll-snap, the flip box is a
 * hover/focus transform. Tabs ship a 0.4 KB script and read as stacked
 * panels without it.
 */
import { esc, safeHref, sanitizeRich } from "../html";
import { asImage, pictureHtml } from "../images";
import { svgIcon } from "../icons";
import { linkAttrs, linkOf } from "./basic";
import { list, opt, slot, str, type WidgetDef } from "./types";
import { holdsWidgets, panelFor } from "../tabPanels";

const WEB: WidgetDef["modes"] = ["website"];
const PAGES: WidgetDef["modes"] = ["website", "document", "designhub", "social", "email"];
/** The modes drawn by the page compiler: a new option or part of a widget that also lives in email or on a canvas shows only here. */
const WEBDOC: WidgetDef["modes"] = ["website", "document"];

export const ICON_LIST: WidgetDef = {
  type: "icon-list", label: "Icon list", group: "General", modes: ["website", "document", "designhub", "email"], elementor: ["icon-list", "post-info"],
  slots: {
    items: {
      type: "list", label: "Lines",
      item: { text: { type: "text", label: "Words" }, icon: { type: "icon", label: "Icon" }, link: { type: "link", label: "Link" } },
      default: [{ text: "First point", icon: "check" }, { text: "Second point", icon: "check" }, { text: "Third point", icon: "check" }],
    },
  },
  options: { inline: { label: "In a row", type: "bool", default: false }, iconSize: { label: "Icon size (px)", type: "number", default: 18, min: 8, max: 64 }, gap: { label: "Space between items (px)", type: "number", default: 8, min: 0, max: 60 } },
  parts: { icon: { label: "Icons", selector: ".ds-ic", kind: "picture" }, text: { label: "Words", selector: "li>span", kind: "text" } },
  // A line's link takes the list's words: color and decoration (Elementor's Icon list: no underline; its Words
  // style can set one). IA site 14 Nov 2026, S6: every footer link was underlined.
  css: ".ds-il{list-style:none;margin:0;padding:0;display:grid;gap:.5em}.ds-il:where(.ds-row){display:flex;flex-wrap:wrap;gap:.5em 1.5em}.ds-il li{display:flex;align-items:flex-start;gap:.6em}.ds-il .ds-ic{flex:none;color:var(--ds-action);margin-top:.15em}.ds-il a{color:inherit;text-decoration:inherit}",
  render(w, ctx) {
    const iconPx = Math.max(8, Math.min(64, Number(opt(w, ICON_LIST, "iconSize")) || 18));
    const gap = Number(opt(w, ICON_LIST, "gap"));
    if (Number.isFinite(gap) && gap !== 8 && w.options?.gap !== undefined) ctx.rule(`gap:${Math.max(0, Math.min(60, gap))}px`);
    const rows = list(slot(w, ICON_LIST, "items")).map((r) => {
      const link = linkOf(r.link);
      const text = esc(str(r.text));
      return `<li>${svgIcon(r.icon ?? "check", iconPx)}<span>${link ? `<a${linkAttrs(link)}>${text}</a>` : text}</span></li>`;
    }).join("");
    return `<ul${ctx.root(`ds-il${opt(w, ICON_LIST, "inline") === true ? " ds-row" : ""}`)}>${rows}</ul>`;
  },
};

export const ICON_BOX: WidgetDef = {
  type: "icon-box", label: "Icon box", group: "General", modes: PAGES, elementor: ["icon-box"],
  slots: {
    icon: { type: "icon", label: "Icon", default: "bolt" },
    title: { type: "text", label: "Title", default: "A clear benefit" },
    body: { type: "richtext", label: "Text", default: "<p>One or two lines on why it matters.</p>", multiline: true },
    link: { type: "link", label: "Link" },
  },
  options: {
    layout: { label: "Icon", type: "select", default: "top", choices: [{ value: "top", label: "Above" }, { value: "left", label: "Beside, on the left" }, { value: "right", label: "Beside, on the right" }] },
    iconSize: { label: "Icon size (px)", type: "number", default: 36, min: 12, max: 160 },
    vAlign: { label: "Beside the words, the icon sits", type: "select", default: "top", choices: [{ value: "top", label: "At the top" }, { value: "middle", label: "In the middle" }], modes: WEBDOC },
  },
  // Elementor's Icon box Style tab: Icon (color, size, turn; hover), Content (title, description).
  parts: {
    icon: { label: "Icon", selector: ".ds-ic", kind: "icon" },
    iconHover: { label: "Icon (pointer over the box)", selector: "&:hover>.ds-ic", kind: "icon", modes: WEBDOC },
    title: { label: "Title", selector: "h3", kind: "text" },
    text: { label: "Text", selector: ".ds-t", kind: "text" },
  },
  css: ".ds-ib{display:grid;gap:.6em;align-content:start}.ds-ib.ds-left{grid-template-columns:auto 1fr;column-gap:1em}.ds-ib.ds-left>.ds-ic{grid-row:span 2}.ds-ib>.ds-ic{color:var(--ds-action)}.ds-ib h3{font-family:var(--ds-font-heading);font-weight:var(--ds-heading-weight);font-size:1.2rem;margin:0}.ds-ib h3 a{color:inherit;text-decoration:none}.ds-ib .ds-t{color:var(--ds-muted)}",
  extraCss: {
    right: ".ds-ib:where(.ds-right){grid-template-columns:1fr auto;column-gap:1em}.ds-ib:where(.ds-right)>.ds-ic{grid-column:2;grid-row:1/span 2}.ds-ib:where(.ds-right)>h3{grid-column:1;grid-row:1}.ds-ib:where(.ds-right)>.ds-t{grid-column:1;grid-row:2}",
    middle: ".ds-ib:where(.ds-mid)>.ds-ic{align-self:center}",
    // An Icon box with a Link is clickable all over: the title's link covers the box (a card, as the
    // mockup's service tiles; IA site 14 Nov 2026, S7). A link in its text stays on top and works on its own.
    // As a card it fills its column, as the Image box's card does, so cards in a stretched row are one height.
    link: ".ds-ib-link{position:relative}.ds-ib-link h3>a::after{content:\"\";position:absolute;inset:0;z-index:1;border-radius:inherit}.ds-ib-link .ds-t a{position:relative;z-index:2}:where(.ds-col,.ds-box)>.ds-ib-link{flex-grow:1}",
  },
  render(w, ctx) {
    const link = linkOf(w.content.link);
    if (link) ctx.use?.("link");
    const title = esc(str(slot(w, ICON_BOX, "title")));
    const layout = String(opt(w, ICON_BOX, "layout"));
    const mid = layout !== "top" && opt(w, ICON_BOX, "vAlign") === "middle";
    if (layout === "right") ctx.use?.("right");
    if (mid) ctx.use?.("middle");
    const cls = `ds-ib${link ? " ds-ib-link" : ""}${layout === "left" ? " ds-left" : layout === "right" ? " ds-right" : ""}${mid ? " ds-mid" : ""}`;
    return `<div${ctx.root(cls)}>${svgIcon(slot(w, ICON_BOX, "icon"), Math.max(12, Math.min(160, Number(opt(w, ICON_BOX, "iconSize")) || 36)))}<h3>${link ? `<a${linkAttrs(link)}>${title}</a>` : title}</h3><div class="ds-t">${sanitizeRich(str(slot(w, ICON_BOX, "body")))}</div></div>`;
  },
};

export const IMAGE_BOX: WidgetDef = {
  type: "image-box", label: "Image box", group: "General", modes: PAGES, elementor: ["image-box"],
  slots: {
    image: { type: "image", label: "Picture" },
    title: { type: "text", label: "Title", default: "A card title" },
    body: { type: "richtext", label: "Text", default: "<p>What the reader gets.</p>", multiline: true },
    link: { type: "link", label: "Link" },
    linkLabel: { type: "text", label: "Link words", default: "" },
  },
  options: {
    position: { label: "Picture", type: "select", default: "top", choices: [{ value: "top", label: "Above the words" }, { value: "left", label: "On the left" }, { value: "right", label: "On the right" }], modes: WEBDOC },
    pictureWidth: { label: "Picture width beside the words (%)", type: "number", default: 40, min: 10, max: 70, modes: WEBDOC },
    card: { label: "Card look (background, border, shadow)", type: "bool", default: true, modes: WEBDOC },
  },
  parts: {
    picture: { label: "Picture", selector: "img", kind: "picture" },
    title: { label: "Title", selector: "h3", kind: "text" },
    text: { label: "Text", selector: ".ds-t", kind: "text" },
    link: { label: "Link", selector: ".ds-more", kind: "text" },
    linkHover: { label: "Link (pointer over it)", selector: ".ds-more:hover", kind: "text", modes: WEBDOC },
  },
  css: ".ds-card{display:flex;flex-direction:column;gap:.75em;background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:var(--ds-radius-lg);padding:1.25em;box-shadow:var(--ds-shadow);height:100%}.ds-card img{width:100%;height:auto;border-radius:var(--ds-radius);display:block}.ds-card h3{font-family:var(--ds-font-heading);font-weight:var(--ds-heading-weight);font-size:1.2rem;margin:0}.ds-card .ds-t{color:var(--ds-muted)}.ds-card .ds-more{margin-top:auto;color:var(--ds-action);font-weight:600;text-decoration:none}",
  extraCss: {
    side: ".ds-card:where(.ds-pl,.ds-pr){display:grid;column-gap:1.25em;row-gap:.6em;align-content:start;grid-template-rows:auto auto 1fr}.ds-card:where(.ds-pl){grid-template-columns:minmax(0,var(--ds-ibw,40%)) minmax(0,1fr)}.ds-card:where(.ds-pr){grid-template-columns:minmax(0,1fr) minmax(0,var(--ds-ibw,40%))}"
      + ".ds-card:where(.ds-pl)>:is(picture,img){grid-column:1;grid-row:1/span 3}.ds-card:where(.ds-pl)>:not(picture,img){grid-column:2}.ds-card:where(.ds-pr)>:is(picture,img){grid-column:2;grid-row:1/span 3}.ds-card:where(.ds-pr)>:not(picture,img){grid-column:1}"
      + "@media (max-width:767px){.ds-card:where(.ds-pl,.ds-pr){display:flex}}",
    plain: ".ds-card:where(.ds-plain){background:none;border:0;box-shadow:none;padding:0;border-radius:0}",
  },
  render(w, ctx) {
    const img = asImage(w.content.image);
    const link = linkOf(w.content.link);
    const more = str(w.content.linkLabel);
    const pos = String(opt(w, IMAGE_BOX, "position"));
    const side = pos === "left" || pos === "right";
    const plain = opt(w, IMAGE_BOX, "card") === false;
    if (side) {
      ctx.use?.("side");
      const pw = Number(opt(w, IMAGE_BOX, "pictureWidth"));
      if (Number.isFinite(pw) && pw !== 40) ctx.rule(`--ds-ibw:${Math.max(10, Math.min(70, pw))}%`);
    }
    if (plain) ctx.use?.("plain");
    const cls = `ds-card${side ? (pos === "left" ? " ds-pl" : " ds-pr") : ""}${plain ? " ds-plain" : ""}`;
    return `<article${ctx.root(cls)}>${img ? pictureHtml(img, ctx) : ""}<h3>${esc(str(slot(w, IMAGE_BOX, "title")))}</h3><div class="ds-t">${sanitizeRich(str(slot(w, IMAGE_BOX, "body")))}</div>${link ? `<a class="ds-more"${linkAttrs(link)}>${esc(more || "Learn more")} →</a>` : ""}</article>`;
  },
};

const NETWORKS = ["facebook", "instagram", "linkedin", "x-social", "youtube", "tiktok", "google", "website"];
/** Each network's own color (Social icons > Colors > Each network's own). */
const NETWORK_COLORS: Record<string, string> = { facebook: "#1877F2", instagram: "#E4405F", linkedin: "#0A66C2", "x-social": "#000000", youtube: "#FF0000", tiktok: "#010101", google: "#4285F4", website: "#475569" };

export const SOCIAL: WidgetDef = {
  type: "social-icons", label: "Social icons", group: "General", modes: ["website", "document", "social", "email"], elementor: ["social-icons", "ia_social_links", "share-buttons"],
  slots: {
    links: {
      type: "list", label: "Accounts",
      // The network is picked from a list with its logo (parity spec item 17).
      item: { network: { type: "network", label: "Network" }, link: { type: "link", label: "Address" } },
      default: [{ network: "facebook", link: { href: "#" } }, { network: "instagram", link: { href: "#" } }, { network: "linkedin", link: { href: "#" } }],
    },
  },
  // Elementor's Social Icons: Shape, Color (official or your own), Size, Spacing; Alignment is Style > Alignment.
  options: {
    shape: { label: "Shape", type: "select", default: "circle", choices: [{ value: "circle", label: "Circle" }, { value: "rounded", label: "Rounded" }, { value: "square", label: "Square" }], modes: WEBDOC },
    colors: { label: "Colors", type: "select", default: "brand", choices: [{ value: "brand", label: "Your brand color" }, { value: "official", label: "Each network's own" }], modes: WEBDOC },
    size: { label: "Size (px, 0 = as the theme)", type: "number", default: 0, min: 0, max: 120, modes: WEBDOC },
    iconSize: { label: "Icon size (px)", type: "number", default: 18, min: 8, max: 80, modes: WEBDOC },
    gap: { label: "Space between (px, 0 = as the theme)", type: "number", default: 0, min: 0, max: 80, modes: WEBDOC },
  },
  parts: {
    icons: { label: "Icons", selector: "a", kind: "box", modes: WEBDOC },
    iconsHover: { label: "Icons (pointer over one)", selector: "a:hover", kind: "box", modes: WEBDOC },
  },
  css: ".ds-soc{display:flex;gap:.6em;list-style:none;margin:0;padding:0}:where(.ds-col,.ds-box)>.ds-soc{width:fit-content;max-width:100%}.ds-soc a{display:inline-flex;width:2.4em;height:2.4em;align-items:center;justify-content:center;border-radius:50%;background:var(--ds-action);color:var(--ds-on-action)}",
  extraCss: {
    shape: ".ds-soc:where(.ds-sh) a{border-radius:var(--ds-soc-r)}",
    size: ".ds-soc:where(.ds-sz) a{width:var(--ds-soc-s);height:var(--ds-soc-s)}",
    gap: ".ds-soc:where(.ds-sg){gap:var(--ds-soc-g)}",
    official: NETWORKS.map((n) => `.ds-soc:where(.ds-official) a:where(.ds-n-${n}){background:${NETWORK_COLORS[n]};color:#fff}`).join(""),
  },
  render(w, ctx) {
    const shape = String(opt(w, SOCIAL, "shape"));
    const official = opt(w, SOCIAL, "colors") === "official";
    const size = Math.max(0, Math.min(120, Number(opt(w, SOCIAL, "size")) || 0));
    const gap = Math.max(0, Math.min(80, Number(opt(w, SOCIAL, "gap")) || 0));
    const iconPx = Math.max(8, Math.min(80, Number(opt(w, SOCIAL, "iconSize")) || 18));
    const vars: string[] = [];
    const cls = ["ds-soc"];
    if (shape === "rounded" || shape === "square") { ctx.use?.("shape"); cls.push("ds-sh"); vars.push(`--ds-soc-r:${shape === "square" ? "0" : "var(--ds-radius)"}`); }
    if (size) { ctx.use?.("size"); cls.push("ds-sz"); vars.push(`--ds-soc-s:${size}px`); }
    if (gap) { ctx.use?.("gap"); cls.push("ds-sg"); vars.push(`--ds-soc-g:${gap}px`); }
    if (official) { ctx.use?.("official"); cls.push("ds-official"); }
    if (vars.length) ctx.rule(vars.join(";"));
    const items = list(slot(w, SOCIAL, "links")).map((r) => {
      const net = NETWORKS.includes(str(r.network)) ? str(r.network) : "website";
      const link = linkOf(r.link) ?? { href: "#" };
      const label = net === "x-social" ? "X" : net[0].toUpperCase() + net.slice(1);
      return `<li><a${official ? ` class="ds-n-${net}"` : ""}${linkAttrs({ ...link, newTab: true })} aria-label="${esc(label)}">${svgIcon(net, iconPx)}</a></li>`;
    }).join("");
    return `<ul${ctx.root(cls.join(" "))}>${items}</ul>`;
  },
};

export const TESTIMONIAL: WidgetDef = {
  type: "testimonial", label: "Testimonial", group: "General", modes: PAGES, elementor: ["testimonial", "blockquote", "reviews", "ia_reviews"],
  // A new one is never a made-up review (20 Nov 2026, D-STUDIO-WIDGET-FAKE-REVIEW-DEFAULTS; Brandon 6 Nov 2026: "we are
  // not going to make up fake reviews"): the same placeholder as the page templates (samples/siteStarts.ts realReview),
  // asking for a real review in the customer's own words, and no stars until a real rating is typed in.
  slots: {
    quote: { type: "text", label: "What they said", default: "Paste a real review here, in your customer's own words.", multiline: true },
    name: { type: "text", label: "Name", default: "Your customer's name" },
    role: { type: "text", label: "Who they are", default: "Where they left it (Google, Facebook)" },
    photo: { type: "image", label: "Photo" },
    stars: { type: "number", label: "Stars (0–5)", default: 0 },
  },
  // Elementor's Testimonial: Alignment and Image position, then Style per part.
  options: {
    align: { label: "Alignment", type: "select", default: "left", choices: [{ value: "left", label: "Left" }, { value: "center", label: "Center" }, { value: "right", label: "Right" }], modes: WEBDOC },
    photoPos: { label: "Photo", type: "select", default: "aside", choices: [{ value: "aside", label: "Beside the name" }, { value: "top", label: "Above the name" }], modes: WEBDOC },
  },
  parts: {
    stars: { label: "Stars", selector: ".ds-stars", kind: "text" },
    quote: { label: "Quote", selector: "blockquote", kind: "text" },
    photo: { label: "Photo", selector: "figcaption img", kind: "picture" },
    name: { label: "Name", selector: "figcaption b", kind: "text" },
    details: { label: "Who they are", selector: "figcaption", kind: "text" },
  },
  css: ".ds-quote{margin:0;display:grid;gap:.8em}.ds-quote blockquote{margin:0;font-size:1.15rem;line-height:1.55}.ds-quote figcaption{display:flex;align-items:center;gap:.75em;color:var(--ds-muted)}.ds-quote figcaption img{width:48px;height:48px;border-radius:50%;object-fit:cover}.ds-quote b{color:var(--ds-text)}.ds-stars{color:#e8a317;letter-spacing:.1em}",
  extraCss: {
    center: ".ds-quote:where(.ds-qc){text-align:center;justify-items:center}.ds-quote:where(.ds-qc) figcaption{justify-content:center}",
    right: ".ds-quote:where(.ds-qr){text-align:right;justify-items:end}.ds-quote:where(.ds-qr) figcaption{justify-content:flex-end}",
    top: ".ds-quote:where(.ds-qt) figcaption{flex-direction:column;align-items:flex-start}.ds-quote:where(.ds-qt.ds-qc) figcaption{align-items:center}.ds-quote:where(.ds-qt.ds-qr) figcaption{align-items:flex-end}",
  },
  render(w, ctx) {
    const photo = asImage(w.content.photo);
    const stars = Math.max(0, Math.min(5, Math.round(Number(slot(w, TESTIMONIAL, "stars")) || 0)));
    const role = str(w.content.role);
    const align = String(opt(w, TESTIMONIAL, "align"));
    const top = opt(w, TESTIMONIAL, "photoPos") === "top";
    if (align === "center" || align === "right") ctx.use?.(align);
    if (top) ctx.use?.("top");
    const cls = `ds-quote${align === "center" ? " ds-qc" : align === "right" ? " ds-qr" : ""}${top ? " ds-qt" : ""}`;
    return `<figure${ctx.root(cls)}>${stars ? `<div class="ds-stars" role="img" aria-label="${stars} out of 5 stars">${"★".repeat(stars)}</div>` : ""}<blockquote>${esc(str(slot(w, TESTIMONIAL, "quote")))}</blockquote><figcaption>${photo ? pictureHtml({ ...photo, width: photo.width ?? 48, height: photo.height ?? 48 }, ctx, { noLcp: true }) : ""}<span><b>${esc(str(slot(w, TESTIMONIAL, "name")))}</b>${role ? `<br>${esc(role)}` : ""}</span></figcaption></figure>`;
  },
};

export const COUNTER: WidgetDef = {
  type: "counter", label: "Number", group: "General", modes: PAGES, elementor: ["counter"],
  hint: "A big number with a label. Count up as it comes into view adds a tiny script on a website.",
  // Elementor's Counter (parity spec item 28): words before and after the number, and counting up.
  slots: {
    value: { type: "text", label: "Number", default: "6" },
    label: { type: "text", label: "What it counts", default: "Things we do" },
    prefix: { type: "text", label: "Before the number (for example $)", default: "" },
    suffix: { type: "text", label: "After the number (for example + or %)", default: "" },
  },
  options: { countUp: { label: "Count up as it comes into view", type: "bool", default: false, modes: ["website"] } },
  parts: { number: { label: "Number", selector: "b", kind: "text" }, label: { label: "Label", selector: "span", kind: "text" } },
  css: ".ds-num{display:grid;gap:.2em}.ds-num b{font-family:var(--ds-font-heading);font-size:clamp(2rem,4vw,3rem);font-weight:var(--ds-heading-weight);line-height:1;color:var(--ds-action)}.ds-num span{color:var(--ds-muted)}",
  extraJs: {
    count: {
      id: "counter",
      code: `if("IntersectionObserver"in window&&!matchMedia("(prefers-reduced-motion:reduce)").matches)document.querySelectorAll(".ds-num[data-count] b").forEach(function(b){
var full=b.textContent,m=/^(\\D*)([\\d,.]+)(.*)$/.exec(full);if(!m)return;var end=parseFloat(m[2].replace(/,/g,""));if(!isFinite(end))return;
var dec=(m[2].split(".")[1]||"").length,comma=m[2].indexOf(",")>=0;
function show(v){var t=v.toFixed(dec);if(comma)t=t.replace(/\\B(?=(\\d{3})+(?!\\d))/g,",");b.textContent=m[1]+t+m[3];}
var io=new IntersectionObserver(function(es){if(!es[0].isIntersecting)return;io.disconnect();var t0=performance.now();
(function step(t){var k=Math.min(1,(t-t0)/1500);show(end*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(step);else b.textContent=full;})(t0);});
show(0);io.observe(b);
});`,
    },
  },
  render(w, ctx) {
    const prefix = str(w.content.prefix);
    const suffix = str(w.content.suffix);
    // Count up (website): the words stay the real number for search engines and where scripts do not run.
    const count = ctx.mode === "website" && opt(w, COUNTER, "countUp") === true;
    if (count) ctx.use?.("count");
    return `<div${ctx.root("ds-num")}${count ? " data-count" : ""}><b>${esc(prefix + str(slot(w, COUNTER, "value")) + suffix)}</b><span>${esc(str(slot(w, COUNTER, "label")))}</span></div>`;
  },
};

export const RATING: WidgetDef = {
  type: "rating", label: "Star rating", group: "General", modes: PAGES, elementor: ["rating", "star-rating"],
  // No rating nobody gave (20 Nov 2026, D-STUDIO-WIDGET-FAKE-REVIEW-DEFAULTS): a new one has no stars filled in and asks for the real one.
  slots: { value: { type: "number", label: "Stars", default: 0 }, label: { type: "text", label: "Words beside it", default: "Your real rating and where it is from (Google, Facebook)" } },
  css: ".ds-rate{display:inline-flex;gap:.5em;align-items:center}:where(.ds-col,.ds-box)>.ds-rate{width:fit-content}",
  render(w, ctx) {
    const v = Math.max(0, Math.min(5, Number(slot(w, RATING, "value")) || 0));
    const full = Math.round(v);
    const label = str(w.content.label);
    return `<div${ctx.root("ds-rate")}><span class="ds-stars" role="img" aria-label="${v} out of 5 stars">${"★".repeat(full)}${"☆".repeat(5 - full)}</span>${label ? `<span>${esc(label)}</span>` : ""}</div>`;
  },
};

export const PRICE_TABLE: WidgetDef = {
  type: "price-table", label: "Price table", group: "General", modes: ["website", "document", "email"], elementor: ["price-table", "price-list", "ia_product_cards"],
  cssNeeds: ["button"],
  slots: {
    name: { type: "text", label: "Plan name", default: "Standard" },
    subtitle: { type: "text", label: "Line under the name", default: "" },
    price: { type: "text", label: "Price", default: "$99" },
    was: { type: "text", label: "Was (crossed out, for a sale)", default: "" },
    period: { type: "text", label: "Per", default: "per month" },
    features: { type: "list", label: "What is included", item: { text: { type: "text", label: "Line" } }, default: [{ text: "Everything you need" }, { text: "Friendly support" }] },
    button: { type: "text", label: "Button words", default: "Choose" },
    link: { type: "link", label: "Button link", default: { href: "#" } },
    note: { type: "text", label: "Line under the button", default: "" },
    ribbon: { type: "text", label: "Ribbon", default: "" },
    // Monthly or yearly (15 Nov 2026, getida.ai Pricing): a Plan calculator's switch on the page shows these in place
    // of Price and Per, and the button follows Button link, yearly. Empty = the card has one price (as before).
    yearPrice: { type: "text", label: "Price on Yearly (a month)", default: "", heading: "Monthly or yearly", help: "Shown when a Plan calculator's Monthly/Yearly switch on this page is on Yearly. Leave empty for one price." },
    yearPeriod: { type: "text", label: "Per, on Yearly", default: "" },
    yearLink: { type: "link", label: "Button link, on Yearly" },
  },
  // Elementor's Price Table Style tab: Header, Pricing, Features, Footer, Ribbon.
  parts: {
    name: { label: "Plan name", selector: "h3", kind: "text" },
    subtitle: { label: "Line under the name", selector: ".ds-sub", kind: "text" },
    price: { label: "Price", selector: ".ds-amt", kind: "text" },
    was: { label: "Was price", selector: ".ds-was", kind: "text" },
    period: { label: "Per", selector: ".ds-amt small", kind: "text" },
    features: { label: "What is included", selector: "ul", kind: "text" },
    checks: { label: "Check marks", selector: "li::before", kind: "text" },
    button: { label: "Button", selector: ".ds-btn", kind: "box" },
    buttonHover: { label: "Button (pointer over it)", selector: ".ds-btn:hover", kind: "box" },
    note: { label: "Line under the button", selector: ".ds-note", kind: "text" },
    ribbon: { label: "Ribbon", selector: ".ds-ribbon", kind: "box" },
  },
  css: ".ds-price{position:relative;display:flex;flex-direction:column;gap:1em;padding:1.75em;border:1px solid var(--ds-border);border-radius:var(--ds-radius-lg);background:var(--ds-surface);height:100%}.ds-price h3{margin:0;font-family:var(--ds-font-heading);font-size:1.15rem}.ds-price .ds-amt{font-size:2.4rem;font-weight:800;line-height:1}.ds-price .ds-amt small{font-size:.9rem;font-weight:400;color:var(--ds-muted);margin-left:.3em}.ds-price ul{list-style:none;margin:0;padding:0;display:grid;gap:.45em}.ds-price li::before{content:'✓';color:var(--ds-action);margin-right:.5em}.ds-price .ds-btn{margin-top:auto;justify-content:center}.ds-ribbon{position:absolute;top:-.8em;right:1em;background:var(--ds-accent);color:#fff;font-size:.75rem;font-weight:700;padding:.25em .7em;border-radius:999px}",
  extraCss: {
    sub: ".ds-price .ds-sub{margin:-.6em 0 0;color:var(--ds-muted)}",
    was: ".ds-price .ds-was{font-size:.5em;font-weight:500;color:var(--ds-muted);margin-right:.35em;vertical-align:.35em}",
    note: ".ds-price .ds-note{margin:-.4em 0 0;font-size:.85rem;color:var(--ds-muted);text-align:center}",
    // Both prices hold the same spot (no layout shift when the switch flips); the hidden one is out of the reading order.
    year: ".ds-price .ds-amt:where(.ds-cy){display:grid}.ds-price .ds-cy>span{grid-area:1/1}.ds-price .ds-cy .ds-py{visibility:hidden}html[data-ds-cycle=year] .ds-price .ds-cy .ds-pm{visibility:hidden}html[data-ds-cycle=year] .ds-price .ds-cy .ds-py{visibility:visible}",
  },
  render(w, ctx) {
    const link = linkOf(slot(w, PRICE_TABLE, "link")) ?? { href: "#" };
    const ribbon = str(w.content.ribbon);
    const sub = str(w.content.subtitle);
    const was = str(w.content.was);
    const note = str(w.content.note);
    if (sub) ctx.use?.("sub");
    if (was) ctx.use?.("was");
    if (note) ctx.use?.("note");
    const feats = list(slot(w, PRICE_TABLE, "features")).map((f) => `<li>${esc(str(f.text))}</li>`).join("");
    const btn = str(slot(w, PRICE_TABLE, "button"));
    const yp = str(w.content.yearPrice);
    const one = `${was ? `<s class="ds-was">${esc(was)}</s>` : ""}${esc(str(slot(w, PRICE_TABLE, "price")))}<small>${esc(str(slot(w, PRICE_TABLE, "period")))}</small>`;
    let amt = `<div class="ds-amt">${one}</div>`;
    let yAttr = "";
    if (yp) {
      // Monthly or yearly: both prices drawn, the switch shows one (a Plan calculator's script).
      ctx.use?.("year");
      amt = `<div class="ds-amt ds-cy"><span class="ds-pm">${one}</span><span class="ds-py">${esc(yp)}<small>${esc(str(w.content.yearPeriod))}</small></span></div>`;
      const yl = linkOf(w.content.yearLink);
      if (yl) yAttr = ` data-ds-yhref="${esc(safeHref(yl.href))}"`;
    }
    return `<div${ctx.root("ds-price")}>${ribbon ? `<span class="ds-ribbon">${esc(ribbon)}</span>` : ""}<h3>${esc(str(slot(w, PRICE_TABLE, "name")))}</h3>${sub ? `<p class="ds-sub">${esc(sub)}</p>` : ""}${amt}<ul>${feats}</ul>${btn ? `<a class="ds-btn"${linkAttrs(link)}${yAttr}>${esc(btn)}</a>` : ""}${note ? `<p class="ds-note">${esc(note)}</p>` : ""}</div>`;
  },
};

/** Plain words of an answer, for the FAQ markup search engines read. */
function plainWords(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
}

/** JSON for inside a <script> block: no tag can close it early. */
export function jsonForScript(v: unknown): string {
  return JSON.stringify(v).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

export const ACCORDION: WidgetDef = {
  type: "accordion", label: "Accordion", group: "General", modes: WEB, elementor: ["accordion", "nested-accordion"],
  hint: "Questions that open, one at a time. Built on the browser's own <details>: no script.",
  slots: {
    items: {
      type: "list", label: "Questions",
      item: { title: { type: "text", label: "Question" }, body: { type: "richtext", label: "Answer", multiline: true } },
      default: [{ title: "How long does it take?", body: "<p>Most jobs are done in a week.</p>" }, { title: "Do you offer a guarantee?", body: "<p>Yes, on every job.</p>" }],
    },
  },
  // Elementor's Accordion and Toggle: one open at a time (or many), the first one open, the icon and its side, FAQ markup.
  options: {
    oneOpen: { label: "One open at a time (opening one closes the others)", type: "bool", default: false, initial: true },
    openFirst: { label: "The first one starts open", type: "bool", default: false },
    icon: { label: "Icon", type: "select", default: "plus", choices: [{ value: "plus", label: "Plus and minus" }, { value: "chevron", label: "Arrow" }, { value: "none", label: "None" }] },
    iconSide: { label: "Icon side", type: "select", default: "right", choices: [{ value: "right", label: "Right" }, { value: "left", label: "Left" }] },
    faq: { label: "Mark these as questions and answers for search engines (FAQ)", type: "bool", default: false },
  },
  // Elementor's Accordion Style tab: Accordion (border), Title (background, color, open color), Icon (color, open color), Content.
  parts: {
    item: { label: "Each question", selector: "details", kind: "box" },
    title: { label: "Title", selector: "summary", kind: "box" },
    titleOpen: { label: "Title (open)", selector: "details[open]>summary", kind: "box" },
    icon: { label: "Icon", selector: "summary::after", kind: "text" },
    iconOpen: { label: "Icon (open)", selector: "details[open]>summary::after", kind: "text" },
    content: { label: "Content", selector: ".ds-t", kind: "box" },
  },
  css: ".ds-acc{display:grid;gap:.5em}.ds-acc details{border:1px solid var(--ds-border);border-radius:var(--ds-radius);background:var(--ds-surface)}.ds-acc summary{cursor:pointer;padding:1em 1.2em;font-weight:600;list-style:none;display:flex;justify-content:space-between;gap:1em}.ds-acc summary::-webkit-details-marker{display:none}.ds-acc summary::after{content:'+';color:var(--ds-action);font-size:1.3em;line-height:1}.ds-acc details[open] summary::after{content:'–'}.ds-acc .ds-t{padding:0 1.2em 1em}",
  extraCss: {
    chevron: ".ds-acc:where(.ds-chev) summary::after{content:'';flex:none;width:.5em;height:.5em;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg);margin:.25em .2em 0;transition:transform .2s}.ds-acc:where(.ds-chev) details[open] summary::after{content:'';transform:rotate(-135deg);margin-top:.5em}@media (prefers-reduced-motion:reduce){.ds-acc:where(.ds-chev) summary::after{transition:none}}",
    none: ".ds-acc:where(.ds-noic) summary::after{display:none}",
    left: ".ds-acc:where(.ds-icl) summary{flex-direction:row-reverse;justify-content:flex-end}",
  },
  render(w, ctx) {
    const rows = list(slot(w, ACCORDION, "items"));
    const one = opt(w, ACCORDION, "oneOpen") === true;
    const first = opt(w, ACCORDION, "openFirst") === true;
    const icon = String(opt(w, ACCORDION, "icon"));
    const left = opt(w, ACCORDION, "iconSide") === "left";
    const cls = ["ds-acc"];
    if (icon === "chevron") { ctx.use?.("chevron"); cls.push("ds-chev"); }
    if (icon === "none") { ctx.use?.("none"); cls.push("ds-noic"); }
    if (left && icon !== "none") { ctx.use?.("left"); cls.push("ds-icl"); }
    // The browser's own exclusive accordion: details that share a name close each other (no script).
    const name = one ? ` name="acc-${w.id}"` : "";
    const items = rows.map((r, i) => `<details${name}${first && i === 0 ? " open" : ""}><summary>${esc(str(r.title))}</summary><div class="ds-t">${sanitizeRich(str(r.body))}</div></details>`).join("");
    const faq = opt(w, ACCORDION, "faq") === true && rows.length
      ? `<script type="application/ld+json">${jsonForScript({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: rows.filter((r) => str(r.title)).map((r) => ({ "@type": "Question", name: str(r.title), acceptedAnswer: { "@type": "Answer", text: plainWords(sanitizeRich(str(r.body))) } })) })}</script>`
      : "";
    return `<div${ctx.root(cls.join(" "))}>${items}${faq}</div>`;
  },
};

/**
 * Elementor's Toggle (parity spec item 28, 5.8): the Accordion's questions,
 * any number open at once. Same look, parts and options, without One open at
 * a time.
 */
export const TOGGLE: WidgetDef = {
  ...ACCORDION,
  type: "toggle", label: "Toggle", elementor: ["toggle"],
  hint: "Questions that open, as many at once as the reader likes. Built on the browser's own <details>: no script.",
  options: Object.fromEntries(Object.entries(ACCORDION.options!).filter(([k]) => k !== "oneOpen")),
  render(w, ctx) {
    // Never one at a time: the Accordion's own drawing with that option off.
    return ACCORDION.render({ ...w, options: { ...(w.options ?? {}), oneOpen: false } }, ctx);
  },
};

export const TABS: WidgetDef = {
  type: "tabs", label: "Tabs", group: "General", modes: WEB, elementor: ["tabs", "nested-tabs"],
  hint: "Tabs whose panels hold widgets: each tab is a Container. Click a tab title on the page to show it, then drop widgets into it.",
  slots: {
    items: {
      type: "list", label: "Tabs",
      item: { title: { type: "text", label: "Tab" }, body: { type: "richtext", label: "Panel", multiline: true } },
      default: [{ title: "Homes", body: "<p>For homeowners.</p>" }, { title: "Businesses", body: "<p>For businesses.</p>" }],
    },
  },
  // Elementor's Tabs: the titles above or beside, and where they line up.
  options: {
    layout: { label: "Tab titles", type: "select", default: "top", choices: [{ value: "top", label: "Above the panel" }, { value: "side", label: "Beside the panel (on a phone, above)" }] },
    align: { label: "Line up the titles", type: "select", default: "start", choices: [{ value: "start", label: "Start" }, { value: "center", label: "Center" }, { value: "end", label: "End" }, { value: "stretch", label: "Fill the row" }] },
  },
  // Elementor's Tabs Style tab: Tabs (border, background), Title (color, active color, typography), Content.
  parts: {
    tablist: { label: "Row of titles", selector: "[role=tablist]", kind: "box" },
    tab: { label: "Titles", selector: "[role=tab]", kind: "box" },
    tabHover: { label: "Title (pointer over it)", selector: "[role=tab]:hover", kind: "box" },
    tabActive: { label: "Title (selected)", selector: "[role=tab][aria-selected=true]", kind: "box" },
    panel: { label: "Content", selector: "[role=tabpanel]", kind: "box" },
  },
  css: ".ds-tabs [role=tablist]{display:flex;gap:.25em;border-bottom:1px solid var(--ds-border);margin-bottom:1em;flex-wrap:wrap}.ds-tabs [role=tab]{border:0;background:none;padding:.7em 1em;font:inherit;font-weight:600;color:var(--ds-muted);cursor:pointer;border-bottom:3px solid transparent}.ds-tabs [role=tab][aria-selected=true]{color:var(--ds-text);border-color:var(--ds-action)}.ds-tabs.ds-js [role=tabpanel][hidden]{display:none}.ds-tabs:not(.ds-js) [role=tablist]{display:none}",
  extraCss: {
    center: ".ds-tabs:where(.ds-tj-center) [role=tablist]{justify-content:center}",
    end: ".ds-tabs:where(.ds-tj-end) [role=tablist]{justify-content:flex-end}",
    stretch: ".ds-tabs:where(.ds-tj-stretch) [role=tab]{flex:1 1 0}",
    side: "@media (min-width:768px){.ds-tabs:where(.ds-side.ds-js){display:grid;grid-template-columns:minmax(10em,25%) minmax(0,1fr);gap:1.5em;align-items:start}.ds-tabs:where(.ds-side) [role=tablist]{flex-direction:column;flex-wrap:nowrap;border-bottom:0;border-right:1px solid var(--ds-border);margin:0}.ds-tabs:where(.ds-side) [role=tab]{text-align:left;border-bottom:0;border-right:3px solid transparent}.ds-tabs:where(.ds-side) [role=tab][aria-selected=true]{border-right-color:var(--ds-action)}}",
  },
  js: {
    id: "tabs",
    code: `document.querySelectorAll(".ds-tabs").forEach(function(t){
t.classList.add("ds-js");
var own=function(s){return [].filter.call(t.querySelectorAll(s),function(x){return x.closest(".ds-tabs")===t;});};
var tabs=own("[role=tab]"),panels=own("[role=tabpanel]");
tabs.forEach(function(b,i){b.addEventListener("click",function(){
tabs.forEach(function(x,j){x.setAttribute("aria-selected",j===i?"true":"false");x.tabIndex=j===i?0:-1;panels[j].hidden=j!==i;});
});});
var go=function(){var id=location.hash.slice(1),h=id&&document.getElementById(decodeURIComponent(id));if(!h)return;panels.forEach(function(p,j){if(p.hidden&&p.contains(h)&&tabs[j]){tabs[j].click();h.scrollIntoView();}});};
go();window.addEventListener("hashchange",go);
});`,
  },
  render(w, ctx) {
    const rows = list(slot(w, TABS, "items"));
    const align = String(opt(w, TABS, "align"));
    const side = opt(w, TABS, "layout") === "side";
    const cls = ["ds-tabs"];
    if (align === "center" || align === "end" || align === "stretch") { ctx.use?.(align); cls.push(`ds-tj-${align}`); }
    if (side) { ctx.use?.("side"); cls.push("ds-side"); }
    const tabs = rows.map((r, i) => `<button role="tab" id="${w.id}-t${i}" aria-controls="${w.id}-p${i}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ""}>${esc(str(r.title))}</button>`).join("");
    // Tabs that hold widgets (G10): each panel is its Container, drawn by the compiler like any other.
    const widgets = holdsWidgets(w);
    const panels = rows.map((r, i) => {
      const inner = widgets ? (() => { const p = panelFor(w, i); return p ? ctx.renderChildren([p]) : ""; })() : sanitizeRich(str(r.body));
      return `<div role="tabpanel" id="${w.id}-p${i}" aria-labelledby="${w.id}-t${i}" class="ds-t"${i ? " hidden" : ""}>${inner}</div>`;
    }).join("");
    return `<div${ctx.root(cls.join(" "))}${side ? ' aria-orientation="vertical"' : ""}><div role="tablist">${tabs}</div>${panels}</div>`;
  },
};

const GAL_RATIOS = new Set(["4/3", "3/2", "16/9", "3/4", "auto"]);
/** The picture-on-click view without a script (shared by Gallery; the Image widget has its own copy). */
const LIGHTBOX_CSS = "{display:none;position:fixed;inset:0;z-index:999;background:rgba(0,0,0,.86);place-items:center;padding:2rem}";

export const GALLERY: WidgetDef = {
  type: "gallery", label: "Gallery", group: "Media", modes: ["website", "document", "designhub"], elementor: ["image-gallery", "gallery", "basic-gallery"],
  slots: { images: { type: "list", label: "Pictures", item: { image: { type: "image", label: "Picture" }, caption: { type: "text", label: "Caption" } }, default: [] } },
  // Elementor's Basic Gallery: Columns, the pictures' shape, Spacing, Caption, Link to a large view.
  options: {
    columns: { label: "Columns", type: "number", default: 3, min: 1, max: 10 },
    phoneColumns: { label: "Columns on a phone", type: "number", default: 2, min: 1, max: 4, modes: WEBDOC },
    ratio: { label: "Shape", type: "select", default: "1/1", choices: [{ value: "1/1", label: "Square (1:1)" }, { value: "4/3", label: "4:3" }, { value: "3/2", label: "3:2" }, { value: "16/9", label: "Wide (16:9)" }, { value: "3/4", label: "Tall (3:4)" }, { value: "auto", label: "As each picture is" }], modes: WEBDOC },
    gap: { label: "Space between (px)", type: "number", default: 12, min: 0, max: 80, modes: WEBDOC },
    captions: { label: "Show captions", type: "bool", default: false, modes: WEBDOC },
    lightbox: { label: "Click a picture to see it large", type: "bool", default: false, modes: WEBDOC },
  },
  parts: {
    picture: { label: "Pictures", selector: "img", kind: "picture" },
    pictureHover: { label: "Pictures (pointer over one)", selector: "img:hover", kind: "picture", modes: WEBDOC },
    caption: { label: "Captions", selector: "figcaption", kind: "text", modes: WEBDOC },
  },
  css: ".ds-gal{display:grid;grid-template-columns:repeat(var(--ds-gal-cols,3),minmax(0,1fr));gap:.75em}.ds-gal img{width:100%;height:100%;object-fit:cover;aspect-ratio:1;border-radius:var(--ds-radius);display:block}@media (max-width:767px){.ds-gal{grid-template-columns:repeat(2,minmax(0,1fr))}}",
  extraCss: {
    ratio: ".ds-gal:where(.ds-gr) img{aspect-ratio:var(--ds-gal-r);height:auto}",
    gap: ".ds-gal:where(.ds-gg){gap:var(--ds-gal-g)}",
    phone: "@media (max-width:767px){.ds-gal:where(.ds-gp){grid-template-columns:repeat(var(--ds-gal-pc),minmax(0,1fr))}}",
    captions: ".ds-gal figure{margin:0;display:grid;gap:.4em;align-content:start}.ds-gal figure img{height:auto}.ds-gal figcaption{font-size:.875rem;color:var(--ds-muted)}",
    lightbox: `.ds-gal .ds-lb${LIGHTBOX_CSS}.ds-gal .ds-lb:target{display:grid}.ds-gal .ds-lb img{width:auto;height:auto;max-width:100%;max-height:88vh;aspect-ratio:auto;object-fit:contain;border-radius:0}.ds-gal .ds-lbx,.ds-gal .ds-lbp,.ds-gal .ds-lbn{position:absolute;color:#fff;font-size:2rem;line-height:1;text-decoration:none;padding:.25em .4em}.ds-gal .ds-lbx{top:.75rem;right:1rem}.ds-gal .ds-lbp{left:.5rem;top:50%}.ds-gal .ds-lbn{right:.5rem;top:50%}`,
  },
  render(w, ctx) {
    const cols = Math.max(1, Math.min(10, Number(opt(w, GALLERY, "columns")) || 3));
    const phone = Math.max(1, Math.min(4, Number(opt(w, GALLERY, "phoneColumns")) || 2));
    const ratio = String(opt(w, GALLERY, "ratio"));
    const gapRaw = Number(opt(w, GALLERY, "gap"));
    const gap = Number.isFinite(gapRaw) ? Math.max(0, Math.min(80, gapRaw)) : 12;
    const caps = opt(w, GALLERY, "captions") === true;
    const lb = opt(w, GALLERY, "lightbox") === true;
    const vars: string[] = [];
    const cls = ["ds-gal"];
    if (cols !== 3) vars.push(`--ds-gal-cols:${cols}`);
    if (GAL_RATIOS.has(ratio)) { ctx.use?.("ratio"); cls.push("ds-gr"); vars.push(`--ds-gal-r:${ratio}`); }
    if (gap !== 12) { ctx.use?.("gap"); cls.push("ds-gg"); vars.push(`--ds-gal-g:${gap}px`); }
    if (phone !== 2) { ctx.use?.("phone"); cls.push("ds-gp"); vars.push(`--ds-gal-pc:${phone}`); }
    if (caps) ctx.use?.("captions");
    if (lb) ctx.use?.("lightbox");
    if (vars.length) ctx.rule(vars.join(";"));
    const share = ctx.colShare;
    const rows = list(slot(w, GALLERY, "images")).map((r) => ({ img: asImage(r.image), caption: str(r.caption) })).filter((r): r is { img: NonNullable<ReturnType<typeof asImage>>; caption: string } => !!r.img);
    const n = rows.length;
    const inner = rows.map((r, i) => {
      let pic = pictureHtml(r.img, { ...ctx, colShare: share / cols });
      if (lb) pic = `<a href="#lb-${w.id}-${i + 1}" aria-label="See the picture large">${pic}</a>`;
      return caps ? `<figure>${pic}${r.caption ? `<figcaption>${esc(r.caption)}</figcaption>` : ""}</figure>` : pic;
    }).join("");
    // One large view per picture, with the one before and after (CSS only: :target).
    const big = lb ? rows.map((r, i) => {
      const src = r.img.sizes?.length ? r.img.sizes[r.img.sizes.length - 1].src : r.img.src;
      const prev = n > 1 ? `<a class="ds-lbp" href="#lb-${w.id}-${((i - 1 + n) % n) + 1}" aria-label="The picture before">&lsaquo;</a><a class="ds-lbn" href="#lb-${w.id}-${((i + 1) % n) + 1}" aria-label="The next picture">&rsaquo;</a>` : "";
      return `<div class="ds-lb" id="lb-${w.id}-${i + 1}" role="dialog" aria-label="${esc(r.img.alt || "Picture")}"><a class="ds-lbx" href="#_" aria-label="Close">&times;</a>${prev}<img src="${esc(src)}" alt="${esc(r.img.alt ?? "")}" loading="lazy"></div>`;
    }).join("") : "";
    return `<div${ctx.root(cls.join(" "))}>${inner}${big}</div>`;
  },
};

export const CAROUSEL: WidgetDef = {
  type: "carousel", label: "Carousel", group: "Media", modes: WEB, elementor: ["image-carousel", "slides", "media-carousel", "testimonial-carousel", "nested-carousel"],
  hint: "Swipe and scroll, built with CSS scroll-snap. Arrows, dots and turning by itself add a small script. Each slide can hold a picture and words, or any widgets.",
  slots: {
    slides: {
      type: "list", label: "Slides",
      item: { image: { type: "image", label: "Picture" }, title: { type: "text", label: "Title" }, body: { type: "text", label: "Text" } },
      default: [],
    },
  },
  // Elementor's Image Carousel: slides in view, arrows, dots, turning by itself, spacing.
  options: {
    perView: { label: "Slides in view", type: "number", default: 3, min: 1, max: 5 },
    arrows: { label: "Arrows", type: "bool", default: false },
    dots: { label: "Dots", type: "bool", default: false },
    autoplay: { label: "Turn by itself every (seconds, 0 = never)", type: "number", default: 0, min: 0, max: 30 },
    gap: { label: "Space between slides (px)", type: "number", default: 16, min: 0, max: 80 },
  },
  parts: {
    picture: { label: "Pictures", selector: "img", kind: "picture" },
    title: { label: "Titles", selector: "h3", kind: "text" },
    text: { label: "Text", selector: "li>p", kind: "text" },
    arrows: { label: "Arrows", selector: ".ds-car-nav", kind: "box" },
    dots: { label: "Dots", selector: ".ds-car-dots a", kind: "box" },
    dotActive: { label: "Dot (the slide in view)", selector: ".ds-car-dots a[aria-current]", kind: "box" },
  },
  css: ".ds-car{display:grid;grid-auto-flow:column;grid-auto-columns:calc((100% - (var(--ds-car-n,3) - 1)*1em)/var(--ds-car-n,3));gap:1em;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:thin;padding-bottom:.5em;list-style:none;margin:0;padding-left:0}.ds-car>li{scroll-snap-align:start}.ds-car img{width:100%;height:auto;border-radius:var(--ds-radius);display:block}.ds-car h3{margin:.6em 0 .2em;font-size:1.05rem}@media (max-width:767px){.ds-car{grid-auto-columns:85%}}",
  extraCss: {
    gap: ".ds-car:where(.ds-cg){gap:var(--ds-car-g);grid-auto-columns:calc((100% - (var(--ds-car-n,3) - 1)*var(--ds-car-g))/var(--ds-car-n,3))}@media (max-width:767px){.ds-car:where(.ds-cg){grid-auto-columns:85%}}",
    nav: ".ds-carw{position:relative}.ds-carw .ds-car{scrollbar-width:none}.ds-carw:not(.ds-js) .ds-car-nav,.ds-carw:not(.ds-js) .ds-car-dots{display:none}"
      + ".ds-car-nav{position:absolute;top:40%;transform:translateY(-50%);width:2.5em;height:2.5em;border-radius:50%;border:0;background:var(--ds-surface);color:var(--ds-text);box-shadow:0 2px 10px rgba(0,0,0,.18);font:inherit;font-size:1.1rem;line-height:1;cursor:pointer;display:grid;place-items:center;z-index:2}.ds-car-prev{left:.4em}.ds-car-next{right:.4em}"
      + ".ds-car-dots{display:flex;justify-content:center;gap:.5em;list-style:none;margin:.75em 0 0;padding:0}.ds-car-dots a{display:block;width:.65em;height:.65em;border-radius:50%;background:var(--ds-border)}.ds-car-dots a[aria-current]{background:var(--ds-action)}"
      + "@media (max-width:767px){.ds-carw.ds-navs{padding-inline:3em}.ds-navs .ds-car-prev{left:.2em}.ds-navs .ds-car-next{right:.2em}}",
  },
  extraJs: {
    nav: {
      id: "carousel",
      code: `document.querySelectorAll(".ds-carw").forEach(function(w){
w.classList.add("ds-js");
var u=w.querySelector(".ds-car");if(!u)return;
var s=u.children,d=w.querySelectorAll(".ds-car-dots a");
function go(i){var n=s.length;if(!n)return;i=(i+n)%n;u.scrollTo({left:s[i].offsetLeft-u.offsetLeft,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});}
function at(){var x=u.scrollLeft,b=0;for(var i=0;i<s.length;i++)if(Math.abs(s[i].offsetLeft-u.offsetLeft-x)<Math.abs(s[b].offsetLeft-u.offsetLeft-x))b=i;return b;}
function mark(){var b=at();d.forEach(function(a,i){if(i===b)a.setAttribute("aria-current","true");else a.removeAttribute("aria-current");});}
var p=w.querySelector(".ds-car-prev"),q=w.querySelector(".ds-car-next");
if(p)p.addEventListener("click",function(){go(at()-1);});
if(q)q.addEventListener("click",function(){go(at()+1);});
d.forEach(function(a,i){a.addEventListener("click",function(e){e.preventDefault();go(i);});});
u.addEventListener("scroll",function(){clearTimeout(u._t);u._t=setTimeout(mark,80);});
var t=Number(w.getAttribute("data-auto"))||0,h=false;
if(t&&!matchMedia("(prefers-reduced-motion:reduce)").matches){w.addEventListener("mouseenter",function(){h=true;});w.addEventListener("mouseleave",function(){h=false;});w.addEventListener("focusin",function(){h=true;});w.addEventListener("focusout",function(){h=false;});setInterval(function(){if(!h&&!document.hidden)go(at()+1);},t*1000);}
});`,
    },
  },
  render(w, ctx) {
    const n = Math.max(1, Math.min(5, Number(opt(w, CAROUSEL, "perView")) || 3));
    const rows = list(slot(w, CAROUSEL, "slides"));
    // Nothing to turn to with one slide; with arrows the wrapper reserves a gutter at phone width so they sit beside the words.
    const arrows = opt(w, CAROUSEL, "arrows") === true && rows.length > 1;
    const dots = opt(w, CAROUSEL, "dots") === true;
    const auto = Math.max(0, Math.min(30, Math.round(Number(opt(w, CAROUSEL, "autoplay")) || 0)));
    const gapRaw = Number(opt(w, CAROUSEL, "gap"));
    const gap = Number.isFinite(gapRaw) ? Math.max(0, Math.min(80, gapRaw)) : 16;
    const vars: string[] = [];
    if (n !== 3) vars.push(`--ds-car-n:${n}`);
    if (gap !== 16) { ctx.use?.("gap"); vars.push(`--ds-car-g:${gap}px`); }
    if (vars.length) ctx.rule(vars.join(";"));
    const wrap = arrows || dots || auto > 0;
    const nested = holdsWidgets(w);
    const slides = rows.map((r, i) => {
      // A slide that holds widgets (Elementor's nested Carousel, 26 Nov 2026): its Container, drawn by the compiler.
      if (nested) { const p = panelFor(w, i); return `<li${wrap ? ` id="${w.id}-s${i + 1}"` : ""}>${p ? ctx.renderChildren([p], 1 / n) : ""}</li>`; }
      const img = asImage(r.image);
      const title = str(r.title);
      const body = str(r.body);
      return `<li${wrap ? ` id="${w.id}-s${i + 1}"` : ""}>${img ? pictureHtml(img, { ...ctx, aboveFold: false, colShare: ctx.colShare / n }) : ""}${title ? `<h3>${esc(title)}</h3>` : ""}${body ? `<p>${esc(body)}</p>` : ""}</li>`;
    }).join("");
    const listCls = `ds-car${gap !== 16 ? " ds-cg" : ""}`;
    if (!wrap) return `<ul${ctx.root(listCls)} aria-label="Carousel" tabindex="0">${slides}</ul>`;
    // Arrows, dots and turning by itself: a wrapper the small script finds; without the script it is the plain swipe row.
    ctx.use?.("nav");
    const nav = arrows ? `<button class="ds-car-nav ds-car-prev" type="button" aria-label="Previous slide">&lsaquo;</button><button class="ds-car-nav ds-car-next" type="button" aria-label="Next slide">&rsaquo;</button>` : "";
    const dotList = dots && rows.length > 1 ? `<ol class="ds-car-dots">${rows.map((_, i) => `<li><a href="#${w.id}-s${i + 1}" aria-label="Slide ${i + 1}"${i === 0 ? ' aria-current="true"' : ""}></a></li>`).join("")}</ol>` : "";
    return `<div${ctx.root(arrows ? "ds-carw ds-navs" : "ds-carw")}${auto ? ` data-auto="${auto}"` : ""} role="region" aria-roledescription="carousel" aria-label="Carousel"><ul class="${listCls}" tabindex="0">${slides}</ul>${nav}${dotList}</div>`;
  },
};

export const FLIP_BOX: WidgetDef = {
  type: "flip-box", label: "Flip box", group: "General", modes: WEB, elementor: ["flip-box"],
  cssNeeds: ["button"],
  slots: {
    front: { type: "text", label: "Front title", default: "Hover me" },
    frontBody: { type: "text", label: "Front text", default: "" },
    back: { type: "text", label: "Back title", default: "The detail" },
    backBody: { type: "text", label: "Back text", default: "" },
    link: { type: "link", label: "Link" },
  },
  css: ".ds-flip{position:relative;min-height:220px;perspective:1000px}.ds-flip>div{position:absolute;inset:0;display:grid;place-content:center;text-align:center;padding:1.5em;border-radius:var(--ds-radius-lg);backface-visibility:hidden;transition:transform .5s}.ds-flip .ds-f{background:var(--ds-action);color:var(--ds-on-action)}.ds-flip .ds-b{background:var(--ds-surface);border:1px solid var(--ds-border);transform:rotateY(180deg)}.ds-flip:hover .ds-f,.ds-flip:focus-within .ds-f{transform:rotateY(-180deg)}.ds-flip:hover .ds-b,.ds-flip:focus-within .ds-b{transform:none}@media (prefers-reduced-motion:reduce){.ds-flip>div{transition:none}}",
  render(w, ctx) {
    const link = linkOf(w.content.link);
    const back = `<h3>${esc(str(slot(w, FLIP_BOX, "back")))}</h3>${str(w.content.backBody) ? `<p>${esc(str(w.content.backBody))}</p>` : ""}${link ? `<a class="ds-btn"${linkAttrs(link)}>Learn more</a>` : ""}`;
    return `<div${ctx.root("ds-flip")} tabindex="0"><div class="ds-f"><h3>${esc(str(slot(w, FLIP_BOX, "front")))}</h3>${str(w.content.frontBody) ? `<p>${esc(str(w.content.frontBody))}</p>` : ""}</div><div class="ds-b">${back}</div></div>`;
  },
};

/** Elementor's Progress Bar: a labelled bar, CSS only. */
export const PROGRESS: WidgetDef = {
  type: "progress-bar", label: "Progress bar", group: "General", modes: PAGES, elementor: ["progress", "progress-tracker"],
  slots: { label: { type: "text", label: "Words", default: "Project done" }, value: { type: "number", label: "Percent (0–100)", default: 70 }, showValue: { type: "bool", label: "Show the percent", default: true } },
  parts: { label: { label: "Words", selector: ".ds-pb-l", kind: "text" }, bar: { label: "Bar", selector: ".ds-pb-f", kind: "box" }, track: { label: "Track", selector: ".ds-pb-t", kind: "box" } },
  css: ".ds-pb{display:grid;gap:.4em}.ds-pb-l{display:flex;justify-content:space-between;font-weight:600;font-size:.95rem}.ds-pb-t{height:.75em;border-radius:999px;background:var(--ds-border);overflow:hidden}.ds-pb-f{display:block;height:100%;width:var(--ds-pb,0%);background:var(--ds-action);border-radius:inherit}",
  render(w, ctx) {
    const v = Math.max(0, Math.min(100, Math.round(Number(slot(w, PROGRESS, "value")) || 0)));
    const show = slot(w, PROGRESS, "showValue") !== false;
    ctx.rule(`--ds-pb:${v}%`);
    const label = str(slot(w, PROGRESS, "label"));
    return `<div${ctx.root("ds-pb")} role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}"${label ? ` aria-label="${esc(label)}"` : ""}><span class="ds-pb-l"><span>${esc(label)}</span>${show ? `<span>${v}%</span>` : ""}</span><span class="ds-pb-t"><span class="ds-pb-f"></span></span></div>`;
  },
};

/** Elementor's Alert: a colored notice with a title and words. */
export const ALERT: WidgetDef = {
  type: "alert", label: "Alert", group: "General", modes: PAGES, elementor: ["alert"],
  slots: { title: { type: "text", label: "Title", default: "Good to know" }, body: { type: "richtext", label: "Words", default: "<p>One line the reader should not miss.</p>", multiline: true } },
  options: { kind: { label: "Kind", type: "select", default: "info", choices: [{ value: "info", label: "Information" }, { value: "success", label: "Success" }, { value: "warning", label: "Warning" }, { value: "danger", label: "Danger" }] } },
  parts: { title: { label: "Title", selector: "strong", kind: "text" }, text: { label: "Words", selector: ".ds-t", kind: "text" } },
  css: ".ds-alert{display:grid;gap:.35em;padding:1em 1.2em;border-radius:var(--ds-radius);border-left:4px solid var(--ds-action);background:var(--ds-surface)}.ds-alert strong{font-weight:700}.ds-alert:where(.ds-success){border-color:#15803d}.ds-alert:where(.ds-warning){border-color:#b45309}.ds-alert:where(.ds-danger){border-color:#b91c1c}",
  render(w, ctx) {
    const kind = String(opt(w, ALERT, "kind"));
    const title = str(slot(w, ALERT, "title"));
    return `<div${ctx.root(`ds-alert${kind !== "info" ? ` ds-${kind}` : ""}`)} role="note">${title ? `<strong>${esc(title)}</strong>` : ""}<div class="ds-t">${sanitizeRich(str(slot(w, ALERT, "body")))}</div></div>`;
  },
};

/** Elementor Pro's Call to Action: a picture band with a title, words and a button. */
export const CTA: WidgetDef = {
  type: "cta", label: "Call to action", group: "General", modes: PAGES, elementor: ["call-to-action"],
  cssNeeds: ["button"],
  slots: {
    image: { type: "image", label: "Background picture" },
    title: { type: "text", label: "Title", default: "Ready when you are" },
    body: { type: "richtext", label: "Words", default: "<p>One line on what happens next.</p>", multiline: true },
    button: { type: "text", label: "Button words", default: "Get in touch" },
    link: { type: "link", label: "Button link", default: { href: "#" } },
  },
  parts: { title: { label: "Title", selector: "h3", kind: "text" }, text: { label: "Words", selector: ".ds-t", kind: "text" }, button: { label: "Button", selector: ".ds-btn", kind: "box" } },
  css: ".ds-cta{position:relative;display:grid;gap:.75em;justify-items:center;text-align:center;padding:2.5em 1.5em;border-radius:var(--ds-radius-lg);overflow:hidden;background:var(--ds-action);color:var(--ds-on-action)}.ds-cta>picture,.ds-cta>img{position:absolute;inset:0;z-index:0}.ds-cta>picture img,.ds-cta>img{width:100%;height:100%;object-fit:cover;opacity:.35}.ds-cta>:not(picture):not(img){position:relative;z-index:1}.ds-cta h3{margin:0;font-family:var(--ds-font-heading);font-size:1.6rem}.ds-cta .ds-btn{background:var(--ds-on-action);color:var(--ds-action);border-color:var(--ds-on-action)}",
  render(w, ctx) {
    const img = asImage(w.content.image);
    const link = linkOf(slot(w, CTA, "link")) ?? { href: "#" };
    const btn = str(slot(w, CTA, "button"));
    return `<div${ctx.root("ds-cta")}>${img ? pictureHtml({ ...img, alt: "" }, ctx) : ""}<h3>${esc(str(slot(w, CTA, "title")))}</h3><div class="ds-t">${sanitizeRich(str(slot(w, CTA, "body")))}</div>${btn ? `<a class="ds-btn"${linkAttrs(link)}>${esc(btn)}</a>` : ""}</div>`;
  },
};

/**
 * Elementor Pro's Countdown: days, hours, minutes to a date. A 0.3 KB script
 * ticks it; without the script it reads the date itself.
 */
export const COUNTDOWN: WidgetDef = {
  // Canvas Studio too (Canvas parity 16 Nov 2026, the mockup's Apps): drawn by design/widgets/canvasApps.ts countdownSvg.
  type: "countdown", label: "Countdown", group: "General", modes: [...WEB, "designhub", "social"], elementor: ["countdown"],
  hint: "Counts down to a date and time. Shows the date where scripts do not run.",
  slots: { until: { type: "datetime", label: "Ends (date and time)", default: "2026-12-31 17:00" }, done: { type: "text", label: "Words when it ends", default: "It has started." } },
  options: { shows: { label: "Shows", type: "select", default: "dhm", choices: [{ value: "dhm", label: "Days, hours, minutes" }, { value: "days", label: "Days only" }], modes: ["designhub", "social"], tool: "canvas-page" } },
  // The parts are a web page's (the canvas draws its own boxes), so the canvas's Style tab does not offer them.
  parts: { number: { label: "Numbers", selector: "b", kind: "text", modes: ["website"] }, label: { label: "Labels", selector: "small", kind: "text", modes: ["website"] } },
  css: ".ds-cd{display:flex;gap:1em;flex-wrap:wrap}:where(.ds-col,.ds-box)>.ds-cd{width:fit-content;max-width:100%}.ds-cd>span{display:grid;justify-items:center;min-width:4em;padding:.6em .8em;border-radius:var(--ds-radius);background:var(--ds-surface);border:1px solid var(--ds-border)}.ds-cd b{font-family:var(--ds-font-heading);font-size:1.8rem;line-height:1}.ds-cd small{color:var(--ds-muted)}",
  js: {
    id: "countdown",
    code: `document.querySelectorAll(".ds-cd[data-until]").forEach(function(c){
var end=Date.parse(c.getAttribute("data-until").replace(" ","T"));if(!end)return;
var b=c.querySelectorAll("b");
function tick(){var s=Math.max(0,Math.floor((end-Date.now())/1000));
if(!s){c.textContent=c.getAttribute("data-done")||"";return;}
var v=[Math.floor(s/86400),Math.floor(s%86400/3600),Math.floor(s%3600/60),s%60];
for(var i=0;i<b.length;i++)b[i].textContent=String(v[i]);setTimeout(tick,1000);}
tick();
});`,
  },
  render(w, ctx) {
    const until = str(slot(w, COUNTDOWN, "until")).trim();
    const parts = ["days", "hours", "minutes", "seconds"].map((k) => `<span><b>–</b><small>${k}</small></span>`).join("");
    return `<div${ctx.root("ds-cd")} data-until="${esc(until)}" data-done="${esc(str(slot(w, COUNTDOWN, "done")))}" aria-label="Until ${esc(until)}">${parts}</div>`;
  },
};

export const GENERAL_WIDGETS: WidgetDef[] = [ICON_LIST, ICON_BOX, IMAGE_BOX, SOCIAL, TESTIMONIAL, COUNTER, RATING, PRICE_TABLE, ACCORDION, TOGGLE, TABS, GALLERY, CAROUSEL, FLIP_BOX, PROGRESS, ALERT, CTA, COUNTDOWN];
