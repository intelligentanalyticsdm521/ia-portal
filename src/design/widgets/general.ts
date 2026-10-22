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
import { esc, sanitizeRich } from "../html";
import { asImage, pictureHtml } from "../images";
import { svgIcon } from "../icons";
import { linkAttrs, linkOf } from "./basic";
import { list, opt, slot, str, type WidgetDef } from "./types";

const WEB: WidgetDef["modes"] = ["website"];
const PAGES: WidgetDef["modes"] = ["website", "document", "designhub", "social", "email"];

export const ICON_LIST: WidgetDef = {
  type: "icon-list", label: "Icon list", group: "General", modes: ["website", "document", "designhub"], elementor: ["icon-list", "post-info"],
  slots: {
    items: {
      type: "list", label: "Lines",
      item: { text: { type: "text", label: "Words" }, icon: { type: "icon", label: "Icon" }, link: { type: "link", label: "Link" } },
      default: [{ text: "First point", icon: "check" }, { text: "Second point", icon: "check" }, { text: "Third point", icon: "check" }],
    },
  },
  options: { inline: { label: "In a row", type: "bool", default: false } },
  css: ".ds-il{list-style:none;margin:0;padding:0;display:grid;gap:.5em}.ds-il.ds-row{display:flex;flex-wrap:wrap;gap:.5em 1.5em}.ds-il li{display:flex;align-items:flex-start;gap:.6em}.ds-il .ds-ic{flex:none;color:var(--ds-action);margin-top:.15em}.ds-il a{color:inherit}",
  render(w, ctx) {
    const rows = list(slot(w, ICON_LIST, "items")).map((r) => {
      const link = linkOf(r.link);
      const text = esc(str(r.text));
      return `<li>${svgIcon(r.icon ?? "check", 18)}<span>${link ? `<a${linkAttrs(link)}>${text}</a>` : text}</span></li>`;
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
  options: { layout: { label: "Icon", type: "select", default: "top", choices: [{ value: "top", label: "Above" }, { value: "left", label: "Beside" }] } },
  css: ".ds-ib{display:grid;gap:.6em;align-content:start}.ds-ib.ds-left{grid-template-columns:auto 1fr;column-gap:1em}.ds-ib.ds-left>.ds-ic{grid-row:span 2}.ds-ib>.ds-ic{color:var(--ds-action)}.ds-ib h3{font-family:var(--ds-font-heading);font-weight:var(--ds-heading-weight);font-size:1.2rem;margin:0}.ds-ib h3 a{color:inherit;text-decoration:none}.ds-ib .ds-t{color:var(--ds-muted)}",
  render(w, ctx) {
    const link = linkOf(w.content.link);
    const title = esc(str(slot(w, ICON_BOX, "title")));
    const layout = String(opt(w, ICON_BOX, "layout"));
    return `<div${ctx.root(`ds-ib${layout === "left" ? " ds-left" : ""}`)}>${svgIcon(slot(w, ICON_BOX, "icon"), 36)}<h3>${link ? `<a${linkAttrs(link)}>${title}</a>` : title}</h3><div class="ds-t">${sanitizeRich(str(slot(w, ICON_BOX, "body")))}</div></div>`;
  },
};

export const IMAGE_BOX: WidgetDef = {
  type: "image-box", label: "Image box", group: "General", modes: PAGES, elementor: ["image-box", "call-to-action"],
  slots: {
    image: { type: "image", label: "Picture" },
    title: { type: "text", label: "Title", default: "A card title" },
    body: { type: "richtext", label: "Text", default: "<p>What the reader gets.</p>", multiline: true },
    link: { type: "link", label: "Link" },
    linkLabel: { type: "text", label: "Link words", default: "" },
  },
  css: ".ds-card{display:flex;flex-direction:column;gap:.75em;background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:var(--ds-radius-lg);padding:1.25em;box-shadow:var(--ds-shadow);height:100%}.ds-card img{width:100%;height:auto;border-radius:var(--ds-radius);display:block}.ds-card h3{font-family:var(--ds-font-heading);font-weight:var(--ds-heading-weight);font-size:1.2rem;margin:0}.ds-card .ds-t{color:var(--ds-muted)}.ds-card .ds-more{margin-top:auto;color:var(--ds-action);font-weight:600;text-decoration:none}",
  render(w, ctx) {
    const img = asImage(w.content.image);
    const link = linkOf(w.content.link);
    const more = str(w.content.linkLabel);
    return `<article${ctx.root("ds-card")}>${img ? pictureHtml(img, ctx) : ""}<h3>${esc(str(slot(w, IMAGE_BOX, "title")))}</h3><div class="ds-t">${sanitizeRich(str(slot(w, IMAGE_BOX, "body")))}</div>${link ? `<a class="ds-more"${linkAttrs(link)}>${esc(more || "Learn more")} →</a>` : ""}</article>`;
  },
};

const NETWORKS = ["facebook", "instagram", "linkedin", "x-social", "youtube", "tiktok", "google", "website"];

export const SOCIAL: WidgetDef = {
  type: "social-icons", label: "Social icons", group: "General", modes: ["website", "document", "social", "email"], elementor: ["social-icons", "ia_social_links", "share-buttons"],
  slots: {
    links: {
      type: "list", label: "Accounts",
      item: { network: { type: "text", label: "Network" }, link: { type: "link", label: "Address" } },
      default: [{ network: "facebook", link: { href: "#" } }, { network: "instagram", link: { href: "#" } }, { network: "linkedin", link: { href: "#" } }],
    },
  },
  css: ".ds-soc{display:flex;gap:.6em;list-style:none;margin:0;padding:0}.ds-soc a{display:inline-flex;width:2.4em;height:2.4em;align-items:center;justify-content:center;border-radius:50%;background:var(--ds-action);color:var(--ds-on-action)}",
  render(w, ctx) {
    const items = list(slot(w, SOCIAL, "links")).map((r) => {
      const net = NETWORKS.includes(str(r.network)) ? str(r.network) : "website";
      const link = linkOf(r.link) ?? { href: "#" };
      const label = net === "x-social" ? "X" : net[0].toUpperCase() + net.slice(1);
      return `<li><a${linkAttrs({ ...link, newTab: true })} aria-label="${esc(label)}">${svgIcon(net, 18)}</a></li>`;
    }).join("");
    return `<ul${ctx.root("ds-soc")}>${items}</ul>`;
  },
};

export const TESTIMONIAL: WidgetDef = {
  type: "testimonial", label: "Testimonial", group: "General", modes: PAGES, elementor: ["testimonial", "blockquote", "reviews", "ia_reviews"],
  slots: {
    quote: { type: "text", label: "What they said", default: "They did exactly what they promised, on time.", multiline: true },
    name: { type: "text", label: "Name", default: "A happy customer" },
    role: { type: "text", label: "Who they are", default: "" },
    photo: { type: "image", label: "Photo" },
    stars: { type: "number", label: "Stars (0–5)", default: 5 },
  },
  css: ".ds-quote{margin:0;display:grid;gap:.8em}.ds-quote blockquote{margin:0;font-size:1.15rem;line-height:1.55}.ds-quote figcaption{display:flex;align-items:center;gap:.75em;color:var(--ds-muted)}.ds-quote figcaption img{width:48px;height:48px;border-radius:50%;object-fit:cover}.ds-quote b{color:var(--ds-text)}.ds-stars{color:#e8a317;letter-spacing:.1em}",
  render(w, ctx) {
    const photo = asImage(w.content.photo);
    const stars = Math.max(0, Math.min(5, Math.round(Number(slot(w, TESTIMONIAL, "stars")) || 0)));
    const role = str(w.content.role);
    return `<figure${ctx.root("ds-quote")}>${stars ? `<div class="ds-stars" role="img" aria-label="${stars} out of 5 stars">${"★".repeat(stars)}</div>` : ""}<blockquote>${esc(str(slot(w, TESTIMONIAL, "quote")))}</blockquote><figcaption>${photo ? pictureHtml({ ...photo, width: photo.width ?? 48, height: photo.height ?? 48 }, ctx, { noLcp: true }) : ""}<span><b>${esc(str(slot(w, TESTIMONIAL, "name")))}</b>${role ? `<br>${esc(role)}` : ""}</span></figcaption></figure>`;
  },
};

export const COUNTER: WidgetDef = {
  type: "counter", label: "Number", group: "General", modes: PAGES, elementor: ["counter", "progress"],
  hint: "A big number with a label. Drawn as text: no counting script.",
  slots: { value: { type: "text", label: "Number", default: "6" }, label: { type: "text", label: "What it counts", default: "Things we do" } },
  css: ".ds-num{display:grid;gap:.2em}.ds-num b{font-family:var(--ds-font-heading);font-size:clamp(2rem,4vw,3rem);font-weight:var(--ds-heading-weight);line-height:1;color:var(--ds-action)}.ds-num span{color:var(--ds-muted)}",
  render(w, ctx) {
    return `<div${ctx.root("ds-num")}><b>${esc(str(slot(w, COUNTER, "value")))}</b><span>${esc(str(slot(w, COUNTER, "label")))}</span></div>`;
  },
};

export const RATING: WidgetDef = {
  type: "rating", label: "Star rating", group: "General", modes: PAGES, elementor: ["rating", "star-rating"],
  slots: { value: { type: "number", label: "Stars", default: 5 }, label: { type: "text", label: "Words beside it", default: "" } },
  css: ".ds-rate{display:inline-flex;gap:.5em;align-items:center}",
  render(w, ctx) {
    const v = Math.max(0, Math.min(5, Number(slot(w, RATING, "value")) || 0));
    const full = Math.round(v);
    const label = str(w.content.label);
    return `<div${ctx.root("ds-rate")}><span class="ds-stars" role="img" aria-label="${v} out of 5 stars">${"★".repeat(full)}${"☆".repeat(5 - full)}</span>${label ? `<span>${esc(label)}</span>` : ""}</div>`;
  },
};

export const PRICE_TABLE: WidgetDef = {
  type: "price-table", label: "Price table", group: "General", modes: ["website", "document"], elementor: ["price-table", "price-list", "ia_product_cards"],
  slots: {
    name: { type: "text", label: "Plan name", default: "Standard" },
    price: { type: "text", label: "Price", default: "$99" },
    period: { type: "text", label: "Per", default: "per month" },
    features: { type: "list", label: "What is included", item: { text: { type: "text", label: "Line" } }, default: [{ text: "Everything you need" }, { text: "Friendly support" }] },
    button: { type: "text", label: "Button words", default: "Choose" },
    link: { type: "link", label: "Button link", default: { href: "#" } },
    ribbon: { type: "text", label: "Ribbon", default: "" },
  },
  css: ".ds-price{position:relative;display:flex;flex-direction:column;gap:1em;padding:1.75em;border:1px solid var(--ds-border);border-radius:var(--ds-radius-lg);background:var(--ds-surface);height:100%}.ds-price h3{margin:0;font-family:var(--ds-font-heading);font-size:1.15rem}.ds-price .ds-amt{font-size:2.4rem;font-weight:800;line-height:1}.ds-price .ds-amt small{font-size:.9rem;font-weight:400;color:var(--ds-muted);margin-left:.3em}.ds-price ul{list-style:none;margin:0;padding:0;display:grid;gap:.45em}.ds-price li::before{content:'✓';color:var(--ds-action);margin-right:.5em}.ds-price .ds-btn{margin-top:auto;justify-content:center}.ds-ribbon{position:absolute;top:-.8em;right:1em;background:var(--ds-accent);color:#fff;font-size:.75rem;font-weight:700;padding:.25em .7em;border-radius:999px}",
  render(w, ctx) {
    const link = linkOf(slot(w, PRICE_TABLE, "link")) ?? { href: "#" };
    const ribbon = str(w.content.ribbon);
    const feats = list(slot(w, PRICE_TABLE, "features")).map((f) => `<li>${esc(str(f.text))}</li>`).join("");
    const btn = str(slot(w, PRICE_TABLE, "button"));
    return `<div${ctx.root("ds-price")}>${ribbon ? `<span class="ds-ribbon">${esc(ribbon)}</span>` : ""}<h3>${esc(str(slot(w, PRICE_TABLE, "name")))}</h3><div class="ds-amt">${esc(str(slot(w, PRICE_TABLE, "price")))}<small>${esc(str(slot(w, PRICE_TABLE, "period")))}</small></div><ul>${feats}</ul>${btn ? `<a class="ds-btn"${linkAttrs(link)}>${esc(btn)}</a>` : ""}</div>`;
  },
};

export const ACCORDION: WidgetDef = {
  type: "accordion", label: "Accordion", group: "General", modes: WEB, elementor: ["accordion", "nested-accordion", "toggle"],
  hint: "Questions that open. Built on the browser's own <details>: no script.",
  slots: {
    items: {
      type: "list", label: "Questions",
      item: { title: { type: "text", label: "Question" }, body: { type: "richtext", label: "Answer", multiline: true } },
      default: [{ title: "How long does it take?", body: "<p>Most jobs are done in a week.</p>" }, { title: "Do you offer a guarantee?", body: "<p>Yes, on every job.</p>" }],
    },
  },
  css: ".ds-acc{display:grid;gap:.5em}.ds-acc details{border:1px solid var(--ds-border);border-radius:var(--ds-radius);background:var(--ds-surface)}.ds-acc summary{cursor:pointer;padding:1em 1.2em;font-weight:600;list-style:none;display:flex;justify-content:space-between;gap:1em}.ds-acc summary::-webkit-details-marker{display:none}.ds-acc summary::after{content:'+';color:var(--ds-action);font-size:1.3em;line-height:1}.ds-acc details[open] summary::after{content:'–'}.ds-acc .ds-t{padding:0 1.2em 1em}",
  render(w, ctx) {
    const items = list(slot(w, ACCORDION, "items")).map((r) => `<details><summary>${esc(str(r.title))}</summary><div class="ds-t">${sanitizeRich(str(r.body))}</div></details>`).join("");
    return `<div${ctx.root("ds-acc")}>${items}</div>`;
  },
};

export const TABS: WidgetDef = {
  type: "tabs", label: "Tabs", group: "General", modes: WEB, elementor: ["tabs", "nested-tabs"],
  slots: {
    items: {
      type: "list", label: "Tabs",
      item: { title: { type: "text", label: "Tab" }, body: { type: "richtext", label: "Panel", multiline: true } },
      default: [{ title: "Homes", body: "<p>For homeowners.</p>" }, { title: "Businesses", body: "<p>For businesses.</p>" }],
    },
  },
  css: ".ds-tabs [role=tablist]{display:flex;gap:.25em;border-bottom:1px solid var(--ds-border);margin-bottom:1em;flex-wrap:wrap}.ds-tabs [role=tab]{border:0;background:none;padding:.7em 1em;font:inherit;font-weight:600;color:var(--ds-muted);cursor:pointer;border-bottom:3px solid transparent}.ds-tabs [role=tab][aria-selected=true]{color:var(--ds-text);border-color:var(--ds-action)}.ds-tabs.ds-js [role=tabpanel][hidden]{display:none}.ds-tabs:not(.ds-js) [role=tablist]{display:none}",
  js: {
    id: "tabs",
    code: `document.querySelectorAll(".ds-tabs").forEach(function(t){
t.classList.add("ds-js");
var tabs=t.querySelectorAll("[role=tab]"),panels=t.querySelectorAll("[role=tabpanel]");
tabs.forEach(function(b,i){b.addEventListener("click",function(){
tabs.forEach(function(x,j){x.setAttribute("aria-selected",j===i?"true":"false");x.tabIndex=j===i?0:-1;panels[j].hidden=j!==i;});
});});
});`,
  },
  render(w, ctx) {
    const rows = list(slot(w, TABS, "items"));
    const tabs = rows.map((r, i) => `<button role="tab" id="${w.id}-t${i}" aria-controls="${w.id}-p${i}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ""}>${esc(str(r.title))}</button>`).join("");
    const panels = rows.map((r, i) => `<div role="tabpanel" id="${w.id}-p${i}" aria-labelledby="${w.id}-t${i}" class="ds-t"${i ? " hidden" : ""}>${sanitizeRich(str(r.body))}</div>`).join("");
    return `<div${ctx.root("ds-tabs")}><div role="tablist">${tabs}</div>${panels}</div>`;
  },
};

export const GALLERY: WidgetDef = {
  type: "gallery", label: "Gallery", group: "Media", modes: ["website", "document", "designhub"], elementor: ["image-gallery", "gallery", "basic-gallery"],
  slots: { images: { type: "list", label: "Pictures", item: { image: { type: "image", label: "Picture" } }, default: [] } },
  options: { columns: { label: "Columns", type: "number", default: 3, min: 1, max: 6 } },
  css: ".ds-gal{display:grid;grid-template-columns:repeat(var(--ds-gal-cols,3),minmax(0,1fr));gap:.75em}.ds-gal img{width:100%;height:100%;object-fit:cover;aspect-ratio:1;border-radius:var(--ds-radius);display:block}@media (max-width:767px){.ds-gal{grid-template-columns:repeat(2,minmax(0,1fr))}}",
  render(w, ctx) {
    const cols = Math.max(1, Math.min(6, Number(opt(w, GALLERY, "columns")) || 3));
    if (cols !== 3) ctx.rule(`--ds-gal-cols:${cols}`);
    const share = ctx.colShare;
    const pics = list(slot(w, GALLERY, "images")).map((r) => asImage(r.image)).filter((x): x is NonNullable<typeof x> => !!x);
    const inner = pics.map((p) => pictureHtml(p, { ...ctx, colShare: share / cols })).join("");
    return `<div${ctx.root("ds-gal")}>${inner}</div>`;
  },
};

export const CAROUSEL: WidgetDef = {
  type: "carousel", label: "Carousel", group: "Media", modes: WEB, elementor: ["image-carousel", "slides", "media-carousel", "testimonial-carousel", "nested-carousel"],
  hint: "Swipe and scroll, built with CSS scroll-snap: no slider script.",
  slots: {
    slides: {
      type: "list", label: "Slides",
      item: { image: { type: "image", label: "Picture" }, title: { type: "text", label: "Title" }, body: { type: "text", label: "Text" } },
      default: [],
    },
  },
  options: { perView: { label: "Slides in view", type: "number", default: 3, min: 1, max: 5 } },
  css: ".ds-car{display:grid;grid-auto-flow:column;grid-auto-columns:calc((100% - (var(--ds-car-n,3) - 1)*1em)/var(--ds-car-n,3));gap:1em;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:thin;padding-bottom:.5em;list-style:none;margin:0;padding-left:0}.ds-car>li{scroll-snap-align:start}.ds-car img{width:100%;height:auto;border-radius:var(--ds-radius);display:block}.ds-car h3{margin:.6em 0 .2em;font-size:1.05rem}@media (max-width:767px){.ds-car{grid-auto-columns:85%}}",
  render(w, ctx) {
    const n = Math.max(1, Math.min(5, Number(opt(w, CAROUSEL, "perView")) || 3));
    if (n !== 3) ctx.rule(`--ds-car-n:${n}`);
    const slides = list(slot(w, CAROUSEL, "slides")).map((r) => {
      const img = asImage(r.image);
      const title = str(r.title);
      const body = str(r.body);
      return `<li>${img ? pictureHtml(img, { ...ctx, aboveFold: false, colShare: ctx.colShare / n }) : ""}${title ? `<h3>${esc(title)}</h3>` : ""}${body ? `<p>${esc(body)}</p>` : ""}</li>`;
    }).join("");
    return `<ul${ctx.root("ds-car")} aria-label="Carousel" tabindex="0">${slides}</ul>`;
  },
};

export const FLIP_BOX: WidgetDef = {
  type: "flip-box", label: "Flip box", group: "General", modes: WEB, elementor: ["flip-box"],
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

export const GENERAL_WIDGETS: WidgetDef[] = [ICON_LIST, ICON_BOX, IMAGE_BOX, SOCIAL, TESTIMONIAL, COUNTER, RATING, PRICE_TABLE, ACCORDION, TABS, GALLERY, CAROUSEL, FLIP_BOX];
