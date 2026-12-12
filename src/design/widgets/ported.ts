/**
 * design/widgets/ported.ts — the widgets the older WordPress-page builder
 * (src/builder) offered and Design Studio did not have (register
 * D-OFFER-NOT-IN-DESIGN-STUDIO, 26 Nov 2026). WORK_PROCESS section 9 (Gate D):
 * a replacement screen never drops a feature without Brandon's own yes, so each
 * is ported here from its old definition, field for field (the list is
 * scopes-and-research/PARITY_STUDIO_OLD_WIDGETS_2026-11-26.md; what is not
 * ported is in test/fixtures/STUDIO_OFFER_LATER_2026-11-26.json with its reason).
 *
 *   Book now             the Button's twin: goes to the business's booking page
 *                        (OLIVER). Website, landing page and email.
 *   OLIVER invoice       the door to the customer's invoices in the customer
 *                        app, with the business's details and Book again. A
 *                        static site never shows an invoice itself: the invoice
 *                        is behind the customer app's sign-in.
 *   Pay button           Elementor's Stripe Button: ONE product of the OLIVER
 *                        shop, paid on OLIVER Payments (the shop's own checkout,
 *                        oliver-api /public/shop/:key/checkout). The server
 *                        prices the order; the page sends a price id and a count.
 *   Text path            words along a wave, an arc, a circle, a line, an oval
 *                        or a spiral, as real SVG text.
 *   Table of contents    the page's own headings as a list; its script turns
 *                        each line into a link that jumps to its heading.
 *   Facebook page,       Facebook's own frames (no script of theirs on the page).
 *   Facebook embed
 *   Hotspot              one picture with numbered points that each open words.
 *   Sitemap              every page of the site as links, in columns.
 *   Author box           picture, name, a few lines, a button.
 *   Post navigation      the story before and the story after.
 *   Price list           a row per item with its price on the right, like a menu
 *                        (website, landing page and email).
 *   Posts (email)        the stories the author adds, as cards an inbox draws.
 *
 * Everything works without its script except the Pay button (a payment needs
 * one) and the Table of contents' jump links (the list itself is in the HTML).
 */
import { esc, safeHref } from "../html";
import { asImage, pictureHtml } from "../images";
import { cssColor } from "../tokens";
import { getShopContext, type ShopProductSnapshot } from "../shopContext";
import type { DesignDoc, SlotValue, WidgetNode } from "../schema";
import { BUTTON, linkAttrs, linkOf, numOpt } from "./basic";
import { list, opt, slot, str, type RenderCtx, type WidgetDef } from "./types";

const WEB: WidgetDef["modes"] = ["website"];
type Row = Record<string, SlotValue | undefined>;

/** A line only the author sees, in the Studio's preview (never on a published page). */
const studioNote = (words: string) => `<p class="ds-studio-note">${esc(words)}</p>`;
const STUDIO_NOTE_CSS = ".ds-studio-note{margin:0;padding:.8em 1em;border:1px dashed var(--ds-border);border-radius:var(--ds-radius);color:var(--ds-muted);font-size:.875rem}";
/** A real address (never the Button's empty "#"). */
const realLink = (v: unknown) => { const l = linkOf(v); return l && l.href.trim() && l.href.trim() !== "#" ? l : null; };
const isOn = (w: WidgetNode, def: WidgetDef, k: string) => opt(w, def, k) !== false;

const LOOK = { label: "Look", type: "select" as const, default: "primary", choices: [{ value: "primary", label: "Filled" }, { value: "outline", label: "Outline" }, { value: "ghost", label: "Text only" }] };
const SIZE = { label: "Size", type: "select" as const, default: "m", choices: [{ value: "xs", label: "Extra small" }, { value: "s", label: "Small" }, { value: "m", label: "Medium" }, { value: "l", label: "Large" }, { value: "xl", label: "Extra large" }] };
const btnClass = (variant: string, size: string) => `ds-btn${variant === "outline" || variant === "ghost" ? ` ds-${variant}` : ""}${["xs", "s", "l", "xl"].includes(size) ? ` ds-${size}` : ""}`;

/* ══════════════════════════════════════════════════════════════════════════
   Book now
   ══════════════════════════════════════════════════════════════════════════ */

export const BOOK_NOW: WidgetDef = {
  type: "book-now", label: "Book now", group: "Basic", modes: ["website", "email"], elementor: ["book_now", "ia_book_now"],
  cssNeeds: ["button"],
  hint: "A button that takes people straight to your booking page. Use my booking page fills in the address.",
  slots: {
    label: { type: "text", label: "Words", default: "Book now" },
    link: { type: "link", label: "Booking page address", help: "Use my booking page, below, fills this in from your OLIVER booking page." },
    icon: { type: "icon", label: "Icon" },
  },
  options: {
    variant: LOOK,
    size: SIZE,
    iconPosition: { ...BUTTON.options!.iconPosition, modes: WEB },
    iconGap: { ...BUTTON.options!.iconGap, modes: WEB },
    iconSize: { ...BUTTON.options!.iconSize, modes: WEB },
  },
  css: STUDIO_NOTE_CSS,
  render(w, ctx) {
    const link = realLink(w.content.link);
    const label = str(slot(w, BOOK_NOW, "label")) || "Book now";
    if (!link) {
      ctx.note("book-now", `${w.id}: Book now is not set up yet (no booking page address), so it is left off the live page`);
      return ctx.preview ? `<div${ctx.root("ds-booknow-empty")}>${studioNote("Not set up yet. Press Use my booking page in the panel on the right, or paste your booking page address. Visitors do not see this button until you do.")}</div>` : "";
    }
    // The Button draws it: one look, one set of sizes, one icon rule.
    return BUTTON.render({ ...w, content: { ...w.content, label, link } }, ctx);
  },
};

/**
 * "Use my booking page": the business's booking address, book.<host>/<business>/ (where a visitor picks the page,
 * the service and the time), as the older Book Now linked it (arion-api brandContext bookingUrlFor). Read from the
 * business's live booking pages (oliver-api GET /booking/pages; lib/bookingLinks spells each page's address as
 * <base>/<business>/<page>). "" when the business has no live booking page.
 */
export function bookingAddress(pages: unknown): string {
  const list = Array.isArray(pages) ? pages : Array.isArray((pages as { data?: unknown } | null)?.data) ? (pages as { data: unknown[] }).data : [];
  const live = (list as { is_active?: boolean; is_main?: boolean; url?: string | null }[]).filter((p) => p && p.is_active !== false && /^https?:\/\//.test(String(p.url ?? "")));
  const url = String((live.find((p) => p.is_main) ?? live[0])?.url ?? "");
  if (!url) return "";
  try {
    const u = new URL(url);
    const business = u.pathname.split("/").filter(Boolean)[0];
    return business ? `${u.origin}/${business}/` : "";
  } catch { return ""; }
}

/* ══════════════════════════════════════════════════════════════════════════
   OLIVER invoice
   ══════════════════════════════════════════════════════════════════════════ */

export const OLIVER_INVOICE: WidgetDef = {
  type: "oliver-invoice", label: "OLIVER invoice", group: "Site", modes: WEB, elementor: ["ia_oliver_invoice"],
  cssNeeds: ["button"],
  hint: "Where a customer goes to see and pay their invoice: a card with your details, a button to your customer app and a Book again button.",
  slots: {
    logo: { type: "image", label: "Business logo (empty = your Brand kit logo)", heading: "Business information" },
    name: { type: "text", label: "Business name (empty = your site's name)" },
    phone: { type: "text", label: "Phone number" },
    email: { type: "text", label: "Email address" },
    title: { type: "text", label: "Title", default: "Your invoice", heading: "Invoice" },
    body: { type: "text", label: "Words", default: "See what you owe and pay online in your customer account.", multiline: true },
    button: { type: "text", label: "Button words", default: "View and pay your invoice" },
    link: { type: "link", label: "Customer app address", help: "Use my customer app, below, fills this in." },
    bookAgainText: { type: "text", label: "Book again words", default: "Schedule your next service", heading: "Book again" },
    bookAgainLink: { type: "link", label: "Book again address", help: "Use my booking page, below, fills this in." },
  },
  options: {
    showBookAgain: { label: "Show the Book again button", type: "bool", default: true },
    accent: { label: "Accent color (the rule and the buttons)", type: "color", default: "", tab: "style", section: "Style" },
  },
  parts: {
    name: { label: "Business name", selector: ".ds-inv-name", kind: "text" },
    contact: { label: "Phone and email", selector: ".ds-inv-contact", kind: "text" },
    title: { label: "Title", selector: "h3", kind: "text" },
    text: { label: "Words", selector: ".ds-inv-text", kind: "text" },
    button: { label: "Buttons", selector: ".ds-btn", kind: "box" },
  },
  css: ".ds-inv{display:grid;gap:1em;padding:1.5em;border:1px solid var(--ds-border);border-radius:var(--ds-radius-lg);background:var(--ds-surface)}:where(.ds-col,.ds-box)>.ds-inv{max-width:34em}"
    + ".ds-inv-head{display:flex;gap:1em;align-items:center;justify-content:space-between;padding-bottom:.9em;border-bottom:2px solid var(--ds-inv-accent,var(--ds-action))}.ds-inv-who{display:flex;gap:.8em;align-items:center;min-width:0}.ds-inv-who img{height:2.5em;width:auto;max-width:8em;object-fit:contain}"
    + ".ds-inv-name{display:block;font-family:var(--ds-font-heading);font-weight:700}.ds-inv-contact{display:block;font-size:.875rem;color:var(--ds-muted);overflow-wrap:anywhere}.ds-inv-tag{font-size:.75rem;font-weight:700;letter-spacing:.08em;color:var(--ds-inv-accent,var(--ds-action))}"
    + ".ds-inv h3{margin:0;font-family:var(--ds-font-heading);font-size:1.25rem}.ds-inv-text{margin:0;color:var(--ds-muted)}.ds-inv-acts{display:flex;flex-wrap:wrap;gap:.75em}"
    + ".ds-inv .ds-btn{background:var(--ds-inv-accent,var(--ds-action));border-color:var(--ds-inv-accent,var(--ds-action))}.ds-inv .ds-btn.ds-outline{background:none;color:var(--ds-inv-accent,var(--ds-action))}"
    + "@media (max-width:767px){.ds-inv-acts .ds-btn{width:100%;text-align:center}}"
    + STUDIO_NOTE_CSS,
  render(w, ctx) {
    const link = realLink(w.content.link);
    const title = str(slot(w, OLIVER_INVOICE, "title"));
    const name = str(w.content.name).trim() || str(ctx.site?.name).trim();
    const contact = [str(w.content.phone).trim(), str(w.content.email).trim()].filter(Boolean).join(" · ");
    const logo = asImage(w.content.logo) ?? (ctx.kit.logo_url ? { src: ctx.kit.logo_url, alt: "" } : null);
    const accent = cssColor(String(opt(w, OLIVER_INVOICE, "accent") || ""));
    if (accent) ctx.rule(`--ds-inv-accent:${accent}`);
    const head = `<div class="ds-inv-head"><div class="ds-inv-who">${logo ? `<img src="${esc(safeHref(logo.src))}" alt="${esc(logo.alt || "")}" loading="lazy">` : ""}<div>${name ? `<span class="ds-inv-name">${esc(name)}</span>` : ""}${contact ? `<span class="ds-inv-contact">${esc(contact)}</span>` : ""}</div></div><span class="ds-inv-tag">INVOICE</span></div>`;
    if (!link) {
      ctx.note("oliver-invoice", `${w.id}: OLIVER invoice is not set up yet (no customer app address), so it is left off the live page`);
      return ctx.preview ? `<div${ctx.root("ds-inv")}>${head}${studioNote("Not set up yet. Press Use my customer app in the panel on the right. Your customers see and pay their invoices in your customer app, after they sign in; this card is the door to it. Visitors do not see it until the address is set.")}</div>` : "";
    }
    const body = str(slot(w, OLIVER_INVOICE, "body"));
    const again = isOn(w, OLIVER_INVOICE, "showBookAgain") ? realLink(w.content.bookAgainLink) : null;
    const acts = `<a class="ds-btn"${linkAttrs(link)}>${esc(str(slot(w, OLIVER_INVOICE, "button")) || "View and pay your invoice")}</a>`
      + (again ? `<a class="ds-btn ds-outline"${linkAttrs(again)}>${esc(str(slot(w, OLIVER_INVOICE, "bookAgainText")) || "Schedule your next service")}</a>` : "");
    return `<div${ctx.root("ds-inv")}>${head}${title ? `<h3>${esc(title)}</h3>` : ""}${body ? `<p class="ds-inv-text">${esc(body)}</p>` : ""}<div class="ds-inv-acts">${acts}</div></div>`;
  },
};

/* ══════════════════════════════════════════════════════════════════════════
   Pay button (Elementor's Stripe Button)
   ══════════════════════════════════════════════════════════════════════════ */

const SHOP_KEY = /^shp_[a-f0-9]{20}$/;
function shopRef(w: WidgetNode, ctx: RenderCtx): { key: string; api: string } | null {
  const extra = (ctx.extras?.shop ?? null) as Partial<{ key: string; apiBase: string }> | null;
  const c = getShopContext();
  const own = str(w.content.shop).trim();
  const key = SHOP_KEY.test(own) ? own : (extra?.key || c.shopKey || "");
  // The shop the page was given when its product was picked (Pick from my shop), so a publish made on a schedule,
  // which has no Studio open to say which shop, still knows it. The Studio's own answer wins when there is one.
  const kept = /^https:\/\/[a-z0-9.-]+(:\d+)?(\/[\w./-]*)?$/i.test(str(w.content.api).trim()) ? str(w.content.api).trim() : "";
  const api = (extra?.apiBase || c.apiBase || kept || "").replace(/\/+$/, "");
  return SHOP_KEY.test(key) && /^https?:\/\//.test(api) ? { key, api } : null;
}

function money(cents: number, currency = "USD"): string {
  const v = (Math.round(cents) / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return currency.toUpperCase() === "USD" ? `$${v}` : `${v} ${currency.toUpperCase()}`;
}

/** "Pick from my shop": one choice per price of the shop (a product with sizes has one per size). */
export function payChoices(products: readonly ShopProductSnapshot[]): { price: string; name: string; amount: string }[] {
  return products.flatMap((p) => p.variants.map((v) => {
    const o = Object.values(v.options ?? {}).filter(Boolean).join(" / ") || str(v.label);
    return { price: v.price_id, name: p.variants.length > 1 && o ? `${p.name}: ${o}` : p.name, amount: money(v.price_cents, v.currency) };
  }));
}

/* ES5, no libraries. The server prices the order from OLIVER's catalog: only the price id and the count go up. */
const PAY_JS = `document.querySelectorAll(".ds-pay[data-shop]").forEach(function(el){
var b=el.querySelector("button"),m=el.querySelector(".ds-pay-msg");if(!b)return;
if(/[?&]order=thanks/.test(location.search)){var t=el.querySelector(".ds-pay-thanks");if(t)t.hidden=false}
b.addEventListener("click",function(){b.disabled=true;if(m)m.hidden=true;
var back=el.getAttribute("data-return"),url=back?new URL(back,location.href).href:location.href.split("#")[0];
fetch(el.getAttribute("data-api")+"/public/shop/"+el.getAttribute("data-shop")+"/checkout",{method:"POST",headers:{"Content-Type":"text/plain"},body:JSON.stringify({items:[{price_id:el.getAttribute("data-price"),qty:+el.getAttribute("data-qty")||1}],return_url:url})})
.then(function(r){return r.json().then(function(j){if(!r.ok||!j||!j.data||!j.data.url)throw new Error((j&&j.message)||"");return j.data})})
.then(function(d){location.href=d.url})
.catch(function(e){b.disabled=false;if(m){m.textContent=e.message||el.getAttribute("data-err")||"That did not work. Please try again.";m.hidden=false}})})});`;

export const PAY_BUTTON: WidgetDef = {
  type: "pay-button", label: "Pay button", group: "Shop", modes: WEB, elementor: ["stripe-button"],
  cssNeeds: ["button"],
  hint: "A Buy now button for one thing you sell. The buyer pays by card on OLIVER Payments and comes back to your page.",
  slots: {
    price: { type: "data", label: "What it sells", default: "" },
    name: { type: "text", label: "Name shown beside the button", help: "Pick from my shop, below, fills in the name and the price." },
    amount: { type: "text", label: "Price shown", placeholder: "$45.00", help: "For reading only. The buyer is charged your shop's own price." },
    label: { type: "text", label: "Button words", default: "Buy now" },
    after: { type: "link", label: "After paying, go to (empty = back to this page)" },
    error: { type: "text", label: "Words when it does not work", default: "Something went wrong. Please try again." },
    shop: { type: "text", label: "Shop (empty = this business's shop)", default: "" },
    api: { type: "data", label: "Shop address (set by Pick from my shop)", default: "" },
  },
  options: {
    qty: { label: "Quantity", type: "number", default: 1, min: 1, max: 99 },
    showWhat: { label: "Show the name and the price beside the button", type: "bool", default: true },
    variant: LOOK,
    size: SIZE,
  },
  parts: {
    name: { label: "Name", selector: ".ds-pay-what b", kind: "text" },
    amount: { label: "Price", selector: ".ds-pay-what span", kind: "text" },
    button: { label: "Button", selector: ".ds-btn", kind: "box" },
  },
  css: ".ds-pay{display:grid;gap:.6em;justify-items:start}.ds-pay-what{margin:0;display:flex;flex-wrap:wrap;gap:.2em .75em;align-items:baseline}.ds-pay-what b{font-family:var(--ds-font-heading)}.ds-pay-what span{font-weight:700}"
    + ".ds-pay .ds-btn{cursor:pointer;font:inherit;font-weight:600}.ds-pay .ds-btn[disabled]{opacity:.6;cursor:progress}.ds-pay-msg{margin:0;color:#b91c1c}.ds-pay-thanks{margin:0;font-weight:700}"
    + STUDIO_NOTE_CSS,
  js: { id: "pay-button", code: PAY_JS },
  render(w, ctx) {
    const shop = shopRef(w, ctx);
    const price = str(w.content.price).trim();
    const label = str(slot(w, PAY_BUTTON, "label")) || "Buy now";
    if (!shop) {
      ctx.note("pay-button", `${w.id}: Pay button is not connected to a shop yet. Open Digital Presence, then Website, then Shop, to set it up.`);
      return ctx.preview ? `<div${ctx.root("ds-pay-empty")}>${studioNote("This Pay button is not connected to a shop yet. Open Digital Presence, then Website, then Shop, to set up your shop, then come back and press Pick from my shop. Visitors do not see the button until then.")}</div>` : "";
    }
    if (!/^[A-Za-z0-9_-]{3,80}$/.test(price)) {
      ctx.note("pay-button", `${w.id}: Pay button has nothing picked to sell, so it is left off the live page`);
      return ctx.preview ? `<div${ctx.root("ds-pay-empty")}>${studioNote("Pick what this button sells: press Pick from my shop in the panel on the right. Visitors do not see the button until then.")}</div>` : "";
    }
    const qty = Math.round(numOpt(opt(w, PAY_BUTTON, "qty"), 1, 99, 1));
    const after = realLink(w.content.after);
    const name = str(w.content.name).trim();
    const amount = str(w.content.amount).trim();
    const what = isOn(w, PAY_BUTTON, "showWhat") && (name || amount) ? `<p class="ds-pay-what">${name ? `<b>${esc(name)}</b>` : ""}${amount ? `<span>${esc(amount)}${qty > 1 ? ` &times; ${qty}` : ""}</span>` : ""}</p>` : "";
    return `<div${ctx.root("ds-pay")} data-shop="${esc(shop.key)}" data-api="${esc(shop.api)}" data-price="${esc(price)}" data-qty="${qty}"${after ? ` data-return="${esc(safeHref(after.href))}"` : ""} data-err="${esc(str(slot(w, PAY_BUTTON, "error")))}">`
      + `${what}<p class="ds-pay-thanks" hidden>Thank you! Your order is in, and a receipt is on its way to your email.</p>`
      + `<button type="button" class="${btnClass(String(opt(w, PAY_BUTTON, "variant")), String(opt(w, PAY_BUTTON, "size")))}">${esc(label)}</button>`
      + `<p class="ds-pay-msg" role="status" hidden></p><noscript><p>Turn on JavaScript to pay here.</p></noscript></div>`;
  },
};

/* ══════════════════════════════════════════════════════════════════════════
   Text path
   ══════════════════════════════════════════════════════════════════════════ */

const TEXT_PATHS: Record<string, { box: string; d: string }> = {
  wave: { box: "0 0 500 140", d: "M10,75 C90,5 165,5 250,75 S410,145 490,75" },
  arc: { box: "0 0 500 140", d: "M10,125 Q250,-45 490,125" },
  circle: { box: "0 0 300 300", d: "M150,150 m-110,0 a110,110 0 1,1 220,0 a110,110 0 1,1 -220,0" },
  line: { box: "0 0 500 70", d: "M10,45 L490,45" },
  oval: { box: "0 0 500 260", d: "M250,130 m-215,0 a215,95 0 1,1 430,0 a215,95 0 1,1 -430,0" },
  spiral: { box: "0 0 300 300", d: "M150,150 m0,-20 a20,20 0 0,1 0,40 a35,35 0 0,1 0,-70 a50,50 0 0,1 0,100 a65,65 0 0,1 0,-130 a80,80 0 0,1 0,160 a95,95 0 0,1 0,-190 a110,110 0 0,1 0,220" },
};

export const TEXT_PATH: WidgetDef = {
  type: "text-path", label: "Text path", group: "Basic", modes: WEB, elementor: ["text-path"],
  hint: "A line of words that follows a curve: a wave, an arc, a circle, a line, an oval or a spiral.",
  slots: {
    text: { type: "text", label: "Words", default: "Add your curvy text here" },
    link: { type: "link", label: "Link" },
  },
  options: {
    path: { label: "Path", type: "select", default: "wave", choices: [{ value: "wave", label: "Wave" }, { value: "arc", label: "Arc" }, { value: "circle", label: "Circle" }, { value: "line", label: "Line" }, { value: "oval", label: "Oval" }, { value: "spiral", label: "Spiral" }] },
    align: { label: "Line up", type: "select", default: "start", choices: [{ value: "start", label: "Start" }, { value: "center", label: "Center" }, { value: "end", label: "End" }] },
    direction: { label: "Text direction", type: "select", default: "", choices: [{ value: "", label: "Default" }, { value: "ltr", label: "Left to right" }, { value: "rtl", label: "Right to left" }] },
    showPath: { label: "Show the path", type: "bool", default: false },
    size: { label: "Text size (1 to 100)", type: "number", default: 22, min: 6, max: 100, tab: "style", section: "Text path" },
    start: { label: "Starting point (%)", type: "number", default: 0, min: 0, max: 100, tab: "style", section: "Text path" },
    // 600px to start with (clicked 26 Nov 2026: as wide as a 1200px column the words drew 50px tall); 0 = as wide as its column.
    width: { label: "Width (px, 0 = as wide as its column)", type: "number", default: 600, min: 0, max: 1600, tab: "style", section: "Text path" },
    pathColor: { label: "Path color", type: "color", default: "", tab: "style", section: "Path" },
    pathWidth: { label: "Path thickness (px)", type: "number", default: 1, min: 1, max: 20, tab: "style", section: "Path" },
  },
  parts: { text: { label: "Words", selector: "text", kind: "text" } },
  css: ".ds-tp{display:flex}.ds-tp svg{display:block;width:100%;max-width:var(--ds-tp-w,100%);height:auto;overflow:visible}.ds-tp.ds-tp-center{justify-content:center}.ds-tp.ds-tp-end{justify-content:flex-end}"
    + ".ds-tp text{fill:currentColor;font-family:var(--ds-font-heading)}.ds-tp a{color:inherit;text-decoration:none}.ds-tp-line{fill:none;stroke:none}.ds-tp-line.ds-tp-show{stroke:var(--ds-tp-line,var(--ds-border));stroke-width:var(--ds-tp-lw,1)}"
    + STUDIO_NOTE_CSS,
  render(w, ctx) {
    const text = str(slot(w, TEXT_PATH, "text")).trim();
    if (!text) {
      ctx.note("text-path", `${w.id}: no words yet`);
      return ctx.preview ? `<div${ctx.root("ds-tp-empty")}>${studioNote("Type the words in the panel on the right. Nothing shows on your live page until there are words.")}</div>` : "";
    }
    const kind = String(opt(w, TEXT_PATH, "path"));
    const p = TEXT_PATHS[kind] ?? TEXT_PATHS.wave;
    const size = numOpt(opt(w, TEXT_PATH, "size"), 6, 100, 22);
    const start = numOpt(opt(w, TEXT_PATH, "start"), 0, 100, 0);
    const width = Math.round(numOpt(opt(w, TEXT_PATH, "width"), 0, 1600, 600));
    const dir = String(opt(w, TEXT_PATH, "direction"));
    const align = String(opt(w, TEXT_PATH, "align"));
    const show = opt(w, TEXT_PATH, "showPath") === true;
    const vars: string[] = [];
    if (width) vars.push(`--ds-tp-w:${width}px`);
    const lineColor = cssColor(String(opt(w, TEXT_PATH, "pathColor") || ""));
    if (show && lineColor) vars.push(`--ds-tp-line:${lineColor}`);
    const lw = numOpt(opt(w, TEXT_PATH, "pathWidth"), 1, 20, 1);
    if (show && lw !== 1) vars.push(`--ds-tp-lw:${lw}`);
    if (vars.length) ctx.rule(vars.join(";"));
    const pid = `${w.id}-path`;
    const link = realLink(w.content.link);
    const words = `<text font-size="${size}"${dir === "rtl" || dir === "ltr" ? ` direction="${dir}"` : ""}><textPath href="#${esc(pid)}" startOffset="${start}%">${esc(text)}</textPath></text>`;
    return `<div${ctx.root(`ds-tp${align === "center" ? " ds-tp-center" : align === "end" ? " ds-tp-end" : ""}`)}><svg xmlns="http://www.w3.org/2000/svg" viewBox="${p.box}" role="img" aria-label="${esc(text)}">`
      + `<path id="${esc(pid)}" d="${p.d}" class="ds-tp-line${show ? " ds-tp-show" : ""}"/>${link ? `<a${linkAttrs(link)}>${words}</a>` : words}</svg></div>`;
  },
};

/* ══════════════════════════════════════════════════════════════════════════
   Table of contents
   ══════════════════════════════════════════════════════════════════════════ */

/** The page's Heading widgets from h2 down to `deepest`, in page order (the list a page draws before its script runs). */
export function tocEntries(doc: Pick<DesignDoc, "sections">, deepest: number): { text: string; level: number }[] {
  const out: { text: string; level: number }[] = [];
  const visit = (ws: WidgetNode[] | undefined) => (ws ?? []).forEach((w) => {
    if (w.type === "heading") {
      const m = /^h([2-6])$/.exec(String(w.options?.level ?? "h2"));
      const text = str(w.content?.text).trim();
      if (m && text && Number(m[1]) <= deepest) out.push({ text, level: Number(m[1]) });
    }
    visit(w.children);
  });
  for (const s of doc.sections ?? []) for (const c of s.columns ?? []) visit(c.widgets);
  return out;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Plain text of a heading's inner HTML: tags off, entities decoded, white space collapsed (what the page's script reads as textContent). */
function headingText(inner: string): string {
  return inner.replace(/<[^>]*>/g, "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") { const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) && n > 0 ? String.fromCodePoint(n) : m; }
    return ENTITIES[e.toLowerCase()] ?? m;
  }).replace(/\s+/g, " ").trim();
}

/**
 * The page's real h2-h6 (a Heading widget, a Text widget's own headings, a card's title: anything the page draws),
 * in page order, for a Table of contents that can only know them once the page is built. Same rule as the published
 * page's script (every heading in <main> that is not inside a Table of contents).
 */
export function headingsInHtml(html: string, deepest: number): { text: string; level: number }[] {
  const bare = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<nav\b[^>]*\bds-toc\b[^>]*>[\s\S]*?<\/nav>/g, "");
  const out: { text: string; level: number }[] = [];
  for (const m of bare.matchAll(/<h([2-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)) {
    const text = headingText(m[2]);
    if (text && Number(m[1]) <= deepest) out.push({ text, level: Number(m[1]) });
  }
  return out;
}

/** The compiler's last step on <main>: each Table of contents' list is made from the headings the built page really has (none found: the list it drew from the Heading widgets stays). The markers never leave. */
export function fillTocs(main: string): string {
  if (!main.includes("<!--ds-toc:")) return main;
  return main.replace(/<!--ds-toc:(ol|ul)\|([01])\|(\d)-->([\s\S]*?)<!--\/ds-toc-->/g, (_m, tag: "ol" | "ul", nested: string, deep: string, drawn: string) => {
    const rows = headingsInHtml(main, Number(deep));
    return rows.length ? tocList(rows, tag, nested === "1") : drawn;
  });
}

/** Nested lists: a deeper heading sits inside the one above it. */
function tocList(rows: { text: string; level: number }[], tag: "ol" | "ul", nested: boolean, top = true): string {
  if (!rows.length) return "";
  const cls = top ? ' class="ds-toc-list"' : "";
  if (!nested) return `<${tag}${cls}>${rows.map((r) => `<li>${esc(r.text)}</li>`).join("")}</${tag}>`;
  const base = Math.min(...rows.map((r) => r.level));
  let html = `<${tag}${cls}>`;
  for (let i = 0; i < rows.length;) {
    let j = i + 1;
    while (j < rows.length && rows[j].level > base) j++;
    html += `<li>${esc(rows[i].text)}${tocList(rows.slice(i + 1, j), tag, true, false)}</li>`;
    i = j;
  }
  return `${html}</${tag}>`;
}

/* ES5. Rebuilds the list from the headings really on the page (a Text widget's own headings too), gives each an id, links to it. */
const TOC_JS = `document.querySelectorAll(".ds-toc").forEach(function(t){
var list=t.querySelector(".ds-toc-list"),root=document.querySelector("main")||document.body,tag=t.getAttribute("data-list")==="ul"?"ul":"ol",flat=t.hasAttribute("data-flat"),used={};
var hs=[].filter.call(root.querySelectorAll(t.getAttribute("data-tags")||"h2,h3"),function(h){return !t.contains(h)&&h.textContent.replace(/\\s+/g,"")});
var d=t.querySelector("details"),mq=t.getAttribute("data-closed");if(d&&mq&&window.matchMedia&&window.matchMedia(mq).matches)d.removeAttribute("open");
if(!list||!hs.length)return;
function slug(s){var b=s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"section",n=b,i=2;while(used[n]||document.getElementById(n))n=b+"-"+i++;used[n]=1;return n}
var top=document.createElement(tag);top.className="ds-toc-list";var stack=[{l:0,el:top}];
hs.forEach(function(h){var l=+h.tagName.charAt(1);if(!h.id)h.id=slug(h.textContent);else used[h.id]=1;
var li=document.createElement("li"),a=document.createElement("a");a.href="#"+h.id;a.textContent=h.textContent.replace(/\\s+/g," ").trim();li.appendChild(a);
if(flat){top.appendChild(li);return}
while(stack.length>1&&stack[stack.length-1].l>=l)stack.pop();
var p=stack[stack.length-1];if(p.li){var sub=p.li.querySelector(tag);if(!sub){sub=document.createElement(tag);p.li.appendChild(sub)}sub.appendChild(li)}else top.appendChild(li);
stack.push({l:l,li:li})});
list.parentNode.replaceChild(top,list)});`;

const TOC_DEPTH: Record<string, number> = { h2: 2, h3: 3, h4: 4, h5: 5, h6: 6 };
const TOC_CLOSED: Record<string, string> = { phone: "(max-width:767px)", tablet: "(max-width:1024px)", always: "all" };

export const TABLE_OF_CONTENTS: WidgetDef = {
  type: "table-of-contents", label: "Table of contents", group: "General", modes: WEB, elementor: ["table-of-contents"],
  hint: "A list of this page's own headings. Each one is a link that jumps to it.",
  slots: {
    title: { type: "text", label: "Title", default: "Table of contents" },
    empty: { type: "text", label: "Words when the page has no headings", default: "No headings were found on this page." },
  },
  options: {
    deepest: { label: "List headings down to", type: "select", default: "h3", choices: [{ value: "h2", label: "Heading 2 only" }, { value: "h3", label: "Heading 3" }, { value: "h4", label: "Heading 4" }, { value: "h5", label: "Heading 5" }, { value: "h6", label: "Heading 6" }] },
    marker: { label: "Marker", type: "select", default: "numbers", choices: [{ value: "numbers", label: "Numbers" }, { value: "bullets", label: "Bullets" }, { value: "none", label: "None" }] },
    titleTag: { label: "Title size", type: "select", default: "h4", choices: [{ value: "h2", label: "Heading 2" }, { value: "h3", label: "Heading 3" }, { value: "h4", label: "Heading 4" }, { value: "h5", label: "Heading 5" }, { value: "h6", label: "Heading 6" }, { value: "div", label: "Plain words" }] },
    nested: { label: "Smaller headings sit inside the one above them", type: "bool", default: true, section: "More" },
    fold: { label: "The box can be folded shut", type: "bool", default: true, section: "More" },
    closedOn: { label: "It starts folded shut on", type: "select", default: "never", choices: [{ value: "never", label: "Never" }, { value: "phone", label: "A phone" }, { value: "tablet", label: "A tablet and a phone" }, { value: "always", label: "Every screen" }], section: "More", when: { key: "fold", is: [true] } },
    wrap: { label: "Long headings wrap onto the next line", type: "bool", default: true, section: "More" },
  },
  parts: {
    box: { label: "Box", selector: "&", kind: "box" },
    title: { label: "Title", selector: ".ds-toc-title", kind: "text" },
    links: { label: "Lines", selector: ".ds-toc-list", kind: "text" },
  },
  css: ".ds-toc{padding:1.1em 1.3em;border:1px solid var(--ds-border);border-radius:var(--ds-radius);background:var(--ds-surface)}.ds-toc-title{margin:0;font-family:var(--ds-font-heading);font-weight:700;font-size:1.1rem}.ds-toc summary{cursor:pointer}"
    + ".ds-toc-list{margin:.7em 0 0;padding-left:1.4em;display:grid;gap:.35em}.ds-toc-list ol,.ds-toc-list ul{margin:.35em 0 0;padding-left:1.3em;display:grid;gap:.3em}.ds-toc a{color:inherit}.ds-toc.ds-toc-plain .ds-toc-list,.ds-toc.ds-toc-plain .ds-toc-list ul{list-style:none;padding-left:0}.ds-toc.ds-toc-plain .ds-toc-list ul{padding-left:1em}"
    + ".ds-toc.ds-toc-nowrap li{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ds-toc-empty{margin:.6em 0 0;color:var(--ds-muted)}",
  js: { id: "table-of-contents", code: TOC_JS },
  render(w, ctx) {
    const deep = TOC_DEPTH[String(opt(w, TABLE_OF_CONTENTS, "deepest"))] ?? 3;
    const marker = String(opt(w, TABLE_OF_CONTENTS, "marker"));
    const tag = marker === "numbers" ? "ol" : "ul";
    const nested = isOn(w, TABLE_OF_CONTENTS, "nested");
    const fold = isOn(w, TABLE_OF_CONTENTS, "fold");
    const title = str(slot(w, TABLE_OF_CONTENTS, "title")) || "Table of contents";
    const tt = String(opt(w, TABLE_OF_CONTENTS, "titleTag"));
    const titleTag = /^h[2-6]$/.test(tt) ? tt : "div";
    const rows = tocEntries(ctx.doc, deep);
    const tags = Array.from({ length: deep - 1 }, (_, i) => `h${i + 2}`).join(",");
    const list = rows.length ? tocList(rows, tag, nested) : `<p class="ds-toc-empty ds-toc-list">${esc(str(slot(w, TABLE_OF_CONTENTS, "empty")))}</p>`;
    // The compiler swaps this list for every heading really on the page (fillTocs), the way the published page's own script does.
    const body = `<!--ds-toc:${tag}|${nested ? 1 : 0}|${deep}-->${list}<!--/ds-toc-->`;
    const closed = fold ? TOC_CLOSED[String(opt(w, TABLE_OF_CONTENTS, "closedOn"))] ?? "" : "";
    const cls = `ds-toc${marker === "none" ? " ds-toc-plain" : ""}${isOn(w, TABLE_OF_CONTENTS, "wrap") ? "" : " ds-toc-nowrap"}`;
    const head = fold
      ? `<details open><summary class="ds-toc-title"${titleTag !== "div" ? ` role="heading" aria-level="${titleTag.slice(1)}"` : ""}>${esc(title)}</summary>${body}</details>`
      : `<${titleTag} class="ds-toc-title">${esc(title)}</${titleTag}>${body}`;
    return `<nav${ctx.root(cls)} aria-label="${esc(title)}" data-tags="${tags}"${tag === "ul" ? ' data-list="ul"' : ""}${nested ? "" : " data-flat"}${closed ? ` data-closed="${esc(closed)}"` : ""}>${head}</nav>`;
  },
};

/* ══════════════════════════════════════════════════════════════════════════
   Facebook page and Facebook embed
   ══════════════════════════════════════════════════════════════════════════ */

/** Only a real facebook.com address is ever framed. */
function facebookUrl(raw: unknown): string {
  const s = str(raw).trim();
  try {
    const u = new URL(s);
    return u.protocol === "https:" && /^(www\.|m\.|web\.)?facebook\.com$/i.test(u.hostname) && u.pathname.length > 1 ? u.href : "";
  } catch { return ""; }
}
const FB_CSS = ".ds-fb{max-width:100%}.ds-fb iframe{display:block;max-width:100%;border:0;overflow:hidden}.ds-fb.ds-fb-center iframe{margin-inline:auto}" + STUDIO_NOTE_CSS;
const fbFrame = (src: string, width: number, height: number, title: string, full: boolean) =>
  `<iframe src="${esc(src)}" width="${width}" height="${height}" title="${esc(title)}" loading="lazy" scrolling="no" frameborder="0"${full ? " allowfullscreen" : ""} allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"></iframe>`;
const FB_ALIGN = { label: "Line up", type: "select" as const, default: "start", choices: [{ value: "start", label: "Start" }, { value: "center", label: "Center" }] };

export const FACEBOOK_PAGE: WidgetDef = {
  type: "facebook-page", label: "Facebook page", group: "General", modes: WEB, elementor: ["facebook-page"],
  hint: "Your Facebook page on your page: its posts, its events or a message button. Facebook draws it, so visitors see what is on Facebook now.",
  slots: { url: { type: "text", label: "Your Facebook page address", placeholder: "https://www.facebook.com/yourpage" } },
  options: {
    tabs: { label: "Layout", type: "select", default: "timeline", choices: [{ value: "timeline", label: "Timeline" }, { value: "events", label: "Events" }, { value: "messages", label: "Messages" }] },
    smallHeader: { label: "Small header", type: "bool", default: false },
    cover: { label: "Cover photo", type: "bool", default: true },
    facepile: { label: "Profile photos of people who like it", type: "bool", default: true },
    cta: { label: "The page's own button", type: "bool", default: true },
    height: { label: "Height (px)", type: "number", default: 500, min: 70, max: 1500 },
    width: { label: "Width (px, 180 to 500)", type: "number", default: 340, min: 180, max: 500 },
    align: FB_ALIGN,
  },
  css: FB_CSS,
  render(w, ctx) {
    const url = facebookUrl(w.content.url);
    if (!url) {
      ctx.note("facebook", `${w.id}: no Facebook page address yet, so it is left off the live page`);
      return ctx.preview ? `<div${ctx.root("ds-fb-empty")}>${studioNote("Paste your Facebook page address (it starts with https://www.facebook.com/) in the panel on the right. Nothing shows on your live page until then.")}</div>` : "";
    }
    const o = (k: string) => opt(w, FACEBOOK_PAGE, k);
    const tabs = ["timeline", "events", "messages"].includes(String(o("tabs"))) ? String(o("tabs")) : "timeline";
    const width = Math.round(numOpt(o("width"), 180, 500, 340));
    const height = Math.round(numOpt(o("height"), 70, 1500, 500));
    const src = `https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(url)}&tabs=${tabs}&width=${width}&height=${height}&small_header=${o("smallHeader") === true}&hide_cover=${o("cover") === false}&show_facepile=${o("facepile") !== false}&hide_cta=${o("cta") === false}&adapt_container_width=true`;
    return `<div${ctx.root(`ds-fb${o("align") === "center" ? " ds-fb-center" : ""}`)}>${fbFrame(src, width, height, "Facebook page", false)}</div>`;
  },
};

export const FACEBOOK_EMBED: WidgetDef = {
  type: "facebook-embed", label: "Facebook embed", group: "General", modes: WEB, elementor: ["facebook-embed"],
  hint: "One post, video or comment from Facebook, shown on your page.",
  slots: { url: { type: "text", label: "Address of the post, video or comment", placeholder: "https://www.facebook.com/yourpage/posts/…" } },
  options: {
    kind: { label: "Type", type: "select", default: "post", choices: [{ value: "post", label: "Post" }, { value: "video", label: "Video" }, { value: "comment", label: "Comment" }] },
    fullPost: { label: "Show the post's words too", type: "bool", default: false, when: { key: "kind", is: ["post", "video"] } },
    parent: { label: "Show the comment it answers", type: "bool", default: false, when: { key: "kind", is: ["comment"] } },
    allowFull: { label: "Allow full screen", type: "bool", default: true, when: { key: "kind", is: ["video"] } },
    autoplay: { label: "Play by itself", type: "bool", default: false, when: { key: "kind", is: ["video"] } },
    captions: { label: "Captions", type: "bool", default: false, when: { key: "kind", is: ["video"] } },
    width: { label: "Width (px)", type: "number", default: 500, min: 220, max: 750 },
    height: { label: "Height (px)", type: "number", default: 480, min: 120, max: 1500 },
    align: FB_ALIGN,
  },
  css: FB_CSS,
  render(w, ctx) {
    const url = facebookUrl(w.content.url);
    if (!url) {
      ctx.note("facebook", `${w.id}: no Facebook address yet, so it is left off the live page`);
      return ctx.preview ? `<div${ctx.root("ds-fb-empty")}>${studioNote("Paste the Facebook address of the post, video or comment (it starts with https://www.facebook.com/) in the panel on the right. Nothing shows on your live page until then.")}</div>` : "";
    }
    const o = (k: string) => opt(w, FACEBOOK_EMBED, k);
    const kind = String(o("kind"));
    const width = Math.round(numOpt(o("width"), 220, 750, 500));
    const height = Math.round(numOpt(o("height"), 120, 1500, 480));
    const href = `href=${encodeURIComponent(url)}`;
    const src = kind === "video"
      ? `https://www.facebook.com/plugins/video.php?${href}&show_text=${o("fullPost") === true}&width=${width}&autoplay=${o("autoplay") === true}&allowfullscreen=${o("allowFull") !== false}&show_captions=${o("captions") === true}`
      : kind === "comment"
        ? `https://www.facebook.com/plugins/comment_embed.php?${href}&include_parent=${o("parent") === true}&width=${width}`
        : `https://www.facebook.com/plugins/post.php?${href}&show_text=${o("fullPost") === true}&width=${width}`;
    return `<div${ctx.root(`ds-fb${o("align") === "center" ? " ds-fb-center" : ""}`)}>${fbFrame(src, width, height, kind === "video" ? "Facebook video" : kind === "comment" ? "Facebook comment" : "Facebook post", kind === "video" && o("allowFull") !== false)}</div>`;
  },
};

/* ══════════════════════════════════════════════════════════════════════════
   Hotspot
   ══════════════════════════════════════════════════════════════════════════ */

const pct = (v: unknown, dflt: number) => { const n = Number(v); return Math.round(Math.max(0, Math.min(100, v === "" || v === undefined || v === null || !Number.isFinite(n) ? dflt : n)) * 10) / 10; };

export const HOTSPOT: WidgetDef = {
  type: "hotspot", label: "Hotspot", group: "Media", modes: WEB, elementor: ["hotspot"],
  hint: "One picture with numbered points on it. Each point opens a few words about that part of the picture.",
  slots: {
    image: { type: "image", label: "Picture" },
    spots: {
      type: "list", label: "Points", addLabel: "+ Add a point",
      item: {
        label: { type: "text", label: "Name" },
        body: { type: "text", label: "Words", multiline: true },
        x: { type: "number", label: "From the left (%)" },
        y: { type: "number", label: "From the top (%)" },
        link: { type: "link", label: "Link (optional)" },
      },
      default: [{ label: "A point", body: "A few words about this part of the picture.", x: 50, y: 50 }],
    },
  },
  options: {
    trigger: { label: "The words show", type: "select", default: "click", choices: [{ value: "click", label: "When the point is pressed" }, { value: "hover", label: "When the pointer is over the point" }, { value: "always", label: "Always" }] },
    position: { label: "The words sit", type: "select", default: "top", choices: [{ value: "top", label: "Above the point" }, { value: "right", label: "To its right" }, { value: "bottom", label: "Below it" }, { value: "left", label: "To its left" }] },
    animation: { label: "The points", type: "select", default: "expand", choices: [{ value: "expand", label: "Send out a ring" }, { value: "beat", label: "Beat softly" }, { value: "none", label: "Stay still" }] },
    numbers: { label: "Number the points", type: "bool", default: true },
  },
  parts: {
    picture: { label: "Picture", selector: "img", kind: "picture" },
    dot: { label: "Points", selector: ".ds-hs-dot", kind: "box" },
    tip: { label: "Words box", selector: ".ds-hs-tip", kind: "box" },
  },
  css: ".ds-hs{position:relative;margin:0;display:inline-block;max-width:100%}.ds-hs>img,.ds-hs>picture img{display:block;width:100%;height:auto}.ds-hs-spots{list-style:none;margin:0;padding:0}.ds-hs-spots>li{position:absolute;transform:translate(-50%,-50%)}"
    + ".ds-hs-dot{display:grid;place-items:center;width:1.9em;height:1.9em;border-radius:50%;border:2px solid #fff;background:var(--ds-action);color:var(--ds-on-action);font-size:.9rem;font-weight:700;line-height:1;cursor:pointer;list-style:none;padding:0;box-shadow:0 1px 6px rgba(0,0,0,.35)}.ds-hs-dot::-webkit-details-marker{display:none}.ds-hs-dot:focus-visible{outline:3px solid var(--ds-accent);outline-offset:2px}"
    + ".ds-hs-tip{position:absolute;z-index:3;width:max-content;max-width:min(16em,70vw);padding:.6em .8em;border-radius:var(--ds-radius);background:var(--ds-bg);color:var(--ds-text);border:1px solid var(--ds-border);box-shadow:0 6px 24px rgba(0,0,0,.18);font-size:.9rem;text-align:left}.ds-hs-tip b{display:block}.ds-hs-tip p{margin:.2em 0 0}.ds-hs-tip a{display:inline-block;margin-top:.3em}"
    + ".ds-hs-top .ds-hs-tip{bottom:calc(100% + .5em);left:50%;transform:translateX(-50%)}.ds-hs-bottom .ds-hs-tip{top:calc(100% + .5em);left:50%;transform:translateX(-50%)}.ds-hs-right .ds-hs-tip{left:calc(100% + .5em);top:50%;transform:translateY(-50%)}.ds-hs-left .ds-hs-tip{right:calc(100% + .5em);top:50%;transform:translateY(-50%)}"
    + ".ds-hs-hover .ds-hs-tip{display:none}.ds-hs-hover li:hover .ds-hs-tip,.ds-hs-hover li:focus-within .ds-hs-tip{display:block}.ds-hs-spots>li:hover,.ds-hs-spots>li:focus-within,.ds-hs-spots>li:has(details[open]){z-index:4}"
    + "@media (prefers-reduced-motion:no-preference){.ds-hs-expand .ds-hs-dot{animation:ds-hs-ring 2s infinite}.ds-hs-beat .ds-hs-dot{animation:ds-hs-beat 1.6s ease-in-out infinite}}@keyframes ds-hs-ring{0%{box-shadow:0 0 0 0 var(--ds-action)}70%,100%{box-shadow:0 0 0 .9em transparent}}@keyframes ds-hs-beat{50%{transform:scale(1.15)}}"
    + STUDIO_NOTE_CSS,
  render(w, ctx) {
    const img = asImage(w.content.image);
    if (!img) {
      ctx.note("hotspot", `${w.id}: no picture yet`);
      return ctx.preview ? `<div${ctx.root("ds-hs-empty")}>${studioNote("Pick the picture in the panel on the right, then place each point by how far it is from the left and from the top. Nothing shows on your live page until there is a picture.")}</div>` : "";
    }
    const o = (k: string) => String(opt(w, HOTSPOT, k));
    const trigger = ["click", "hover", "always"].includes(o("trigger")) ? o("trigger") : "click";
    const pos = ["top", "right", "bottom", "left"].includes(o("position")) ? o("position") : "top";
    const anim = ["expand", "beat"].includes(o("animation")) ? ` ds-hs-${o("animation")}` : "";
    const numbered = opt(w, HOTSPOT, "numbers") !== false;
    const spots = list(slot(w, HOTSPOT, "spots")).map((r: Row, i) => {
      const label = str(r.label).trim() || `Point ${i + 1}`;
      const body = str(r.body).trim();
      const link = realLink(r.link);
      const tip = `<div class="ds-hs-tip"${trigger === "hover" ? ` role="tooltip" id="${esc(w.id)}-t${i + 1}"` : ""}><b>${esc(label)}</b>${body ? `<p>${esc(body)}</p>` : ""}${link ? `<a${linkAttrs(link)}>Learn more</a>` : ""}</div>`;
      const mark = numbered ? String(i + 1) : "";
      const dot = trigger === "click"
        ? `<details><summary class="ds-hs-dot" aria-label="${esc(label)}">${mark}</summary>${tip}</details>`
        : trigger === "hover"
          ? `<button type="button" class="ds-hs-dot" aria-label="${esc(label)}" aria-describedby="${esc(w.id)}-t${i + 1}">${mark}</button>${tip}`
          : `<span class="ds-hs-dot" aria-hidden="true">${mark}</span>${tip}`;
      return `<li style="left:${pct(r.x, 50)}%;top:${pct(r.y, 50)}%">${dot}</li>`;
    }).join("");
    return `<figure${ctx.root(`ds-hs ds-hs-${trigger} ds-hs-${pos}${anim}`)}>${pictureHtml(img, ctx)}${spots ? `<ol class="ds-hs-spots">${spots}</ol>` : ""}</figure>`;
  },
};

/* ══════════════════════════════════════════════════════════════════════════
   Sitemap
   ══════════════════════════════════════════════════════════════════════════ */

/** A page's address on the site (as design/compile.ts pagePathOf; kept here so this file does not import the compiler). */
function pathOfPage(doc: Pick<DesignDoc, "id" | "meta">, index: number): string {
  const slug = String(doc.meta?.slug ?? (index === 0 ? "" : doc.id)).toLowerCase().replace(/[^a-z0-9-/]+/g, "-").replace(/^\/+|\/+$/g, "");
  return slug ? `/${slug}/` : "/";
}
const HEAD_TAGS = [{ value: "h2", label: "Heading 2" }, { value: "h3", label: "Heading 3" }, { value: "h4", label: "Heading 4" }, { value: "h5", label: "Heading 5" }, { value: "h6", label: "Heading 6" }, { value: "div", label: "Plain words" }];
const headTag = (v: unknown, dflt: string) => (/^h[2-6]$/.test(String(v)) ? String(v) : String(v) === "div" ? "div" : dflt);

export const SITEMAP: WidgetDef = {
  type: "sitemap", label: "Sitemap", group: "Site", modes: WEB, elementor: ["sitemap"],
  hint: "Every page of your site as a tidy list of links. It follows your pages: add a page and it is on the list at the next publish.",
  slots: {
    title: { type: "text", label: "Title over the pages", default: "Pages" },
    moreTitle: { type: "text", label: "Title over your own links", default: "More" },
    links: { type: "list", label: "Your own links (optional)", addLabel: "+ Add a link", item: { label: { type: "text", label: "Words" }, link: { type: "link", label: "Goes to" } }, default: [] },
  },
  options: {
    columns: { label: "Columns (one on a phone)", type: "number", default: 4, min: 1, max: 6 },
    titleTag: { label: "Title size", type: "select", default: "h2", choices: HEAD_TAGS },
    bullets: { label: "Bullets", type: "select", default: "disc", choices: [{ value: "disc", label: "Dots" }, { value: "circle", label: "Rings" }, { value: "square", label: "Squares" }, { value: "none", label: "None" }] },
    nofollow: { label: "Ask search engines not to follow these links (nofollow)", type: "bool", default: false },
  },
  parts: { title: { label: "Titles", selector: ".ds-sm-title", kind: "text" }, links: { label: "Links", selector: "li a", kind: "text" } },
  css: ".ds-sitemap{display:grid;gap:1.5em}.ds-sm-title{margin:0 0 .5em;font-family:var(--ds-font-heading);font-size:1.25rem}.ds-sitemap ul{margin:0;padding-left:1.2em;columns:var(--ds-sm-cols,4);column-gap:2em;list-style:var(--ds-sm-dot,disc)}.ds-sitemap li{break-inside:avoid;margin:0 0 .35em}"
    + "@media (max-width:1024px){.ds-sitemap ul{columns:2}}@media (max-width:767px){.ds-sitemap ul{columns:1}}",
  render(w, ctx) {
    const cols = Math.round(numOpt(opt(w, SITEMAP, "columns"), 1, 6, 4));
    const dot = String(opt(w, SITEMAP, "bullets"));
    const vars: string[] = [];
    if (cols !== 4) vars.push(`--ds-sm-cols:${cols}`);
    if (["circle", "square", "none"].includes(dot)) vars.push(`--ds-sm-dot:${dot}`);
    if (vars.length) ctx.rule(vars.join(";"));
    const tag = headTag(opt(w, SITEMAP, "titleTag"), "h2");
    const rel = opt(w, SITEMAP, "nofollow") === true ? ' rel="nofollow"' : "";
    const pages = (ctx.site?.pages ?? [ctx.doc]).map((d, i) => ({ title: str(d.title).trim(), path: pathOfPage(d, i), hidden: (d.meta as { noindex?: boolean } | undefined)?.noindex === true })).filter((p) => p.title && !p.hidden);
    const own = list(slot(w, SITEMAP, "links")).map((r: Row) => ({ label: str(r.label).trim(), link: realLink(r.link) })).filter((r) => r.label && r.link);
    const block = (title: string, lis: string) => (lis ? `<div>${title ? `<${tag} class="ds-sm-title">${esc(title)}</${tag}>` : ""}<ul>${lis}</ul></div>` : "");
    const pageLis = pages.map((p) => `<li><a href="${esc(p.path)}"${p.path === ctx.pagePath ? ' aria-current="page"' : ""}${rel}>${esc(p.title)}</a></li>`).join("");
    const ownLis = own.map((r) => `<li><a href="${esc(safeHref(r.link!.href))}"${r.link!.newTab ? ' target="_blank"' : ""}${rel || (r.link!.newTab ? ' rel="noopener"' : "")}>${esc(r.label)}</a></li>`).join("");
    return `<nav${ctx.root("ds-sitemap")} aria-label="Sitemap">${block(str(slot(w, SITEMAP, "title")), pageLis)}${block(str(slot(w, SITEMAP, "moreTitle")), ownLis)}</nav>`;
  },
};

/* ══════════════════════════════════════════════════════════════════════════
   Author box and Post navigation
   ══════════════════════════════════════════════════════════════════════════ */

export const AUTHOR_BOX: WidgetDef = {
  type: "author-box", label: "Author box", group: "Site", modes: WEB, elementor: ["author-box"],
  cssNeeds: ["button"],
  hint: "Who wrote it: their picture, their name and a line or two about them, with a button to their other posts.",
  slots: {
    avatar: { type: "image", label: "Profile picture" },
    name: { type: "text", label: "Name" },
    bio: { type: "text", label: "About them", multiline: true },
    linkText: { type: "text", label: "Button words", default: "All posts" },
    link: { type: "link", label: "Button goes to" },
  },
  options: {
    layout: { label: "The picture sits", type: "select", default: "left", choices: [{ value: "left", label: "On the left" }, { value: "above", label: "Above" }, { value: "right", label: "On the right" }] },
    align: { label: "Line up the words", type: "select", default: "start", choices: [{ value: "start", label: "Start" }, { value: "center", label: "Center" }, { value: "end", label: "End" }] },
    showAvatar: { label: "Show the picture", type: "bool", default: true },
    showName: { label: "Show the name", type: "bool", default: true },
    nameTag: { label: "Name size", type: "select", default: "h4", choices: HEAD_TAGS },
    showBio: { label: "Show the words about them", type: "bool", default: true },
    showLink: { label: "Show the button", type: "bool", default: false },
    avatarSize: { label: "Picture size (px)", type: "number", default: 80, min: 32, max: 240, tab: "style", section: "Picture" },
  },
  parts: {
    picture: { label: "Picture", selector: ".ds-au-pic", kind: "picture" },
    name: { label: "Name", selector: ".ds-au-name", kind: "text" },
    bio: { label: "About them", selector: ".ds-au-bio", kind: "text" },
    button: { label: "Button", selector: ".ds-btn", kind: "box" },
  },
  css: ".ds-author{display:flex;gap:1.2em;align-items:flex-start}.ds-author.ds-au-right{flex-direction:row-reverse}.ds-author.ds-au-above{flex-direction:column}.ds-author.ds-au-above.ds-au-center{align-items:center}.ds-author.ds-au-above.ds-au-end{align-items:flex-end}"
    + ".ds-au-pic{flex:none;width:var(--ds-au-size,80px);height:var(--ds-au-size,80px);border-radius:50%;object-fit:cover}.ds-au-b{display:grid;gap:.45em;min-width:0;justify-items:start}.ds-au-center .ds-au-b{justify-items:center;text-align:center}.ds-au-end .ds-au-b{justify-items:end;text-align:right}"
    + ".ds-au-name{margin:0;font-family:var(--ds-font-heading);font-size:1.15rem;font-weight:700}.ds-au-bio{margin:0;color:var(--ds-muted)}"
    + "@media (max-width:767px){.ds-author,.ds-author.ds-au-right{flex-direction:column}}"
    + STUDIO_NOTE_CSS,
  render(w, ctx) {
    const on = (k: string) => isOn(w, AUTHOR_BOX, k);
    const img = on("showAvatar") ? asImage(w.content.avatar) : null;
    const name = on("showName") ? str(w.content.name).trim() : "";
    const bio = on("showBio") ? str(w.content.bio).trim() : "";
    const link = opt(w, AUTHOR_BOX, "showLink") === true ? realLink(w.content.link) : null;
    if (!name && !bio && !img) {
      ctx.note("author-box", `${w.id}: no author yet`);
      return ctx.preview ? `<div${ctx.root("ds-author-empty")}>${studioNote("Add the author: a name, a picture and a line or two about them, in the panel on the right. Nothing shows on your live page until then.")}</div>` : "";
    }
    const size = Math.round(numOpt(opt(w, AUTHOR_BOX, "avatarSize"), 32, 240, 80));
    if (size !== 80) ctx.rule(`--ds-au-size:${size}px`);
    const layout = String(opt(w, AUTHOR_BOX, "layout"));
    const align = String(opt(w, AUTHOR_BOX, "align"));
    const tag = headTag(opt(w, AUTHOR_BOX, "nameTag"), "h4");
    const cls = `ds-author ds-au-${["above", "right"].includes(layout) ? layout : "left"}${align === "center" ? " ds-au-center" : align === "end" ? " ds-au-end" : ""}`;
    const pic = img ? `<img class="ds-au-pic" src="${esc(safeHref(img.src))}" alt="${esc(img.alt || str(w.content.name))}" width="${size}" height="${size}" loading="lazy">` : "";
    return `<div${ctx.root(cls)}>${pic}<div class="ds-au-b">${name ? `<${tag} class="ds-au-name">${esc(name)}</${tag}>` : ""}${bio ? `<p class="ds-au-bio">${esc(bio)}</p>` : ""}${link ? `<a class="ds-btn ds-outline ds-s"${linkAttrs(link)}>${esc(str(slot(w, AUTHOR_BOX, "linkText")) || "All posts")}</a>` : ""}</div></div>`;
  },
};

export const POST_NAVIGATION: WidgetDef = {
  type: "post-navigation", label: "Post navigation", group: "Site", modes: WEB, elementor: ["post-navigation"],
  hint: "Two links at the foot of a story: the one before it and the one after it.",
  slots: {
    prevLabel: { type: "text", label: "Words over it", default: "Previous", heading: "The one before" },
    prevTitle: { type: "text", label: "Its title" },
    prevLink: { type: "link", label: "Its address" },
    nextLabel: { type: "text", label: "Words over it", default: "Next", heading: "The one after" },
    nextTitle: { type: "text", label: "Its title" },
    nextLink: { type: "link", label: "Its address" },
  },
  options: {
    showLabel: { label: "Show Previous and Next", type: "bool", default: true },
    showArrow: { label: "Show the arrows", type: "bool", default: true },
    showTitle: { label: "Show the titles", type: "bool", default: true },
    borders: { label: "Lines above and below", type: "bool", default: true },
  },
  parts: {
    label: { label: "Previous and Next", selector: ".ds-pnav-l", kind: "text" },
    title: { label: "Titles", selector: ".ds-pnav-t", kind: "text" },
    arrow: { label: "Arrows", selector: ".ds-pnav-a", kind: "text" },
  },
  css: ".ds-pnav{display:grid;grid-template-columns:1fr 1fr;gap:1.5em}.ds-pnav.ds-pnav-lines{padding:1em 0;border-top:1px solid var(--ds-border);border-bottom:1px solid var(--ds-border)}.ds-pnav a{display:flex;gap:.6em;align-items:center;color:inherit;text-decoration:none;min-width:0}.ds-pnav-next{grid-column:2;justify-content:flex-end;text-align:right}"
    + ".ds-pnav-l{display:block;font-size:.75rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--ds-muted)}.ds-pnav-t{display:block;font-family:var(--ds-font-heading);font-weight:700;overflow-wrap:anywhere}.ds-pnav-a{font-size:1.4rem;line-height:1;color:var(--ds-action)}.ds-pnav a:hover .ds-pnav-t{text-decoration:underline}"
    + "@media (max-width:767px){.ds-pnav{grid-template-columns:1fr}.ds-pnav-next{grid-column:1}}"
    + STUDIO_NOTE_CSS,
  render(w, ctx) {
    const on = (k: string) => isOn(w, POST_NAVIGATION, k);
    const side = (which: "prev" | "next") => {
      const link = realLink(w.content[`${which}Link`]);
      if (!link) return "";
      const label = on("showLabel") ? str(slot(w, POST_NAVIGATION, `${which}Label`)) : "";
      const title = on("showTitle") ? str(w.content[`${which}Title`]).trim() : "";
      const words = `<span>${label ? `<span class="ds-pnav-l">${esc(label)}</span>` : ""}${title ? `<span class="ds-pnav-t">${esc(title)}</span>` : ""}${!label && !title ? `<span class="ds-pnav-t">${which === "prev" ? "Previous" : "Next"}</span>` : ""}</span>`;
      const arrow = on("showArrow") ? `<span class="ds-pnav-a" aria-hidden="true">${which === "prev" ? "&lsaquo;" : "&rsaquo;"}</span>` : "";
      return `<a class="ds-pnav-${which}" href="${esc(safeHref(link.href))}" rel="${which}">${which === "prev" ? arrow + words : words + arrow}</a>`;
    };
    const prev = side("prev");
    const next = side("next");
    if (!prev && !next) {
      ctx.note("post-navigation", `${w.id}: no addresses yet`);
      return ctx.preview ? `<div${ctx.root("ds-pnav-empty")}>${studioNote("Add the address of the story before this one, the one after it, or both, in the panel on the right. Nothing shows on your live page until then.")}</div>` : "";
    }
    return `<nav${ctx.root(`ds-pnav${on("borders") ? " ds-pnav-lines" : ""}`)} aria-label="Posts">${prev}${next}</nav>`;
  },
};

/* ══════════════════════════════════════════════════════════════════════════
   Price list
   ══════════════════════════════════════════════════════════════════════════ */

export const PRICE_LIST: WidgetDef = {
  type: "price-list", label: "Price list", group: "General", modes: ["website", "email"], elementor: ["price-list"],
  hint: "A row per item with its price on the right, like a menu. Each row can have a picture, a line of words and a link.",
  slots: {
    items: {
      type: "list", label: "Items", addLabel: "+ Add an item",
      item: {
        title: { type: "text", label: "Name" },
        price: { type: "text", label: "Price", placeholder: "$45" },
        description: { type: "text", label: "Words (optional)", multiline: true },
        image: { type: "image", label: "Picture (optional)" },
        link: { type: "link", label: "Link (optional)" },
      },
      default: [{ title: "First item", price: "$10", description: "A line about it." }, { title: "Second item", price: "$20", description: "A line about it." }],
    },
  },
  options: {
    separator: { label: "The line between the name and the price", type: "select", default: "dotted", choices: [{ value: "dotted", label: "Dots" }, { value: "solid", label: "A line" }, { value: "dashed", label: "Dashes" }, { value: "double", label: "A double line" }, { value: "none", label: "None" }], modes: WEB },
    titleTag: { label: "Name size", type: "select", default: "span", choices: [{ value: "span", label: "Plain words" }, { value: "h3", label: "Heading 3" }, { value: "h4", label: "Heading 4" }, { value: "h5", label: "Heading 5" }], modes: WEB },
    vAlign: { label: "Beside a picture, the words sit", type: "select", default: "top", choices: [{ value: "top", label: "At the top" }, { value: "center", label: "In the middle" }, { value: "bottom", label: "At the bottom" }] },
    gap: { label: "Space between rows (px)", type: "number", default: 20, min: 0, max: 80 },
    imageWidth: { label: "Picture width (px)", type: "number", default: 80, min: 32, max: 240 },
  },
  parts: {
    title: { label: "Names", selector: ".ds-pl-t", kind: "text" },
    price: { label: "Prices", selector: ".ds-pl-p", kind: "text" },
    description: { label: "Words", selector: ".ds-pl-d", kind: "text" },
    picture: { label: "Pictures", selector: "img", kind: "picture" },
  },
  css: ".ds-pl{list-style:none;margin:0;padding:0;display:grid;gap:var(--ds-pl-gap,20px)}.ds-pl>li{display:flex;gap:1em;align-items:flex-start}.ds-pl.ds-pl-center>li{align-items:center}.ds-pl.ds-pl-bottom>li{align-items:flex-end}"
    + ".ds-pl img{flex:none;width:var(--ds-pl-img,80px);height:auto;border-radius:var(--ds-radius)}.ds-pl-b{flex:1;min-width:0}.ds-pl-h{display:flex;align-items:baseline;gap:.6em}.ds-pl-t{margin:0;font-family:var(--ds-font-heading);font-weight:700;font-size:1.05rem}.ds-pl-t a{color:inherit;text-decoration:none}"
    + ".ds-pl-sep{flex:1;min-width:1em;border-bottom:2px dotted var(--ds-border);transform:translateY(-.25em)}.ds-pl-solid .ds-pl-sep{border-bottom-style:solid}.ds-pl-dashed .ds-pl-sep{border-bottom-style:dashed}.ds-pl-double .ds-pl-sep{border-bottom:4px double var(--ds-border)}.ds-pl-none .ds-pl-sep{border:0}"
    + ".ds-pl-p{font-weight:700;white-space:nowrap}.ds-pl-d{margin:.25em 0 0;color:var(--ds-muted)}"
    + STUDIO_NOTE_CSS,
  render(w, ctx) {
    const rows = list(slot(w, PRICE_LIST, "items")).filter((r: Row) => str(r.title).trim() || str(r.price).trim());
    if (!rows.length) {
      ctx.note("price-list", `${w.id}: no items yet`);
      return ctx.preview ? `<div${ctx.root("ds-pl-empty")}>${studioNote("Add your first item: press + Add an item in the panel on the right. Nothing shows on your live page until there is an item.")}</div>` : "";
    }
    const sep = String(opt(w, PRICE_LIST, "separator"));
    const va = String(opt(w, PRICE_LIST, "vAlign"));
    const tt = String(opt(w, PRICE_LIST, "titleTag"));
    const tag = /^h[3-5]$/.test(tt) ? tt : "span";
    const gap = Math.round(numOpt(opt(w, PRICE_LIST, "gap"), 0, 80, 20));
    const iw = Math.round(numOpt(opt(w, PRICE_LIST, "imageWidth"), 32, 240, 80));
    const vars: string[] = [];
    if (gap !== 20) vars.push(`--ds-pl-gap:${gap}px`);
    if (iw !== 80) vars.push(`--ds-pl-img:${iw}px`);
    if (vars.length) ctx.rule(vars.join(";"));
    const lis = rows.map((r: Row) => {
      const img = asImage(r.image);
      const title = str(r.title).trim();
      const link = realLink(r.link);
      const desc = str(r.description).trim();
      const price = str(r.price).trim();
      return `<li>${img ? `<img src="${esc(safeHref(img.src))}" alt="${esc(img.alt || title)}" width="${iw}" loading="lazy">` : ""}<div class="ds-pl-b"><div class="ds-pl-h"><${tag} class="ds-pl-t">${link ? `<a${linkAttrs(link)}>${esc(title)}</a>` : esc(title)}</${tag}><span class="ds-pl-sep" aria-hidden="true"></span>${price ? `<span class="ds-pl-p">${esc(price)}</span>` : ""}</div>${desc ? `<p class="ds-pl-d">${esc(desc)}</p>` : ""}</div></li>`;
    }).join("");
    return `<ul${ctx.root(`ds-pl ds-pl-${["solid", "dashed", "double", "none"].includes(sep) ? sep : "dotted"}${va === "center" || va === "bottom" ? ` ds-pl-${va}` : ""}`)}>${lis}</ul>`;
  },
};

/* ══════════════════════════════════════════════════════════════════════════
   Posts in an email (the offer's ia_posts for the newsletter)
   ══════════════════════════════════════════════════════════════════════════ */

export const EMAIL_POSTS: WidgetDef = {
  type: "email-posts", label: "Posts", group: "General", modes: ["email"], elementor: ["ia_posts"],
  hint: "Your stories as cards in the email: a picture, a title, a line or two and a link to read the rest. You add each one.",
  slots: {
    posts: {
      type: "list", label: "Stories", addLabel: "+ Add a story",
      item: {
        title: { type: "text", label: "Title" },
        excerpt: { type: "text", label: "Summary", multiline: true },
        image: { type: "image", label: "Picture" },
        link: { type: "link", label: "Address of the story" },
        date: { type: "text", label: "Date (optional)" },
      },
      default: [],
    },
    more: { type: "text", label: "Read more words", default: "Read more" },
  },
  options: {
    columns: { label: "Stories across (they stack on a phone)", type: "number", default: 1, min: 1, max: 2 },
    showImage: { label: "Show the picture", type: "bool", default: true },
    showExcerpt: { label: "Show the summary", type: "bool", default: true },
    showDate: { label: "Show the date", type: "bool", default: true },
    showMore: { label: "Show the Read more link", type: "bool", default: true },
  },
  parts: { title: { label: "Titles", selector: "h3", kind: "text" }, text: { label: "Summaries", selector: "p", kind: "text" }, link: { label: "Read more", selector: "a.ds-ep-more", kind: "text" } },
  // The web render is only what a page would draw if this ever reached one (Email Studio compiles it with tables).
  css: ".ds-eposts{display:grid;gap:1.5em}.ds-eposts h3{margin:0}.ds-eposts p{margin:.3em 0 0}",
  render(w, ctx) {
    const rows = list(slot(w, EMAIL_POSTS, "posts")).filter((r: Row) => str(r.title).trim());
    if (!rows.length) return "";
    return `<div${ctx.root("ds-eposts")}>${rows.map((r: Row) => { const l = realLink(r.link); return `<article><h3>${l ? `<a${linkAttrs(l)}>${esc(str(r.title))}</a>` : esc(str(r.title))}</h3>${str(r.excerpt) ? `<p>${esc(str(r.excerpt))}</p>` : ""}</article>`; }).join("")}</div>`;
  },
};

export const PORTED_WIDGETS: WidgetDef[] = [BOOK_NOW, OLIVER_INVOICE, PAY_BUTTON, TEXT_PATH, TABLE_OF_CONTENTS, FACEBOOK_PAGE, FACEBOOK_EMBED, HOTSPOT, SITEMAP, AUTHOR_BOX, POST_NAVIGATION, PRICE_LIST, EMAIL_POSTS];

/** A character every inbox draws for a Design Studio icon name (inboxes do not show SVG). Unknown = a dot. */
const EMAIL_GLYPH: Record<string, string> = {
  check: "&#10003;", star: "&#9733;", heart: "&#9829;", phone: "&#9742;", mail: "&#9993;", pin: "&#9873;", clock: "&#9719;", info: "&#8505;", warning: "&#9888;",
  shield: "&#9873;", truck: "&#9873;", snowflake: "&#10052;", leaf: "&#10048;", calendar: "&#9638;", bolt: "&#9889;", "arrow-right": "&#8594;", arrow: "&#8594;", play: "&#9654;", quote: "&#10077;",
  gear: "&#9881;", users: "&#9786;", globe: "&#9737;", search: "&#8981;", menu: "&#9776;", chart: "&#9636;", x: "&#10005;", close: "&#10005;",
};
export function emailGlyph(name: string): string {
  // &#65038; asks for the plain character: without it a phone draws some of these as a color emoji, which ignores the
  // action color (clicked in Newsletter Studio 26 Nov 2026: the bolt came out orange).
  return `${EMAIL_GLYPH[name] ?? "&#9679;"}&#65038;`;
}
