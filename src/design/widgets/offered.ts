/**
 * design/widgets/offered.ts — the widgets the offer file promised and no panel
 * drew (test/fixtures/BUILDER_OFFERS_2026-09-19.json, register "builder-offers",
 * open since 19 Sep 2026; built 26 Nov 2026 on Brandon's "Go ahead and get
 * started on feature work that is outstanding").
 *
 *   Off-canvas           Elementor Pro's Off-Canvas: a button that slides a
 *                        panel in from the side. The panel is a Container, so
 *                        any widget goes in it (design/tabPanels.ts).
 *   Posts carousel       Elementor Pro's Loop Carousel: the site's posts as
 *                        cards in the Carousel's swipe row. A website publish
 *                        fills it from the real posts (arion/sites/postPages);
 *                        a landing page, which has no posts, shows the cards
 *                        its author adds.
 *   Product cards        the offer's `product_cards` (twin of Price Table /
 *                        Call to Action): picture, title, words, price, tags,
 *                        button. "Add from my shop" fills rows from OLIVER's
 *                        shop (design/shopContext); the page keeps what was
 *                        picked, so it publishes as plain HTML.
 *   Product line items   the offer's `product_line_items` (twin of Price List,
 *                        laid out like a quote's lines): item, quantity, price,
 *                        amount and a total, counted in cents.
 *   Custom field         the offer's `custom_field`: ONE fact, styled like
 *                        text. On a web page a fact of the business, kept on
 *                        the page as its value (a static site reads no
 *                        database). In an email a merge field LUMEN fills per
 *                        recipient ({{first name|there}}).
 *   Login                Elementor Pro's Login, as far as a static site may go:
 *                        the door to the business's customer app sign-in. The
 *                        website itself never takes a password. With no
 *                        address yet it is "Not set up yet" in the Studio and
 *                        absent from the live page.
 *
 * Everything works without its script: the Off-canvas opens with :target, the
 * carousel is CSS scroll-snap, the rest is plain HTML.
 */
import { esc, safeHref } from "../html";
import { asImage, pictureHtml } from "../images";
import { samplePosts } from "../postsQuery";
import type { ShopProductSnapshot } from "../shopContext";
import type { SlotValue } from "../schema";
import { panelFor } from "../tabPanels";
import { linkAttrs, linkOf } from "./basic";
import { CAROUSEL } from "./general";
import { list, opt, slot, str, type WidgetDef } from "./types";

const WEB: WidgetDef["modes"] = ["website"];
type Row = Record<string, SlotValue | undefined>;

/** A line only the author sees, in the Studio's preview (never on a published page). */
const studioNote = (words: string) => `<p class="ds-studio-note">${esc(words)}</p>`;
const STUDIO_NOTE_CSS = ".ds-studio-note{margin:0;padding:.8em 1em;border:1px dashed var(--ds-border);border-radius:var(--ds-radius);color:var(--ds-muted);font-size:.875rem}";

/* ══════════════════════════════════════════════════════════════════════════
   Off-canvas
   ══════════════════════════════════════════════════════════════════════════ */

export const OFF_CANVAS: WidgetDef = {
  type: "off-canvas", label: "Off-canvas", group: "General", modes: WEB, elementor: ["off-canvas"],
  cssNeeds: ["button"],
  hint: "A button that slides a panel in from the side of the screen. The panel is a Container: drop any widgets into it.",
  slots: {
    label: { type: "text", label: "Button words", default: "Open" },
    title: { type: "text", label: "Panel name (shown at the top, read out by screen readers)", default: "More" },
  },
  options: {
    side: { label: "Opens from", type: "select", default: "right", choices: [{ value: "right", label: "The right" }, { value: "left", label: "The left" }] },
    width: { label: "Panel width (px; never wider than the screen)", type: "number", default: 360, min: 240, max: 640 },
    variant: { label: "Button look", type: "select", default: "primary", choices: [{ value: "primary", label: "Filled" }, { value: "outline", label: "Outline" }, { value: "ghost", label: "Text only" }] },
    showTitle: { label: "Show the panel name at the top", type: "bool", default: true },
    overlay: { label: "Dim the page behind the panel", type: "bool", default: true },
  },
  parts: {
    button: { label: "Button", selector: ".ds-oc-open", kind: "box" },
    panel: { label: "Panel", selector: ".ds-oc-panel", kind: "box" },
    title: { label: "Panel name", selector: ".ds-oc-title", kind: "text" },
    close: { label: "Close button", selector: ".ds-oc-x", kind: "box" },
  },
  css: ".ds-oc-panel{display:none;position:fixed;top:0;bottom:0;z-index:1000;width:var(--ds-oc-w,360px);max-width:100%;flex-direction:column;overflow:auto;overscroll-behavior:contain;background:var(--ds-bg);color:var(--ds-text);box-shadow:0 0 40px rgba(0,0,0,.25)}"
    + ".ds-oc-right{right:0}.ds-oc-left{left:0}.ds-oc-panel:target,.ds-oc-panel.ds-open{display:flex}"
    // Above the site's header (found clicking the published page, 26 Nov 2026: a section's inner box is its own layer, so the header drew over the open panel).
    + ".ds-in:has(.ds-oc-panel:target,.ds-oc-panel.ds-open){z-index:1001}"
    + ".ds-oc-shade{display:none;position:fixed;inset:0;z-index:999;background:rgba(15,23,42,.5)}.ds-oc-panel:target~.ds-oc-shade,.ds-oc-panel.ds-open~.ds-oc-shade{display:block}"
    + ".ds-oc-head{display:flex;align-items:center;justify-content:space-between;gap:1em;padding:1em 1.25em;border-bottom:1px solid var(--ds-border)}.ds-oc-head:not(:has(.ds-oc-title)){justify-content:flex-end;border-bottom:0;padding-bottom:0}"
    + ".ds-oc-title{font-family:var(--ds-font-heading);font-size:1.1rem}.ds-oc-x{font-size:1.6rem;line-height:1;text-decoration:none;color:inherit;padding:.1em .35em;border-radius:var(--ds-radius)}"
    + ".ds-oc-body{display:grid;gap:1em;align-content:start;padding:1.25em}"
    + "@media (prefers-reduced-motion:no-preference){.ds-oc-right.ds-open{animation:ds-oc-r .2s ease-out}.ds-oc-left.ds-open{animation:ds-oc-l .2s ease-out}}@keyframes ds-oc-r{from{transform:translateX(100%)}}@keyframes ds-oc-l{from{transform:translateX(-100%)}}"
    // The Studio draws the panel open, in the page, so its widgets can be reached.
    + ".ds-oc-panel.ds-oc-edit{display:flex;position:static;width:auto;max-width:var(--ds-oc-w,360px);margin-top:.75em;box-shadow:none;outline:1px dashed var(--ds-border)}.ds-oc-edit>.ds-studio-note{border:0;border-bottom:1px dashed var(--ds-border);border-radius:0}"
    + STUDIO_NOTE_CSS,
  js: {
    id: "off-canvas",
    code: `document.querySelectorAll(".ds-oc").forEach(function(o){
var b=o.querySelector(".ds-oc-open"),p=o.querySelector(".ds-oc-panel");if(!b||!p||p.classList.contains("ds-oc-edit"))return;
var s=o.querySelector(".ds-oc-shade"),x=p.querySelector(".ds-oc-x");
var up=[];
function lift(on){if(!on){up.forEach(function(u){u[0].style.zIndex=u[1];});up=[];return;}
for(var a=o.parentElement;a&&a!==document.body;a=a.parentElement){if(getComputedStyle(a).zIndex!=="auto"){up.push([a,a.style.zIndex]);a.style.zIndex="1001";}}}
function set(on){lift(on);p.classList.toggle("ds-open",on);b.setAttribute("aria-expanded",on?"true":"false");document.documentElement.style.overflow=on?"hidden":"";(on?(x||p):b).focus();}
b.addEventListener("click",function(e){e.preventDefault();set(true);});
[x,s].forEach(function(c){if(c)c.addEventListener("click",function(e){e.preventDefault();set(false);});});
p.addEventListener("keydown",function(e){if(e.key==="Escape"){set(false);return;}
if(e.key!=="Tab")return;var f=p.querySelectorAll("a[href],button,input,select,textarea");if(!f.length)return;var a=f[0],z=f[f.length-1];
if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}});
p.addEventListener("click",function(e){var l=e.target.closest&&e.target.closest("a[href^='#']");if(l&&l!==x)set(false);});
});`,
  },
  render(w, ctx) {
    const side = opt(w, OFF_CANVAS, "side") === "left" ? "left" : "right";
    const width = Math.max(240, Math.min(640, Math.round(Number(opt(w, OFF_CANVAS, "width")) || 360)));
    const variant = String(opt(w, OFF_CANVAS, "variant"));
    const label = str(slot(w, OFF_CANVAS, "label")) || "Open";
    const title = str(slot(w, OFF_CANVAS, "title")) || label;
    const pid = `${w.id}-panel`;
    const oid = `${w.id}-open`;
    if (width !== 360) ctx.rule(`--ds-oc-w:${width}px`);
    const panel = panelFor(w, 0);
    const inner = panel ? ctx.renderChildren([panel]) : "";
    const btnCls = `ds-btn ds-oc-open${variant === "outline" || variant === "ghost" ? ` ds-${variant}` : ""}`;
    const head = `<div class="ds-oc-head">${opt(w, OFF_CANVAS, "showTitle") !== false ? `<strong class="ds-oc-title">${esc(title)}</strong>` : ""}<a class="ds-oc-x" href="#${oid}" role="button" aria-label="Close">&times;</a></div>`;
    if (ctx.preview) {
      // In the Studio: the panel open under its button, marked, so its widgets can be clicked and filled.
      return `<div${ctx.root("ds-oc")}><a class="${btnCls}" id="${oid}" href="#${pid}" role="button">${esc(label)}</a>`
        + `<div class="ds-oc-panel ds-oc-${side} ds-oc-edit" id="${pid}" aria-label="${esc(title)}">${studioNote(`This panel stays hidden on your live page until a visitor presses the button, then it slides in from the ${side}. Drop widgets into it here.`)}${head}<div class="ds-oc-body">${inner}</div></div></div>`;
    }
    const shade = opt(w, OFF_CANVAS, "overlay") !== false ? `<a class="ds-oc-shade" href="#${oid}" aria-hidden="true" tabindex="-1"></a>` : "";
    return `<div${ctx.root("ds-oc")}><a class="${btnCls}" id="${oid}" href="#${pid}" role="button" aria-haspopup="dialog" aria-controls="${pid}" aria-expanded="false">${esc(label)}</a>`
      + `<div class="ds-oc-panel ds-oc-${side}" id="${pid}" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1">${head}<div class="ds-oc-body">${inner}</div></div>${shade}</div>`;
  },
};

/* ══════════════════════════════════════════════════════════════════════════
   Posts carousel (Loop Carousel)
   ══════════════════════════════════════════════════════════════════════════ */

/** The Cards box's label: a website fills the cards from its posts; a landing page has no posts, so the cards are the author's own. */
export function postsCarouselCardsLabel(studio?: string): string {
  return studio === "landing" ? "Cards (add the cards you want people to swipe through)" : "Cards (a website fills these from your posts when it publishes)";
}

export const POSTS_CAROUSEL: WidgetDef = {
  type: "posts-carousel", label: "Posts carousel", group: "Posts", modes: WEB, elementor: ["loop-carousel"],
  // The swipe row is the Carousel's, a card is the Posts widget's own card.
  cssNeeds: ["carousel", "posts"],
  hint: "Your newest posts as cards people swipe through. On a website it fills from your posts every time you publish; on a landing page you add the cards yourself.",
  slots: {
    posts: {
      type: "list", label: "Cards (a website fills these from your posts when it publishes)", addLabel: "+ Add a card",
      item: {
        title: { type: "text", label: "Title" }, excerpt: { type: "text", label: "Summary" }, image: { type: "image", label: "Picture" },
        link: { type: "link", label: "Goes to" }, category: { type: "text", label: "Category" }, date: { type: "text", label: "Date" },
      },
      default: [],
    },
    source: { type: "data", label: "Fill from", default: "latest" },
    empty: { type: "text", label: "Words when there are no posts", default: "No posts yet. Check back soon." },
  },
  options: {
    count: { label: "How many posts", type: "number", default: 6, min: 1, max: 12 },
    perView: { label: "Cards in view", type: "number", default: 3, min: 1, max: 4 },
    arrows: { label: "Arrows", type: "bool", default: true },
    dots: { label: "Dots", type: "bool", default: false },
    autoplay: { label: "Turn by itself every (seconds, 0 = never)", type: "number", default: 0, min: 0, max: 30 },
    showImage: { label: "Show the picture", type: "bool", default: true, section: "Card" },
    showCategory: { label: "Show the category", type: "bool", default: true, section: "Card" },
    showExcerpt: { label: "Show the summary", type: "bool", default: true, section: "Card" },
    showDate: { label: "Show the date", type: "bool", default: true, section: "Card" },
  },
  parts: {
    card: { label: "Cards", selector: ".ds-post", kind: "box" },
    title: { label: "Titles", selector: ".ds-post h3", kind: "text" },
    text: { label: "Summaries", selector: ".ds-post p", kind: "text" },
    category: { label: "Category chips", selector: ".ds-post .ds-cat", kind: "box" },
    date: { label: "Dates", selector: ".ds-post time", kind: "text" },
    arrows: { label: "Arrows", selector: ".ds-car-nav", kind: "box" },
    dots: { label: "Dots", selector: ".ds-car-dots a", kind: "box" },
  },
  css: ".ds-pcar .ds-car>li{display:flex}.ds-pcar .ds-post{width:100%}.ds-pcar-empty{margin:0;color:var(--ds-muted)}",
  extraCss: { nav: CAROUSEL.extraCss!.nav },
  extraJs: { nav: CAROUSEL.extraJs!.nav },
  render(w, ctx) {
    const on = (k: string) => opt(w, POSTS_CAROUSEL, k) !== false;
    const count = Math.max(1, Math.min(12, Math.round(Number(opt(w, POSTS_CAROUSEL, "count")) || 6)));
    const n = Math.max(1, Math.min(4, Math.round(Number(opt(w, POSTS_CAROUSEL, "perView")) || 3)));
    let arrows = opt(w, POSTS_CAROUSEL, "arrows") === true;
    const dots = opt(w, POSTS_CAROUSEL, "dots") === true;
    const auto = Math.max(0, Math.min(30, Math.round(Number(opt(w, POSTS_CAROUSEL, "autoplay")) || 0)));
    let rows: Row[] = list(slot(w, POSTS_CAROUSEL, "posts")).slice(0, count);
    let sample = false;
    if (!rows.length && ctx.preview) {
      // The Studio shows what it will look like; a published page never carries a sample (as the Posts widget).
      sample = true;
      rows = samplePosts(Math.min(count, 4)).map((p) => ({ title: p.title, excerpt: p.excerpt, link: { href: "#" }, category: "Sample", date: p.date }));
    }
    if (!rows.length) {
      ctx.note("posts-empty", `${w.id}: no posts yet; the published site fills this from your posts`);
      const words = str(slot(w, POSTS_CAROUSEL, "empty"));
      return words ? `<div${ctx.root("ds-pcar")}><p class="ds-pcar-empty">${esc(words)}</p></div>` : "";
    }
    if (rows.length < 2) arrows = false; // nothing to turn to; with arrows a gutter keeps them beside the words
    if (n !== 3) ctx.rule(`--ds-car-n:${n}`);
    if (arrows || dots || auto > 0) ctx.use?.("nav");
    const cards = rows.map((r, i) => {
      const img = on("showImage") ? asImage(r.image) : null;
      const link = linkOf(r.link) ?? { href: "#" };
      const cat = on("showCategory") ? str(r.category) : "";
      const sum = on("showExcerpt") ? str(r.excerpt) : "";
      const date = on("showDate") ? str(r.date) : "";
      return `<li id="${w.id}-s${i + 1}"><article class="ds-post">${img ? pictureHtml(img, { ...ctx, aboveFold: false, colShare: ctx.colShare / n }) : ""}<div>${cat ? `<span class="ds-cat">${esc(cat)}</span>` : ""}<h3><a${linkAttrs(link)}>${esc(str(r.title))}</a></h3>${sum ? `<p>${esc(sum)}</p>` : ""}${date ? `<time>${esc(date)}</time>` : ""}</div></article></li>`;
    }).join("");
    const nav = arrows ? `<button class="ds-car-nav ds-car-prev" type="button" aria-label="Previous posts">&lsaquo;</button><button class="ds-car-nav ds-car-next" type="button" aria-label="Next posts">&rsaquo;</button>` : "";
    const dotList = dots && rows.length > 1 ? `<ol class="ds-car-dots">${rows.map((_, i) => `<li><a href="#${w.id}-s${i + 1}" aria-label="Post ${i + 1}"${i === 0 ? ' aria-current="true"' : ""}></a></li>`).join("")}</ol>` : "";
    return `<div${ctx.root(`ds-carw ds-pcar${arrows ? " ds-navs" : ""}${sample ? " ds-sample" : ""}`)}${auto ? ` data-auto="${auto}"` : ""} role="region" aria-roledescription="carousel" aria-label="Posts"><ul class="ds-car" tabindex="0">${cards}</ul>${nav}${dotList}</div>`;
  },
};

/* ══════════════════════════════════════════════════════════════════════════
   Product cards
   ══════════════════════════════════════════════════════════════════════════ */

function usd(cents: number, currency = "USD"): string {
  const v = (Math.round(cents) / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return currency.toUpperCase() === "USD" ? `$${v}` : `${v} ${currency.toUpperCase()}`;
}

/**
 * "Add from my shop": the shop's products (OLIVER, design/shopContext) as card
 * rows. The price is the lowest one in stock ("From" when there are several);
 * the button goes to the product on the site's Product page.
 */
export function productRows(products: readonly ShopProductSnapshot[], productPath = "/product/"): Row[] {
  return products.map((p) => {
    const live = p.variants.filter((v) => v.in_stock);
    const vs = live.length ? live : p.variants;
    const lo = vs.length ? Math.min(...vs.map((v) => v.price_cents)) : null;
    const hi = vs.length ? Math.max(...vs.map((v) => v.price_cents)) : null;
    const price = lo === null ? "" : `${lo === hi ? "" : "From "}${usd(lo, vs[0].currency)}`;
    const row: Row = {
      title: p.name, text: p.description ?? "", price, tags: p.category ?? "", button: "View",
      link: { href: `${productPath}?p=${encodeURIComponent(p.slug || p.id)}` },
    };
    if (p.image) row.image = { src: p.image, alt: p.name } as unknown as SlotValue;
    return row;
  });
}

/** "Add from my shop" for the line items: one line per product at its lowest price in stock. */
export function productLines(products: readonly ShopProductSnapshot[]): Row[] {
  return products.map((p) => {
    const live = p.variants.filter((v) => v.in_stock);
    const vs = live.length ? live : p.variants;
    const lo = vs.length ? Math.min(...vs.map((v) => v.price_cents)) : null;
    return { name: p.name, description: p.description ?? "", qty: "1", price: lo === null ? "" : (lo / 100).toFixed(2) };
  });
}

const RATIOS = new Set(["4/3", "1/1", "16/9", "3/4", "auto"]);

export const PRODUCT_CARDS: WidgetDef = {
  type: "product-cards", label: "Product cards", group: "General", modes: ["website", "email"], elementor: ["product_cards"],
  cssNeeds: ["button"],
  hint: "Cards for what you sell: a picture, a name, a price, tags and a button. Add them from your shop or type your own.",
  slots: {
    items: {
      type: "list", label: "Cards", addLabel: "+ Add a card",
      item: {
        image: { type: "image", label: "Picture" },
        title: { type: "text", label: "Name" },
        price: { type: "text", label: "Price", placeholder: "$45 or From $45" },
        text: { type: "text", label: "Words", multiline: true },
        tags: { type: "text", label: "Tags (commas between them)", placeholder: "Lawn, Weekly" },
        button: { type: "text", label: "Button words (empty = no button)" },
        link: { type: "link", label: "Button goes to" },
      },
      default: [{ title: "Your product or service", price: "$0", text: "One line on what the customer gets.", button: "Learn more", link: { href: "#" } }],
    },
  },
  options: {
    columns: { label: "Columns (two on a tablet, one on a phone)", type: "number", default: 3, min: 1, max: 4 },
    ratio: { label: "Picture shape", type: "select", default: "4/3", choices: [{ value: "4/3", label: "Landscape 4:3" }, { value: "16/9", label: "Wide 16:9" }, { value: "1/1", label: "Square" }, { value: "3/4", label: "Portrait 3:4" }, { value: "auto", label: "As uploaded" }] },
    align: { label: "Line up the words", type: "select", default: "start", choices: [{ value: "start", label: "Start" }, { value: "center", label: "Center" }] },
  },
  parts: {
    card: { label: "Cards", selector: ".ds-pcard", kind: "box" },
    picture: { label: "Pictures", selector: ".ds-pcard img", kind: "picture" },
    title: { label: "Names", selector: ".ds-pcard h3", kind: "text" },
    price: { label: "Prices", selector: ".ds-pcard-price", kind: "text" },
    text: { label: "Words", selector: ".ds-pcard-text", kind: "text" },
    tags: { label: "Tags", selector: ".ds-pcard-tags li", kind: "box" },
    button: { label: "Buttons", selector: ".ds-pcard .ds-btn", kind: "box" },
  },
  css: ".ds-pcards{display:grid;grid-template-columns:repeat(var(--ds-pc-cols,3),minmax(0,1fr));gap:1.5em}@media (max-width:1024px){.ds-pcards{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:767px){.ds-pcards{grid-template-columns:1fr}}"
    + ".ds-pcard{display:flex;flex-direction:column;background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:var(--ds-radius-lg);overflow:hidden}.ds-pcard img{width:100%;height:auto;aspect-ratio:var(--ds-pc-ratio,4/3);object-fit:cover;display:block}"
    + ".ds-pcard-b{display:grid;gap:.5em;align-content:start;flex:1;padding:1.1em 1.2em 1.3em}.ds-pcards.ds-pc-center .ds-pcard-b{justify-items:center;text-align:center}"
    + ".ds-pcard h3{margin:0;font-family:var(--ds-font-heading);font-size:1.15rem;line-height:1.3}.ds-pcard p{margin:0}.ds-pcard-price{font-family:var(--ds-font-heading);font-weight:700;font-size:1.25rem}.ds-pcard-text{color:var(--ds-muted)}"
    + ".ds-pcard-tags{display:flex;flex-wrap:wrap;gap:.35em;list-style:none;margin:0;padding:0}.ds-pcard-tags li{font-size:.72rem;font-weight:700;padding:.2em .6em;border-radius:999px;border:1px solid var(--ds-border);color:var(--ds-muted)}"
    + ".ds-pcard .ds-btn{justify-self:start;margin-top:.4em}.ds-pcards.ds-pc-center .ds-btn{justify-self:center}"
    + STUDIO_NOTE_CSS,
  render(w, ctx) {
    const rows = list(slot(w, PRODUCT_CARDS, "items")).filter((r) => str(r.title) || str(r.price) || str(r.text) || asImage(r.image));
    if (!rows.length) {
      ctx.note("product-cards-empty", `${w.id}: no cards yet`);
      return ctx.preview ? `<div${ctx.root("ds-pcards-empty")}>${studioNote("Add your first card: press + Add a card, or Add from my shop, in the panel on the right. Nothing shows on your live page until there is a card.")}</div>` : "";
    }
    const cols = Math.max(1, Math.min(4, Math.round(Number(opt(w, PRODUCT_CARDS, "columns")) || 3)));
    const ratio = String(opt(w, PRODUCT_CARDS, "ratio"));
    const vars: string[] = [];
    if (cols !== 3) vars.push(`--ds-pc-cols:${cols}`);
    if (RATIOS.has(ratio) && ratio !== "4/3") vars.push(`--ds-pc-ratio:${ratio}`);
    if (vars.length) ctx.rule(vars.join(";"));
    const cards = rows.map((r) => {
      const img = asImage(r.image);
      const title = str(r.title);
      const price = str(r.price);
      const text = str(r.text);
      const tags = str(r.tags).split(",").map((t) => t.trim()).filter(Boolean);
      const btn = str(r.button);
      const link = linkOf(r.link) ?? { href: "#" };
      return `<article class="ds-pcard">${img ? pictureHtml({ ...img, alt: img.alt || title }, { ...ctx, aboveFold: false, colShare: ctx.colShare / cols }) : ""}<div class="ds-pcard-b">`
        + `${title ? `<h3>${esc(title)}</h3>` : ""}${price ? `<p class="ds-pcard-price">${esc(price)}</p>` : ""}${text ? `<p class="ds-pcard-text">${esc(text)}</p>` : ""}`
        + `${tags.length ? `<ul class="ds-pcard-tags">${tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}${btn ? `<a class="ds-btn"${linkAttrs(link)}>${esc(btn)}</a>` : ""}</div></article>`;
    }).join("");
    return `<div${ctx.root(`ds-pcards${opt(w, PRODUCT_CARDS, "align") === "center" ? " ds-pc-center" : ""}`)}>${cards}</div>`;
  },
};

/* ══════════════════════════════════════════════════════════════════════════
   Product line items
   ══════════════════════════════════════════════════════════════════════════ */

export interface Line { name: string; description: string; qty: number; qtyText: string; cents: number | null; priceText: string }

/** A typed price as cents ("$1,250.50" → 125050), or null when it is not a number ("Call us"). */
function centsOf(v: string): number | null {
  const t = v.replace(/[$,\s]/g, "");
  if (!t || !/^-?\d*\.?\d+$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}

/** The rows as lines: quantity (1 when empty or not a number) and the price in cents (null = printed as typed, not added). */
export function lineRows(rows: readonly Row[]): Line[] {
  return rows.filter((r) => str(r.name) || str(r.price) || str(r.description)).map((r) => {
    const qtyText = str(r.qty).trim();
    const q = Number(qtyText.replace(/,/g, ""));
    const qty = qtyText && Number.isFinite(q) && q >= 0 ? q : 1;
    const priceText = str(r.price).trim();
    return { name: str(r.name), description: str(r.description), qty, qtyText: qtyText || "1", cents: centsOf(priceText), priceText };
  });
}

/** Quantity times price for each line that has a number for a price, in whole cents. */
export function lineTotalCents(lines: readonly Line[]): number {
  return lines.reduce((sum, l) => sum + (l.cents === null ? 0 : Math.round(l.qty * l.cents)), 0);
}

export const PRODUCT_LINE_ITEMS: WidgetDef = {
  type: "product-line-items", label: "Product line items", group: "General", modes: WEB, elementor: ["product_line_items"],
  hint: "Priced lines laid out like a quote: item, quantity, price and amount, with a total. Add them from your shop or type your own.",
  slots: {
    items: {
      type: "list", label: "Lines", addLabel: "+ Add a line",
      item: {
        name: { type: "text", label: "Item" },
        description: { type: "text", label: "Description (optional)" },
        qty: { type: "text", label: "Quantity", placeholder: "1" },
        price: { type: "text", label: "Price each", placeholder: "45.00" },
      },
      default: [{ name: "Your product or service", description: "", qty: "1", price: "0.00" }],
    },
    totalLabel: { type: "text", label: "Total row words", default: "Total" },
  },
  options: {
    qty: { label: "Show the quantity and amount columns", type: "bool", default: true },
    total: { label: "Show the total", type: "bool", default: true },
  },
  parts: {
    head: { label: "Column names", selector: "thead th", kind: "text" },
    name: { label: "Item names", selector: "td b", kind: "text" },
    description: { label: "Descriptions", selector: "td small", kind: "text" },
    cell: { label: "Rows", selector: "tbody td", kind: "box" },
    total: { label: "Total row", selector: "tfoot tr", kind: "box" },
  },
  css: ".ds-lines{overflow-x:auto}.ds-lines-t{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.ds-lines-t th,.ds-lines-t td{padding:.7em .8em;border-bottom:1px solid var(--ds-border);text-align:right;vertical-align:top}"
    + ".ds-lines-t thead th{font-size:.78rem;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--ds-muted)}.ds-lines-t th:first-child,.ds-lines-t td:first-child{text-align:left}"
    + ".ds-lines-t td b{display:block;font-weight:600}.ds-lines-t td small{display:block;color:var(--ds-muted);font-size:.875rem}.ds-lines-t tfoot th,.ds-lines-t tfoot td{border-bottom:0;border-top:2px solid var(--ds-text);font-family:var(--ds-font-heading);font-weight:700;font-size:1.1rem}.ds-lines-t tfoot th{text-align:right}"
    + "@media (max-width:767px){.ds-lines-t thead{position:absolute;left:-9999px}.ds-lines-t,.ds-lines-t tbody,.ds-lines-t tfoot{display:block}.ds-lines-t tbody tr{display:block;padding:.6em 0;border-bottom:1px solid var(--ds-border)}"
    + ".ds-lines-t tbody td{display:flex;justify-content:space-between;gap:1em;padding:.15em 0;border:0}.ds-lines-t tbody td::before{content:attr(data-l);color:var(--ds-muted)}.ds-lines-t tbody td:first-child{display:block}.ds-lines-t tbody td:first-child::before{content:none}.ds-lines-t tbody td:empty{display:none}"
    + ".ds-lines-t tfoot tr{display:flex;justify-content:space-between;padding-top:.6em}.ds-lines-t tfoot th,.ds-lines-t tfoot td{padding:0;border-top:0}.ds-lines-t tfoot{border-top:2px solid var(--ds-text);margin-top:.2em}}"
    + STUDIO_NOTE_CSS,
  render(w, ctx) {
    const lines = lineRows(list(slot(w, PRODUCT_LINE_ITEMS, "items")));
    if (!lines.length) {
      ctx.note("product-lines-empty", `${w.id}: no lines yet`);
      return ctx.preview ? `<div${ctx.root("ds-lines-empty")}>${studioNote("Add your first line: press + Add a line, or Add from my shop, in the panel on the right. Nothing shows on your live page until there is a line.")}</div>` : "";
    }
    const withQty = opt(w, PRODUCT_LINE_ITEMS, "qty") !== false;
    const head = `<th scope="col">Item</th>${withQty ? '<th scope="col">Qty</th>' : ""}<th scope="col">Price</th>${withQty ? '<th scope="col">Amount</th>' : ""}`;
    const body = lines.map((l) => {
      const price = l.cents === null ? esc(l.priceText) : usd(l.cents);
      const amount = l.cents === null ? "" : usd(Math.round(l.qty * l.cents));
      return `<tr><td data-l="Item"><b>${esc(l.name)}</b>${l.description ? `<small>${esc(l.description)}</small>` : ""}</td>${withQty ? `<td data-l="Qty">${esc(l.qtyText)}</td>` : ""}<td data-l="Price">${price}</td>${withQty ? `<td data-l="Amount">${amount}</td>` : ""}</tr>`;
    }).join("");
    const foot = opt(w, PRODUCT_LINE_ITEMS, "total") !== false
      ? `<tfoot><tr><th scope="row" colspan="${withQty ? 3 : 1}">${esc(str(slot(w, PRODUCT_LINE_ITEMS, "totalLabel")) || "Total")}</th><td>${usd(lineTotalCents(lines))}</td></tr></tfoot>` : "";
    return `<div${ctx.root("ds-lines")}><table class="ds-lines-t"><thead><tr>${head}</tr></thead><tbody>${body}</tbody>${foot}</table></div>`;
  },
};

/* ══════════════════════════════════════════════════════════════════════════
   Custom field
   ══════════════════════════════════════════════════════════════════════════ */

export interface CustomFieldDef {
  key: string;
  label: string;
  /** Where it may be picked: a web page keeps a business fact; an email also has the recipient's. */
  where: ("website" | "email")[];
  /** The merge tag LUMEN fills in an email (design/email/mergeTags.ts), when there is one. */
  tag?: string;
  /** A contact's own value: an email needs words for a contact who has none. */
  personal?: boolean;
  /** What the value links to on a web page. */
  link?: "tel" | "mailto" | "url";
}

/** THE list. The offer: "pick one database field (customer, service location, business)". */
export const CUSTOM_FIELDS: readonly CustomFieldDef[] = [
  { key: "business.name", label: "Business: name", where: ["website", "email"], tag: "my business name" },
  { key: "business.phone", label: "Business: phone", where: ["website", "email"], tag: "business phone", link: "tel" },
  { key: "business.email", label: "Business: email", where: ["website", "email"], link: "mailto" },
  { key: "business.address", label: "Business: address", where: ["website", "email"], tag: "address" },
  { key: "business.city", label: "Business: city", where: ["website", "email"], tag: "business city" },
  { key: "business.website", label: "Business: website", where: ["website", "email"], tag: "website", link: "url" },
  { key: "business.owner", label: "Business: owner's name", where: ["website", "email"], tag: "owner name" },
  { key: "business.hours", label: "Business: opening hours", where: ["website", "email"] },
  { key: "contact.first_name", label: "Contact: first name", where: ["email"], tag: "first name", personal: true },
  { key: "contact.last_name", label: "Contact: last name", where: ["email"], tag: "last name", personal: true },
  { key: "contact.full_name", label: "Contact: full name", where: ["email"], tag: "full name", personal: true },
  { key: "contact.email", label: "Contact: email", where: ["email"], tag: "email", personal: true },
  { key: "contact.phone", label: "Contact: phone", where: ["email"], tag: "phone", personal: true },
  { key: "contact.company", label: "Contact: company", where: ["email"], tag: "company", personal: true },
  { key: "contact.city", label: "Contact: city", where: ["email"], tag: "city", personal: true },
];

export const customFieldOf = (key: string): CustomFieldDef => CUSTOM_FIELDS.find((f) => f.key === key) ?? CUSTOM_FIELDS[0];
const shortLabel = (f: CustomFieldDef) => f.label.replace(/^[^:]+:\s*/, "").replace(/^./, (c) => c.toUpperCase());
const BUSINESS_KEYS = CUSTOM_FIELDS.filter((f) => !f.personal).map((f) => f.key);
const CONTACT_KEYS = CUSTOM_FIELDS.filter((f) => f.personal).map((f) => f.key);

/**
 * What a Custom field puts in an EMAIL: the merge tag (with the fallback for a
 * contact's own field), or, for a business fact LUMEN has no tag for, the
 * value kept on the widget. Never a tag LUMEN does not know.
 */
export function customFieldEmailText(content: Record<string, SlotValue | undefined>): string {
  const f = customFieldOf(str(content.field) || "contact.first_name");
  if (!f.tag) return str(content.value).trim();
  const fallback = str(content.fallback).replace(/[{}|]/g, "").trim();
  return f.personal && fallback ? `{{${f.tag}|${fallback}}}` : `{{${f.tag}}}`;
}

export const CUSTOM_FIELD: WidgetDef = {
  type: "custom-field", label: "Custom field", group: "General", modes: ["website", "email"], elementor: ["custom_field"],
  hint: "One fact from your records, styled like text: your business's phone or address on a page, or each contact's first name in an email.",
  slots: {
    field: { type: "choice", label: "Field", default: "business.name", choices: CUSTOM_FIELDS.map((f) => ({ value: f.key, label: f.label })) },
    label: { type: "text", label: "Words before it (optional)", placeholder: "Call us" },
    value: { type: "text", label: "Value", when: { key: "field", is: BUSINESS_KEYS }, help: "What prints. Fill from my business details reads it from your records; you can change it here." },
    fallback: { type: "text", label: "If a contact has none, say", placeholder: "there", when: { key: "field", is: CONTACT_KEYS } },
  },
  options: {
    link: { label: "A phone, an email or a website is a link people can tap", type: "bool", default: true, modes: ["website"] },
  },
  parts: { label: { label: "Words before it", selector: "b", kind: "text", modes: ["website"] }, value: { label: "Value", selector: "span,a", kind: "text", modes: ["website"] } },
  css: ".ds-cf{margin:0}.ds-cf b{font-weight:600}.ds-cf a{color:inherit}" + STUDIO_NOTE_CSS,
  render(w, ctx) {
    const f = customFieldOf(str(slot(w, CUSTOM_FIELD, "field")));
    const label = str(w.content.label).trim();
    const value = str(w.content.value).trim() || (f.key === "business.name" ? str(ctx.site?.name).trim() : "");
    if (!value || f.personal) {
      const why = f.personal ? `${shortLabel(f)} is a contact's own detail: it only works in an email` : `${shortLabel(f)}: not filled in yet`;
      ctx.note("custom-field", `${w.id}: ${why}`);
      return ctx.preview ? `<div${ctx.root("ds-cf-empty")}>${studioNote(`${why}. Type it in Value, or press Fill from my business details, in the panel on the right. It stays off your live page until then.`)}</div>` : "";
    }
    const linked = opt(w, CUSTOM_FIELD, "link") !== false ? f.link : undefined;
    const tel = value.replace(/[^\d+]/g, "");
    const url = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    const shown = linked === "tel" && tel ? `<a href="tel:${esc(tel)}">${esc(value)}</a>`
      : linked === "mailto" && /^[^\s@]+@[^\s@]+$/.test(value) ? `<a href="mailto:${esc(value)}">${esc(value)}</a>`
      : linked === "url" ? `<a href="${esc(safeHref(url))}">${esc(value)}</a>`
      : `<span>${esc(value)}</span>`;
    return `<p${ctx.root("ds-cf")}>${label ? `<b>${esc(label)}</b> ` : ""}${shown}</p>`;
  },
};

/* ══════════════════════════════════════════════════════════════════════════
   Login
   ══════════════════════════════════════════════════════════════════════════ */

export const LOGIN: WidgetDef = {
  type: "login", label: "Login", group: "Site", modes: WEB, elementor: ["login"],
  cssNeeds: ["button"],
  hint: "A Sign in box for your customers. The button opens your customer app's own sign-in page; your website never takes a password itself.",
  slots: {
    title: { type: "text", label: "Title", default: "Customer sign in" },
    body: { type: "text", label: "Words", default: "See your appointments, quotes and invoices in one place.", multiline: true },
    button: { type: "text", label: "Button words", default: "Sign in" },
    link: { type: "link", label: "Sign-in page address (your customer app)" },
  },
  options: {
    align: { label: "Line up", type: "select", default: "start", choices: [{ value: "start", label: "Start" }, { value: "center", label: "Center" }] },
    boxed: { label: "Draw it as a card", type: "bool", default: true },
  },
  parts: { title: { label: "Title", selector: "h3", kind: "text" }, text: { label: "Words", selector: "p", kind: "text" }, button: { label: "Button", selector: ".ds-btn", kind: "box" } },
  css: ".ds-login{display:grid;gap:.6em;justify-items:start;padding:1.5em;border:1px solid var(--ds-border);border-radius:var(--ds-radius-lg);background:var(--ds-surface)}:where(.ds-col,.ds-box)>.ds-login{max-width:28em}"
    + ".ds-login h3{margin:0;font-family:var(--ds-font-heading);font-size:1.25rem}.ds-login p{margin:0;color:var(--ds-muted)}.ds-login.ds-lg-center{justify-items:center;text-align:center}.ds-login.ds-lg-plain{padding:0;border:0;background:none}"
    + STUDIO_NOTE_CSS,
  render(w, ctx) {
    const link = linkOf(w.content.link);
    const title = str(slot(w, LOGIN, "title"));
    const body = str(slot(w, LOGIN, "body"));
    const cls = `ds-login${opt(w, LOGIN, "align") === "center" ? " ds-lg-center" : ""}${opt(w, LOGIN, "boxed") === false ? " ds-lg-plain" : ""}`;
    if (!link || link.href === "#") {
      ctx.note("login", `${w.id}: Login is not set up yet (no sign-in page address), so it is left off the live page`);
      return ctx.preview ? `<div${ctx.root(cls)}>${title ? `<h3>${esc(title)}</h3>` : ""}${studioNote("Not set up yet. Add your customer app's sign-in address in the panel on the right (Use my customer app fills it in). Visitors do not see this box until you do.")}</div>` : "";
    }
    return `<div${ctx.root(cls)}>${title ? `<h3>${esc(title)}</h3>` : ""}${body ? `<p>${esc(body)}</p>` : ""}<a class="ds-btn"${linkAttrs(link)}>${esc(str(slot(w, LOGIN, "button")) || "Sign in")}</a></div>`;
  },
};

export const OFFERED_WIDGETS: WidgetDef[] = [OFF_CANVAS, POSTS_CAROUSEL, PRODUCT_CARDS, PRODUCT_LINE_ITEMS, CUSTOM_FIELD, LOGIN];
