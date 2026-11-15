/**
 * design/widgets/site.ts — the website's own furniture: Site logo, Site
 * title, Menu (with the mobile menu), Form, Posts, Breadcrumbs.
 *
 * Two of these ship a script, and only these two: the menu's open/close on a
 * phone (0.5 KB) and the form's send-without-leaving plus its time check
 * (0.8 KB). Both work without the script: the menu shows as a list, the form
 * posts normally.
 */
import { esc, safeHref } from "../html";
import { asImage, pictureHtml } from "../images";
import { svgIcon } from "../icons";
import { linkAttrs, linkOf } from "./basic";
import { MEGA_CSS, MEGA_ITEM_SLOTS, MEGA_JS, MEGA_CHEVRON, PX_CHEV, megaItemHtml, megaKind, pxBack } from "./megaMenu";
import { TOUCH_ACCORDION_CSS, TOUCH_CSS, TOUCH_DRILL_CSS, TOUCH_JS, TOUCH_LEVELS_CSS, TOUCH_SIMPLE_CSS } from "./phoneMenuStyles";
import { list, opt, optAt, slot, str, type HeaderFacts, type RenderCtx, type WidgetDef } from "./types";
import type { Section, WidgetNode } from "../schema";
import { BRAND } from "../../config/brand";

export const SITE_LOGO: WidgetDef = {
  type: "site-logo", label: "Site logo", group: "Site", modes: ["website", "document", "designhub", "social", "email"], elementor: ["theme-site-logo", "site-logo"],
  hint: "Shows the logo from your Brand kit unless you pick another picture.",
  slots: { image: { type: "image", label: "Logo (empty = Brand kit logo)" }, link: { type: "link", label: "Link", default: { href: "/" } } },
  options: { height: { label: "Height (px)", type: "number", default: 48, min: 16, max: 200 } },
  css: ".ds-logo{display:inline-flex;align-items:center}.ds-logo img{display:block;width:auto;height:var(--ds-logo-h,48px)}",
  render(w, ctx) {
    const h = Math.max(16, Math.min(200, Number(opt(w, SITE_LOGO, "height")) || 48));
    const own = asImage(w.content.image);
    const kitSrc = ctx.kit.logo_url;
    const name = ctx.site?.name ?? ctx.doc.title;
    const img = own ?? (kitSrc ? { src: kitSrc, alt: name, height: h, width: undefined as number | undefined } : null);
    const link = linkOf(slot(w, SITE_LOGO, "link")) ?? { href: "/" };
    if (h !== 48) ctx.rule(`--ds-logo-h:${h}px`);
    if (!img) return `<a${ctx.root("ds-logo ds-logo-text")}${linkAttrs(link)}>${esc(name)}</a>`;
    // Scale the stored size to the chosen height so the box is reserved.
    const width = img.width && img.height ? Math.round((img.width * h) / img.height) : undefined;
    const pic = pictureHtml({ ...img, alt: img.alt || name, width: width ?? img.width, height: width ? h : img.height }, ctx, { noLcp: true, className: "ds-logo-img" });
    return `<a${ctx.root("ds-logo")}${linkAttrs(link)}>${pic}</a>`;
  },
};

export const SITE_TITLE: WidgetDef = {
  type: "site-title", label: "Site title", group: "Site", modes: ["website"], elementor: ["theme-site-title"],
  slots: { text: { type: "text", label: "Words (empty = business name)" } },
  css: ".ds-site-title{font-family:var(--ds-font-heading);font-weight:var(--ds-heading-weight);font-size:1.25rem;color:inherit;text-decoration:none}",
  render(w, ctx) {
    return `<a${ctx.root("ds-site-title")} href="/">${esc(str(w.content.text) || ctx.site?.name || ctx.doc.title)}</a>`;
  },
};

/**
 * The menu stays a row inside `media` (Breakpoint: phones only, or never):
 * undoes the folded look the type CSS gives screens up to 1024px.
 */
function navUnfold(media: string, cls: string): string {
  const n = `.ds-nav:where(.${cls}).ds-js`;
  return `@media ${media}{${n} .ds-nav-tg{display:none}${n}>ul{display:flex;position:static;flex-direction:row;background:none;color:inherit;border:0;border-radius:0;padding:0;min-width:0;box-shadow:none}`
    + `${n} li ul{position:absolute;display:none;padding:.5em 0;background:var(--ds-surface);border:1px solid var(--ds-border);box-shadow:0 10px 30px rgba(0,0,0,.12)}${n} li:hover>ul,${n} li:focus-within>ul{display:block}}`;
}

/* -- The phone menu (approved mockup "Phone menu for AI-built websites", 6 Nov 2026) --
 *
 * Phones only (up to 767px). A Menu in a website's header with "On a phone"
 * set to the full-screen menu turns the header into ONE 56px row that stays
 * at the top: the logo (or the business name in the brand color, never an
 * underlined link) on the left; Call (when the header has a phone number) and
 * Menu, 40px buttons, on the right. The rest of the header (the top bar, the
 * logo, the button) is hidden on a phone; its phone, button and hours move
 * into the open menu. Open: a full-screen menu with the same row and a Close
 * button, the links as big rows (a link's own list folded under it), then the
 * button, "Call <phone>" and the hours at the bottom.
 *
 * Computers and tablets keep the header as it was: every new piece is hidden
 * outside the phone media query, and the CSS and script ship only on a page
 * whose header uses it (extraCss / extraJs "screen").
 */

/** The phone, hours, button and logo a header holds, read from its own widgets (first of each). Pure. */
export function headerFactsOf(sections: Section[]): HeaderFacts {
  const f: HeaderFacts = { phone: "", hours: "", cta: null, logo: null, home: { href: "/" } };
  let ph = false;
  let logo = false;
  const see = (w: WidgetNode) => {
    if (w.type === "phone-hours" && !ph) {
      ph = true;
      f.phone = str(w.content?.phone).trim();
      f.hours = str(w.content?.hours).trim();
    } else if (w.type === "button") {
      const label = str(w.content?.label).trim();
      const link = linkOf(w.content?.link);
      if (label && link && !f.cta) {
        const variant = str(w.options?.variant);
        const size = str(w.options?.size);
        f.cta = { label, link, id: w.id, ...(variant ? { variant } : {}), ...(size ? { size } : {}), ...(w.style?.hideOn?.phone === true ? { phoneHidden: true } : {}) };
      }
      if (label && link && w.options?.phoneMenu === true) (f.menuLinks ??= []).push({ label, link });
    } else if (w.type === "site-logo" && !logo) {
      logo = true;
      f.logo = asImage(w.content?.image);
      f.home = linkOf(w.content?.link) ?? { href: "/" };
      f.logoId = w.style?.hideOn?.phone === true ? undefined : w.id;
    }
    for (const c of w.children ?? []) see(c);
  };
  for (const s of sections ?? []) for (const c of s.columns ?? []) for (const w of c.widgets ?? []) see(w);
  return f;
}

/** The AI build's own Menu in its Main header (arion-api lib/websiteBuilder/studioAdapter.js ids "hdr-menu-<n>"). */
const AI_HEADER_MENU = /^hdr-menu-\d+$/;

/**
 * The phone menu a Menu draws: "screen" (the full-screen one) or "dropdown"
 * (as before). Only in a header. A Menu with the option set keeps what was
 * set; the AI build's header from before the option existed gets "screen"
 * (Brandon, 6 Nov 2026: every AI-built site gets it).
 */
export function phoneMenuOf(w: WidgetNode, ctx: Pick<RenderCtx, "header">): "screen" | "dropdown" {
  if (!ctx.header) return "dropdown";
  // Phone menu > Opens as: Full screen needs the phone row (its Close), so it turns it on (15 Nov 2026).
  if (w.options?.phoneOpens === "screen") return "screen";
  const v = w.options?.phoneMenu;
  if (v === undefined || v === "") return AI_HEADER_MENU.test(w.id) ? "screen" : "dropdown";
  return v === "screen" || v === "button" ? "screen" : "dropdown";
}

/* -- Phone menu styles (approved mockup MOCKUP_PHONE_MENUS_2026-11-15, Brandon, 15 Nov 2026) -- */

export type PhoneStyle = "simple" | "accordion" | "drill";

/**
 * The phone menu's style: the Menu's own choice, or Automatic (the mockup's
 * recommendation, and what a Menu without the setting gets): Drill-down when
 * it has a mega menu, Accordion when it only has drop-downs, Simple for plain
 * links. Pure.
 */
export function phoneStyleOf(w: WidgetNode, items: Record<string, unknown>[]): PhoneStyle {
  const v = w.options?.phoneStyle;
  if (v === "simple" || v === "accordion" || v === "drill") return v;
  if (items.some((r) => megaKind(r) !== "list")) return "drill";
  if (items.some((r) => list((r.children ?? null) as never).length > 0)) return "accordion";
  return "simple";
}

/**
 * How the open phone menu sits: "screen" (it fills the screen, the header's
 * buttons pinned at the bottom) or "panel" (it drops down under the row).
 * Automatic keeps what the Menu did before the setting: full screen with the
 * phone row's Call and Menu, under the row with the header's button, and the
 * drop-down list otherwise. Only in a header; elsewhere it always drops down.
 */
export function phoneOpensOf(w: WidgetNode, ctx: Pick<RenderCtx, "header">): "screen" | "panel" {
  if (!ctx.header) return "panel";
  const v = w.options?.phoneOpens;
  if (v === "screen" || v === "panel") return v;
  if (w.options?.phoneMenu === "button") return "panel";
  return phoneMenuOf(w, ctx) === "screen" ? "screen" : "panel";
}

/**
 * The full-screen phone menu with the header's button in the row in place of Call (IA site mockup,
 * 13 Nov 2026: logo, a small Book a call, Menu). The button keeps its own look (its class); Call
 * moves to the open menu's foot. A header button hidden on a phone lends no class, or the row's
 * copy would hide too.
 */
export function phoneRowButtonHtml(f: HeaderFacts): string {
  const c = f.cta;
  if (!c) return "";
  const variant = c.variant === "outline" || c.variant === "ghost" ? ` ds-${c.variant}` : "";
  const size = c.size && c.size !== "m" ? ` ds-${c.size}` : "";
  const own = c.id && !c.phoneHidden ? ` d-${c.id}` : "";
  return `<a class="ds-btn${variant}${size}${own} ds-pm-btn"${linkAttrs(c.link)}>${esc(c.label)}</a>`;
}

/** Only with "button": the row's button shown on a phone (its own look wins, the Menu's link rule never reaches it). */
export const PHONE_ROW_BUTTON_CSS = ".ds-nav .ds-pm-btn{display:none}@media (max-width:767px){"
  + ".ds-nav.ds-pm.ds-pm-b .ds-pm-btn{display:inline-flex;flex:none;white-space:nowrap;width:auto;margin:0}"
  // The row fills its column and the logo keeps the left edge, whatever the column's Spread or the logo's margin
  // (clicked 15 Nov: a 168 px logo left the row short, and the column's Spread: End pushed it right).
  + ".ds-nav.ds-pm.ds-pm-b{flex:1 1 auto;min-width:0}.ds-nav.ds-pm.ds-pm-b .ds-pm-brand{margin:0 auto 0 0}"
  + ".ds-nav.ds-pm.ds-pm-b .ds-pm-brand img{width:auto;height:auto;max-height:36px;object-fit:contain;object-position:left center}"
  // Open full screen (Phone menu > Opens as), the row is the logo and Close: the button is at the bottom.
  + ".ds-nav.ds-pm.ds-pm-b.ds-open:not(.ds-pm-d) .ds-pm-btn{display:none}}";

/**
 * Phone menu > Opens as: Drop-down panel, on a Menu with the phone row (and what the row with the header's
 * button always did): open, the list drops under the row (the mockup's phone menu), in the page's flow: the
 * row stays, the header stops sticking so a long list scrolls with the page, and the page behind is not locked.
 * Layout at full weight (it must beat the full-screen layer); the looks a Style tab sets weigh one class (item 7 guard).
 */
export const PHONE_PANEL_CSS = "@media (max-width:767px){"
  + ".ds-nav.ds-pm.ds-pm-d.ds-open{position:static;inset:auto;display:flex;flex-wrap:wrap;align-items:center}"
  + ".ds-nav:where(.ds-pm.ds-pm-d.ds-open){z-index:auto;gap:6px;min-height:55px;background:none}"
  + ".ds-nav.ds-pm.ds-pm-d.ds-open .ds-pm-brand{margin:0 auto 0 0}.ds-nav.ds-pm.ds-pm-d.ds-open .ds-pm-btn,.ds-nav.ds-pm.ds-pm-d.ds-open .ds-nav-tg{margin:0}"
  + ".ds-nav.ds-pm.ds-pm-d.ds-open>ul,.ds-nav.ds-pm.ds-pm-d.ds-open .ds-pm-foot{flex:0 0 calc(100% + 24px);margin:0 -12px;overflow:visible}"
  + ".ds-s:has(.ds-pm-d.ds-open){position:relative}html.ds-pm-on:has(.ds-pm-d){overflow:visible}}";

const PM = ".ds-nav.ds-pm";
const PM_OPEN = `${PM}.ds-open`;
/** The phone menu's CSS: outside the phone query it only hides its own new pieces. */
// Hidden with the weight of two classes, over the Menu's own ".ds-nav a{display:inline-block}".
export const PHONE_MENU_CSS = ".ds-nav .ds-pm-brand,.ds-nav .ds-pm-call,.ds-nav .ds-pm-foot,.ds-nav .ds-pm-x{display:none}"
  + "@media (max-width:767px){"
  // The header on a phone: only the menu's row. Its other sections, and the other columns of its row, are hidden (a Cart stays).
  + ":has(>.ds-s .ds-pm)>header.ds-s:not(:has(.ds-pm)),main:has(>.ds-s .ds-pm)>.ds-s:not(:has(.ds-pm)){display:none}"
  + ".ds-s:has(.ds-pm){position:sticky;top:0;z-index:40;padding:0 12px;background:var(--ds-surface);color:var(--ds-text);border-bottom:1px solid var(--ds-border)}"
  + ".ds-s:has(.ds-pm)>.ds-in{display:flex;flex-direction:row;align-items:center;gap:8px}"
  + ".ds-s:has(.ds-pm)>.ds-in>.ds-col:not(:has(.ds-pm,.ds-cart-btn)){display:none}"
  + ".ds-s:has(.ds-pm)>.ds-in>.ds-col:has(.ds-pm){flex:1 1 auto;min-width:0}"
  + ".ds-col:has(.ds-pm)>:not(.ds-pm):not(:has(.ds-pm)){display:none}"
  // Closed: logo or name, Call, Menu.
  // The Menu's own box weighs one class (:where), so its Style tab still wins (the item 7 rule).
  + `.ds-nav:where(.ds-pm){display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-height:55px}${PM}>ul{flex-basis:100%}`
  + `${PM} .ds-pm-brand{display:flex;align-items:center;flex:1 1 0;min-width:0;margin-right:auto;padding:0;color:var(--ds-action);font-family:var(--ds-font-heading);font-weight:800;font-size:1.05rem;line-height:1.2;text-decoration:none}`
  + ".ds-pm-brand>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ds-pm-brand img{display:block;width:auto;height:36px;max-width:100%}"
  + `${PM} .ds-pm-call,${PM}.ds-js .ds-nav-tg{display:inline-flex;align-items:center;justify-content:center;flex:none;width:40px;height:40px;padding:0;border:1px solid var(--ds-border);border-radius:10px;background:var(--ds-surface);color:var(--ds-text)}`
  + `${PM} .ds-nav-tg>.ds-ic{width:22px;height:22px}`
  // Open: the whole screen.
  + `.ds-nav:where(.ds-pm.ds-open){position:fixed;inset:0;z-index:100;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:56px minmax(0,1fr) auto;align-items:center;gap:0;padding:0;background:var(--ds-surface);color:var(--ds-text)}`
  + `${PM_OPEN} .ds-pm-call,${PM_OPEN} .ds-nav-tg>.ds-ic,${PM_OPEN} .ds-sub-i{display:none}`
  + `${PM_OPEN} .ds-pm-brand{grid-area:1/1;margin:0 0 0 12px}${PM_OPEN} .ds-nav-tg{grid-area:1/2;margin-right:12px}${PM_OPEN} .ds-pm-x{display:inline-flex}`
  + `${PM_OPEN}>ul{grid-area:2/1/3/3;align-self:stretch;display:block;position:static;overflow-y:auto;overscroll-behavior:contain;margin:0;padding:8px 0;min-width:0;border:0;border-top:1px solid var(--ds-border);border-radius:0;box-shadow:none;background:none;color:inherit}`
  + `${PM_OPEN}>ul>li>a{display:flex;align-items:center;justify-content:space-between;padding:13px 18px;font-size:16px;font-weight:600;border-bottom:1px solid var(--ds-border)}`
  + `${PM_OPEN}>ul>li:has(>ul)>a::after{content:"";position:static;flex:none;width:8px;height:8px;margin:-4px 4px 0 12px;border:solid currentColor;border-width:0 2px 2px 0;background:none;transform:rotate(45deg)}`
  + `${PM_OPEN} li ul{display:grid;position:static;margin:0;padding:0 0 6px 30px;min-width:0;border:0;border-radius:0;box-shadow:none;background:none}`
  + `${PM_OPEN} li ul a{display:block;padding:9px 0;font-size:14px;font-weight:400}`
  + `${PM_OPEN} .ds-pm-foot{grid-area:3/1/4/3;display:grid;gap:10px;padding:14px 16px;border-top:1px solid var(--ds-border);background:var(--ds-bg)}`
  // The header's buttons (Phone menu > Header buttons at the bottom): one row if they fit, else one under another.
  + `${PM} .ds-pm-fb{display:flex;flex-wrap:wrap;gap:10px}${PM} .ds-pm-fb>a{flex:1 1 auto;white-space:nowrap}`
  + `${PM} .ds-pm-cta{display:block;padding:13px;border-radius:10px;background:var(--ds-action);color:var(--ds-on-action);font-weight:700;text-align:center}`
  + `${PM} .ds-pm-tel{display:block;padding:11px;border:1px solid var(--ds-border);border-radius:10px;color:var(--ds-text);font-weight:600;text-align:center}`
  + `${PM} .ds-pm-hrs{margin:0;font-size:12px;color:var(--ds-muted);text-align:center}`
  + "html.ds-pm-on{overflow:hidden}}";

/**
 * The phone menu's script, after the Menu's own (which opens and closes it,
 * and shuts it on Escape with the focus back on the Menu button): the page
 * behind does not scroll while it is open, a tap on a link closes it, and the
 * focus leaving it closes it (nothing is trapped).
 */
export const PHONE_MENU_JS = `document.querySelectorAll(".ds-nav.ds-pm").forEach(function(n){
var b=n.querySelector(".ds-nav-tg"),r=document.documentElement,mq=window.matchMedia("(max-width:767px)");if(!b)return;
var sync=function(){r.classList.toggle("ds-pm-on",n.classList.contains("ds-open")&&mq.matches);};
var shut=function(){if(!n.classList.contains("ds-open"))return;n.classList.remove("ds-open");b.setAttribute("aria-expanded","false");sync();};
b.addEventListener("click",sync);
document.addEventListener("keydown",function(e){if(e.key==="Escape")sync();});
n.addEventListener("click",function(e){var a=e.target&&e.target.closest?e.target.closest("a"):null;if(a&&mq.matches)shut();});
n.addEventListener("focusout",function(e){if(mq.matches&&e.relatedTarget&&!n.contains(e.relatedTarget))shut();});
if(mq.addEventListener)mq.addEventListener("change",sync);
});`;

export const NAV_MENU: WidgetDef = {
  type: "nav-menu", label: "Menu", group: "Site", modes: ["website"], elementor: ["nav-menu", "mega-menu", "ia_mega_menu", "ia_mobile_menu"],
  hint: "On a phone it folds into a button.",
  slots: {
    items: {
      type: "list", label: "Links",
      item: {
        label: { type: "text", label: "Words" }, link: { type: "link", label: "Goes to" },
        // Mega menus (approved 15 Nov 2026): what a top-level link opens; "Under it" is the plain list's.
        opens: MEGA_ITEM_SLOTS.opens,
        children: { type: "list", label: "Under it", when: { key: "opens", is: ["list"] }, item: { label: { type: "text", label: "Words" }, link: { type: "link", label: "Goes to" } } },
        ...Object.fromEntries(Object.entries(MEGA_ITEM_SLOTS).filter(([k]) => k !== "opens")),
      },
      default: [{ label: "Home", link: { href: "/" } }, { label: "About", link: { href: "/about/" } }, { label: "Contact", link: { href: "/contact/" } }],
    },
    label: { type: "text", label: "Name for screen readers", default: "Main" },
  },
  // Elementor's Nav Menu: Pointer, Submenu indicator, Breakpoint, then Style for the main menu, the dropdown and the toggle button.
  options: {
    align: { label: "Line up", type: "select", default: "end", choices: [{ value: "start", label: "Left" }, { value: "center", label: "Center" }, { value: "end", label: "Right" }] },
    pointer: { label: "Pointer (pointer over a link, and this page's link)", type: "select", default: "text", choices: [{ value: "text", label: "Color only" }, { value: "underline", label: "Underline" }, { value: "overline", label: "Overline" }, { value: "double", label: "Double line" }, { value: "framed", label: "Framed" }, { value: "background", label: "Background" }] },
    indicator: { label: "Mark links that open a list", type: "select", default: "none", choices: [{ value: "none", label: "No mark" }, { value: "chevron", label: "Arrow" }, { value: "plus", label: "Plus" }] },
    breakpoint: { label: "Fold into a button on", type: "select", default: "tablet", choices: [{ value: "tablet", label: "Tablets and phones" }, { value: "phone", label: "Phones only" }, { value: "never", label: "Never" }] },
    // Elementor's Nav Menu "Space between" (15 Nov 2026): the gap between the top links, with a tablet and a phone value.
    space: { label: "Space between links (px, 0 = as the theme)", type: "number", default: 0, min: 0, max: 120, responsive: true },
    // The approved phone menu (6 Nov 2026). Only in a header; computers and tablets do not change.
    phoneMenu: { label: "On a phone (in a header)", type: "select", default: "dropdown", choices: [{ value: "dropdown", label: "The list drops down" }, { value: "screen", label: "One row with Call and Menu; the menu fills the screen" }, { value: "button", label: "One row with the header's button and Menu; the menu fills the screen" }] },
    // Mega menus: how far below the menu the panel opens (mockup Style tab, "The panel").
    megaGap: { label: "Mega menu: space between the menu and its panel (px)", type: "number", default: 0, min: 0, max: 80, section: "Mega menu" },
    // The phone menu's style (approved mockup MOCKUP_PHONE_MENUS_2026-11-15, Brandon, 15 Nov 2026).
    phoneStyle: {
      label: "Style", type: "select", default: "auto", section: "Phone menu", modes: ["website"],
      choices: [{ value: "auto", label: "Automatic" }, { value: "simple", label: "Simple" }, { value: "accordion", label: "Accordion" }, { value: "drill", label: "Drill-down" }],
      help: "Automatic: Drill-down when the menu has a mega menu, Accordion when it only has drop-downs, Simple for plain links. Simple: big plain links. Accordion: opens in place, one at a time. Drill-down: one level at a time, with Back.",
    },
    phoneOpens: {
      label: "Opens as", type: "select", default: "auto", section: "Phone menu", modes: ["website"],
      choices: [{ value: "auto", label: "Automatic" }, { value: "screen", label: "Full screen" }, { value: "panel", label: "Drop-down panel" }],
      help: "Automatic keeps how this menu opened before: full screen with the phone row's Call and Menu, under the row otherwise. Full screen in a header gives the phone one row with the logo and Menu.",
    },
    phoneButtons: { label: "Header buttons at the bottom", type: "bool", default: true, section: "Phone menu", modes: ["website"], help: "The header's button and Call (when the header has a phone number), at the bottom of the open menu." },
  },
  parts: {
    links: { label: "Links", selector: ">ul>li>a", kind: "text" },
    linksHover: { label: "Links (pointer over one)", selector: ">ul>li>a:hover", kind: "text" },
    linkCurrent: { label: "This page's link", selector: "a[aria-current]", kind: "text" },
    pointer: { label: "Pointer line or frame", selector: ">ul>li>a::after", kind: "box" },
    dropdown: { label: "Dropdown", selector: "li ul", kind: "box" },
    dropLinks: { label: "Dropdown links", selector: "li ul a", kind: "text" },
    toggle: { label: "Phone menu button", selector: ".ds-nav-tg", kind: "box" },
    // Mega menus (mockup Style tab): the panel; the left side (two panels); the right side and links.
    megaPanel: { label: "Mega menu: the panel", selector: ".ds-mega-in", kind: "box" },
    megaLeft: { label: "Mega menu: left side", selector: ".ds-mg-l", kind: "box" },
    megaGroupName: { label: "Mega menu: each group's name", selector: ".ds-mg-gn", kind: "text" },
    megaGroupLine: { label: "Mega menu: each group's line", selector: ".ds-mg-gd", kind: "text" },
    megaGroupOn: { label: "Mega menu: the selected group", selector: ".ds-mg-g.ds-on", kind: "box" },
    megaGroupIcon: { label: "Mega menu: group icons", selector: ".ds-mg-g .ds-ic", kind: "icon" },
    megaGroupTile: { label: "Mega menu: the tile behind a group's icon", selector: ".ds-mg-g .ds-mg-ic", kind: "box" },
    megaTitle: { label: "Mega menu: title over the links", selector: ".ds-mg-t", kind: "text" },
    megaDesc: { label: "Mega menu: description", selector: ".ds-mg-d", kind: "text" },
    megaLinks: { label: "Mega menu: link words", selector: ".ds-mg-n,.ds-mc-ls a", kind: "text" },
    megaLinkLine: { label: "Mega menu: the line under each link", selector: ".ds-mg-s", kind: "text" },
    megaLinkIcon: { label: "Mega menu: link icons", selector: ".ds-mg-a .ds-ic", kind: "icon" },
    megaLinkHover: { label: "Mega menu: a link (pointer over it)", selector: ".ds-mg-a:hover .ds-mg-n,.ds-mc-ls a:hover", kind: "text" },
    megaPicture: { label: "Mega menu columns: pictures", selector: ".ds-mc-m img", kind: "picture" },
    megaHeading: { label: "Mega menu columns: headings", selector: ".ds-mc-h", kind: "text" },
    megaBar: { label: "Mega menu: the bar along the bottom", selector: ".ds-mega-bar", kind: "box" },
    // The phone menu (only while it is folded and open: .ds-pxj.ds-open), as heavy as its own looks and written after them.
    phoneBg: { label: "Phone menu: background", selector: "&.ds-pxj.ds-open>ul,&.ds-pxj.ds-open>.ds-pm-foot", kind: "box" },
    phoneLinks: { label: "Phone menu: links", selector: "&.ds-pxj.ds-open>ul>li>a,&.ds-pxj.ds-open .ds-px-go", kind: "text" },
    phoneInner: { label: "Phone menu: groups and links one level in", selector: "&.ds-pxj.ds-open li ul a,&.ds-pxj.ds-open .ds-px-gr,&.ds-pxj.ds-open .ds-mg-a,&.ds-pxj.ds-open .ds-mc-ls a", kind: "text" },
    phoneLines: { label: "Phone menu: divider lines (Color sets the lines)", selector: "&.ds-pxj.ds-open>ul>li::after,&.ds-pxj.ds-open .ds-mg-p::after,&.ds-pxj.ds-open .ds-mc-c::after", kind: "box" },
  },
  extraCss: {
    line: ".ds-nav:where(.ds-pt-line)>ul>li>a{position:relative}.ds-nav:where(.ds-pt-line)>ul>li>a::after{content:'';position:absolute;left:0;right:0;height:2px;background:var(--ds-action);transform:scaleX(0);transition:transform .2s}.ds-nav:where(.ds-pt-line)>ul>li>a:is(:hover,[aria-current])::after{transform:none}"
      + ".ds-nav:where(.ds-pt-underline)>ul>li>a::after{bottom:0}.ds-nav:where(.ds-pt-overline)>ul>li>a::after{top:0}.ds-nav:where(.ds-pt-double)>ul>li>a::after{top:0;bottom:0;height:auto;background:none;border:solid var(--ds-action);border-width:2px 0}@media (prefers-reduced-motion:reduce){.ds-nav:where(.ds-pt-line)>ul>li>a::after{transition:none}}",
    framed: ".ds-nav:where(.ds-pt-framed)>ul>li>a{padding:.35em .7em;border:2px solid transparent;border-radius:var(--ds-radius)}.ds-nav:where(.ds-pt-framed)>ul>li>a:is(:hover,[aria-current]){border-color:var(--ds-action)}",
    background: ".ds-nav:where(.ds-pt-bg)>ul>li>a{padding:.4em .8em;border-radius:var(--ds-radius)}.ds-nav:where(.ds-pt-bg)>ul>li>a:is(:hover,[aria-current]){background:var(--ds-action);color:var(--ds-on-action)}",
    indicator: ".ds-nav .ds-sub-i{margin-left:.35em;font-size:.8em;opacity:.8}",
    phone: navUnfold("(min-width:768px) and (max-width:1024px)", "ds-bp-phone"),
    never: navUnfold("(max-width:1024px)", "ds-bp-never"),
    screen: PHONE_MENU_CSS,
    screenButton: PHONE_ROW_BUTTON_CSS,
    screenPanel: PHONE_PANEL_CSS,
    // Phone menu styles: the shared pieces, then each style's own (written after the phone menu and mega menu CSS).
    touch: TOUCH_CSS,
    touchLevels: TOUCH_LEVELS_CSS,
    touchStyleAccordion: TOUCH_ACCORDION_CSS,
    touchStyleDrill: TOUCH_DRILL_CSS,
    touchStyleSimple: TOUCH_SIMPLE_CSS,
    // Space between (only when set): the gap between the top links.
    space: ".ds-nav:where(.ds-sp)>ul{column-gap:var(--ds-nav-gap,1.4em)}",
    // A desktop drop-down as wide as its longest link on one line, within a sensible width; folded, it wraps as before.
    dropWidth: ".ds-nav li ul{width:max-content;max-width:min(24em,calc(100vw - 32px))}"
      + "@media (max-width:1024px){.ds-nav.ds-js:not(.ds-bp-phone,.ds-bp-never) li ul{width:auto;max-width:none}}"
      + "@media (max-width:767px){.ds-nav.ds-js.ds-bp-phone li ul{width:auto;max-width:none}}",
    // G15: header buttons in the folded menu; hidden wherever the menu is a row of links.
    mega: MEGA_CSS,
    buttons: ".ds-nav>ul>.ds-nav-x{display:none}@media (max-width:1024px){.ds-nav.ds-js:not(.ds-bp-phone,.ds-bp-never)>ul>.ds-nav-x{display:list-item}}@media (max-width:767px){.ds-nav.ds-js.ds-bp-phone>ul>.ds-nav-x,.ds-nav.ds-pm>ul>.ds-nav-x{display:list-item}}",
  },
  extraJs: { screen: { id: "menu-screen", code: PHONE_MENU_JS }, mega: { id: "menu-mega", code: MEGA_JS }, touch: { id: "menu-touch", code: TOUCH_JS } },
  css: ".ds-nav{position:relative}.ds-nav>ul{display:flex;flex-wrap:wrap;gap:.25em 1.4em;list-style:none;margin:0;padding:0;justify-content:var(--ds-nav-j,flex-end)}"
    + ".ds-nav a:where(:not(.ds-btn)){color:inherit;text-decoration:none;font-weight:500;padding:.4em 0;display:inline-block}.ds-nav a:where(:not(.ds-btn)):hover,.ds-nav a[aria-current]{color:var(--ds-action)}"
    + ".ds-nav li{position:relative}.ds-nav li ul{list-style:none;margin:0;padding:.5em 0;position:absolute;top:100%;left:-1em;min-width:14em;background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:var(--ds-radius);box-shadow:0 10px 30px rgba(0,0,0,.12);display:none;z-index:20}"
    + ".ds-nav li ul a{display:block;padding:.45em 1em}.ds-nav li:hover>ul,.ds-nav li:focus-within>ul{display:block}"
    + ".ds-nav-tg{display:none;background:none;border:0;color:inherit;padding:.4em;cursor:pointer}"
    + "@media (max-width:1024px){.ds-nav.ds-js .ds-nav-tg{display:inline-flex}.ds-nav.ds-js>ul{display:none;position:absolute;right:0;top:100%;flex-direction:column;background:var(--ds-surface);color:var(--ds-text);border:1px solid var(--ds-border);border-radius:var(--ds-radius);padding:1em 1.25em;min-width:16em;z-index:30;box-shadow:0 10px 30px rgba(0,0,0,.15)}.ds-nav.ds-open>ul{display:flex}.ds-nav.ds-js li ul{position:static;display:block;border:0;box-shadow:none;padding:0 0 0 1em;background:none}}",
  js: {
    id: "menu",
    code: `document.querySelectorAll(".ds-nav").forEach(function(n){
n.classList.add("ds-js");
var b=n.querySelector(".ds-nav-tg");if(!b)return;
b.addEventListener("click",function(){var o=n.classList.toggle("ds-open");b.setAttribute("aria-expanded",o?"true":"false");});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&n.classList.contains("ds-open")){n.classList.remove("ds-open");b.setAttribute("aria-expanded","false");b.focus();}});
});`,
  },
  render(w, ctx) {
    const align = String(opt(w, NAV_MENU, "align"));
    if (align !== "end") ctx.rule(`--ds-nav-j:${align === "start" ? "flex-start" : "center"}`);
    // Space between (Elementor's): the top links' gap, on every screen and on a tablet or a phone of its own.
    const px = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(120, Math.round(n)) : 0; };
    const sp = px(w.options?.space);
    const spAt = { tablet: px(optAt(w, "space", "tablet")), phone: px(optAt(w, "space", "phone")) };
    if (sp) ctx.rule(`--ds-nav-gap:${sp}px`);
    for (const d of ["tablet", "phone"] as const) if (spAt[d]) ctx.ruleAt?.(d, `--ds-nav-gap:${spAt[d]}px`);
    const pointer = String(opt(w, NAV_MENU, "pointer"));
    const mark = String(opt(w, NAV_MENU, "indicator"));
    const screen = phoneMenuOf(w, ctx) === "screen";
    // The full-screen phone menu folds on a phone: "Never" reads as "Phones only" with it.
    const bp0 = String(opt(w, NAV_MENU, "breakpoint"));
    const bp = screen && bp0 === "never" ? "phone" : bp0;
    const cls = ["ds-nav"];
    if (pointer === "underline" || pointer === "overline" || pointer === "double") { ctx.use?.("line"); cls.push("ds-pt-line", `ds-pt-${pointer}`); }
    if (pointer === "framed") { ctx.use?.("framed"); cls.push("ds-pt-framed"); }
    if (pointer === "background") { ctx.use?.("background"); cls.push("ds-pt-bg"); }
    if (bp === "phone" || bp === "never") { ctx.use?.(bp); cls.push(`ds-bp-${bp}`); }
    if (sp || spAt.tablet || spAt.phone) { ctx.use?.("space"); cls.push("ds-sp"); }
    const rows = list(slot(w, NAV_MENU, "items")) as Record<string, unknown>[];
    const hasMega = rows.some((r) => megaKind(r) !== "list");
    // Arrow marks: a plain drop-down beside a mega menu wears the mega item's own arrow, so one menu has one mark
    // (IA site, 15 Nov 2026: Services showed the arrow icon, About a small triangle).
    const markChar = mark === "chevron" ? (hasMega ? MEGA_CHEVRON : "&#9662;") : mark === "plus" ? "+" : "";
    if (markChar) ctx.use?.("indicator");
    const here = ctx.pagePath;
    const menuId = `${w.id}-m`;
    // The phone menu's style (MOCKUP_PHONE_MENUS_2026-11-15), only on a Menu that folds.
    const folds = screen || bp !== "never";
    const style = folds ? phoneStyleOf(w, rows) : null;
    const levels = style === "accordion" || style === "drill";
    if (style) {
      ctx.use?.("touch");
      if (levels) ctx.use?.("touchLevels");
      ctx.use?.(style === "drill" ? "touchStyleDrill" : style === "accordion" ? "touchStyleAccordion" : "touchStyleSimple");
      cls.push(style === "drill" ? "ds-ps-d" : style === "accordion" ? "ds-ps-a" : "ds-ps-s");
    }
    // The Studio's preview draws the mega menu of the link open in the panel (its words are typed in place);
    // on a phone the menu is drawn open one level in on that link.
    const shown = ctx.preview ? (ctx.extras?.megaOpen ?? null) as { widgetId?: string; index?: number } | null : null;
    const shownAt = shown?.widgetId === w.id && typeof shown.index === "number" ? shown.index : -1;
    let drawnOpen = false;
    let dropdowns = false;
    const top = (r: Record<string, unknown>, i: number): string => {
      if (megaKind(r) === "list") return item(r, i);
      const link = linkOf(r.link) ?? { href: "#" };
      const current = safeHref(link.href) === here ? ' aria-current="page"' : "";
      const pxIn = levels && shownAt === i;
      if (pxIn) drawnOpen = true;
      return megaItemHtml(r as Record<string, never>, i, menuId, ctx, { current, open: shownAt === i, px: levels, pxIn });
    };
    const item = (r: Record<string, unknown>, at?: number): string => {
      const link = linkOf(r.link) ?? { href: "#" };
      const current = safeHref(link.href) === here ? ' aria-current="page"' : "";
      const kids = list((r.children ?? null) as never).map((c) => item(c as Record<string, unknown>)).join("");
      if (kids) dropdowns = true;
      const words = esc(str(r.label));
      const sub = kids && markChar ? `<span class="ds-sub-i" aria-hidden="true">${markChar}</span>` : "";
      if (!(levels && at !== undefined && kids)) return `<li><a${linkAttrs(link)}${current}>${words}${sub}</a>${kids ? `<ul>${kids}</ul>` : ""}</li>`;
      // Accordion or Drill-down: the row that opens the list, Back and the title above it, "All of" under it.
      const sid = `${menuId}-x${at}`;
      const pin = shownAt === at;
      if (pin) drawnOpen = true;
      const own = linkOf(r.link);
      // No "All of" row when one of the links under it already goes to the same page (IA's About > About us, 15 Nov).
      const ownHref = own ? safeHref(own.href) : "";
      const twin = list((r.children ?? null) as never).some((c) => { const l = linkOf((c as Record<string, unknown>).link); return !!l && safeHref(l.href) === ownHref; });
      const all = own && !twin ? `<li class="ds-px-all"><a${linkAttrs(own)}>All of ${words}</a></li>` : "";
      return `<li class="ds-px${pin ? " ds-px-in" : ""}"><a${linkAttrs(link)}${current}>${words}${sub}</a>`
        + `<button class="ds-px-go" type="button" aria-expanded="${pin}" aria-controls="${sid}">${words}${PX_CHEV}</button>`
        + `<ul id="${sid}"><li class="ds-px-hd">${pxBack("Menu")}<p class="ds-px-t">${words}</p></li>${kids}${all}</ul></li>`;
    };
    // The header's buttons marked "Also show it in the phone menu" (G15): rows at the end of the folded list.
    const extraRows = (ctx.header?.menuLinks ?? []).map((m) => `<li class="ds-nav-x"><a${linkAttrs(m.link)}>${esc(m.label)}</a></li>`).join("");
    if (extraRows) ctx.use?.("buttons");
    const f = ctx.header;
    const tel = f ? f.phone.replace(/[^0-9+]/g, "") : "";
    const buttonsOn = !!f && !!style && w.options?.phoneButtons !== false;
    const ctaFoot = buttonsOn && f!.cta && !(f!.menuLinks ?? []).some((m) => m.label === f!.cta!.label) ? f!.cta : null;
    let items = rows.map((r, i) => top(r, i)).join("") + extraRows;
    if (dropdowns) ctx.use?.("dropWidth");
    if (hasMega) {
      ctx.use?.("mega");
      cls.push("ds-mm");
      const gap = Math.max(0, Math.min(80, Number(opt(w, NAV_MENU, "megaGap")) || 0));
      if (gap) ctx.rule(`--ds-mega-gap:${gap}px`);
    }
    // In the preview, a link open one level in shows the phone menu open (the canvas runs no scripts).
    if (drawnOpen) cls.push("ds-open");
    const label = esc(str(slot(w, NAV_MENU, "label")));
    if (!screen || !ctx.header) {
      // The header's buttons at the bottom of a Menu that drops down (phone menu styles): Call, then the button.
      if (buttonsOn && (tel || ctaFoot)) {
        items += `<li class="ds-px-ft">${tel ? `<a href="tel:${esc(tel)}">Call</a>` : ""}${ctaFoot ? `<a class="ds-px-pri"${linkAttrs(ctaFoot.link)}>${esc(ctaFoot.label)}</a>` : ""}</li>`;
      }
      return `<nav${ctx.root(cls.join(" "))} aria-label="${label}"><button class="ds-nav-tg" type="button" aria-expanded="${drawnOpen}" aria-controls="${menuId}" aria-label="Menu">${svgIcon("menu", 26)}</button><ul id="${menuId}">${items}</ul></nav>`;
    }
    ctx.use?.("screen");
    cls.push("ds-pm");
    const hf = ctx.header;
    const name = ctx.site?.name ?? ctx.doc.title;
    const kit = ctx.kit.logo_url ? { src: ctx.kit.logo_url, alt: name, height: 36 } : null;
    const logo = hf.logo ?? kit;
    // "button": the row's logo carries the header Site logo's own class, so its Style (a phone width) applies.
    const logoCls = w.options?.phoneMenu === "button" && hf.cta && hf.logoId && hf.logo ? ` d-${hf.logoId}` : "";
    const brand = `<a class="ds-pm-brand${logoCls}"${linkAttrs(hf.home)}>${logo ? pictureHtml({ ...logo, alt: logo.alt || name }, ctx, { noLcp: true }) : `<span>${esc(name)}</span>`}</a>`;
    // "button": the header's button in the row in place of Call.
    const rowBtn = w.options?.phoneMenu === "button" && hf.cta ? phoneRowButtonHtml(hf) : "";
    if (rowBtn) { ctx.use?.("screenButton"); cls.push("ds-pm-b"); }
    // Opens as a drop-down panel: the list drops under the row.
    if (phoneOpensOf(w, ctx) === "panel") { ctx.use?.("screenPanel"); cls.push("ds-pm-d"); }
    const call = rowBtn ? rowBtn : tel ? `<a class="ds-pm-call" href="tel:${esc(tel)}" aria-label="Call ${esc(hf.phone)}">${svgIcon("phone", 20)}</a>` : "";
    // At the bottom: the header's buttons (Call, then the header's button; one row if they fit), then the hours.
    const btns = buttonsOn ? (tel ? `<a class="ds-pm-tel" href="tel:${esc(tel)}">Call ${esc(hf.phone)}</a>` : "") + (hf.cta ? `<a class="ds-pm-cta"${linkAttrs(hf.cta.link)}>${esc(hf.cta.label)}</a>` : "") : "";
    const foot = (btns ? `<div class="ds-pm-fb">${btns}</div>` : "") + (hf.hours ? `<p class="ds-pm-hrs">${esc(hf.hours)}</p>` : "");
    return `<nav${ctx.root(cls.join(" "))} aria-label="${label}">${brand}${call}<button class="ds-nav-tg" type="button" aria-expanded="${drawnOpen}" aria-controls="${menuId}" aria-label="Menu">${svgIcon("menu", 26)}<span class="ds-pm-x">${svgIcon("x", 22)}</span></button><ul id="${menuId}">${items}</ul>${foot ? `<div class="ds-pm-foot">${foot}</div>` : ""}</nav>`;
  },
};

export const FORM: WidgetDef = {
  type: "form", label: "Form", group: "Forms", modes: ["website"], elementor: ["form", "ia_form", "hostinger-contact-form", "login"],
  cssNeeds: ["button"],
  hint: "Sends to your SPARK contacts. Spam is stopped by a hidden trap field and a time check (more on the server).",
  slots: {
    fields: {
      type: "list", label: "Fields",
      item: {
        label: { type: "text", label: "Label" }, name: { type: "text", label: "Field name" },
        // Picked, never typed (parity spec item 17), with radio, checkboxes and a consent box.
        kind: { type: "choice", label: "Kind", choices: [
          { value: "text", label: "Short text" }, { value: "email", label: "Email" }, { value: "tel", label: "Phone" }, { value: "textarea", label: "Long text" },
          { value: "select", label: "Drop-down list" }, { value: "radio", label: "Pick one (round buttons)" }, { value: "checkbox", label: "Pick any (check boxes)" },
          { value: "acceptance", label: "I agree (one check box)" }, { value: "number", label: "Number" }, { value: "date", label: "Date" },
        ] },
        required: { type: "bool", label: "Required" },
        choices: { type: "text", label: "Choices (for a list, round buttons or check boxes, separated by commas)" },
        placeholder: { type: "text", label: "Placeholder (shown in the empty box)" },
        width: { type: "choice", label: "Width", choices: [{ value: "full", label: "Full row" }, { value: "half", label: "Half (two in a row)" }] },
      },
      default: [
        { label: "Name", name: "name", kind: "text", required: true },
        { label: "Email", name: "email", kind: "email", required: true },
        { label: "Phone", name: "phone", kind: "tel", required: false },
        { label: "How can we help?", name: "message", kind: "textarea", required: false },
      ],
    },
    submit: { type: "text", label: "Button words", default: "Send" },
    thanks: { type: "text", label: "Thank-you words", default: "Thanks! We will be in touch shortly." },
    consent: { type: "text", label: "Consent line (shown under the button)", default: "" },
    purpose: { type: "text", label: "What it is for (contact, quote, newsletter)", default: "contact" },
    redirect: { type: "link", label: "After sending, go to (optional)" },
  },
  // Elementor's Form: Labels shown or not, the gap between rows, the button's width and place.
  options: {
    labels: { label: "Show the labels (off: the words sit inside the box)", type: "bool", default: true },
    rowGap: { label: "Space between rows (px, 0 = as the theme)", type: "number", default: 0, min: 0, max: 80 },
    buttonWidth: { label: "Button", type: "select", default: "auto", choices: [{ value: "auto", label: "As wide as its words" }, { value: "full", label: "Full width" }] },
    buttonAlign: { label: "Button sits", type: "select", default: "start", choices: [{ value: "start", label: "Left" }, { value: "center", label: "Center" }, { value: "end", label: "Right" }] },
  },
  // Elementor's Form Style tab: Form, Label, Field, Button (normal and hover), Messages.
  parts: {
    labels: { label: "Labels", selector: "label>span:first-child,legend", kind: "text" },
    fields: { label: "Fields", selector: "input:not([type=checkbox]):not([type=radio]),textarea,select", kind: "box" },
    fieldsFocus: { label: "Fields (while typing)", selector: "input:focus,textarea:focus,select:focus", kind: "box" },
    choices: { label: "Choices (round buttons, check boxes)", selector: ".ds-opt", kind: "text" },
    button: { label: "Button", selector: "button", kind: "box" },
    buttonHover: { label: "Button (pointer over it)", selector: "button:hover", kind: "box" },
    message: { label: "Thank-you and error words", selector: ".ds-msg", kind: "text" },
    consent: { label: "Consent line", selector: ".ds-small", kind: "text" },
  },
  extraCss: {
    nolabels: ".ds-form:where(.ds-nolab) label>span:first-child,.ds-form:where(.ds-nolab) legend{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
    full: ".ds-form:where(.ds-bfull) button{justify-self:stretch;justify-content:center}",
    center: ".ds-form:where(.ds-bc) button{justify-self:center}",
    end: ".ds-form:where(.ds-be) button{justify-self:end}",
  },
  css: ".ds-form{display:grid;gap:1em}.ds-form label{display:grid;gap:.35em;font-weight:500;font-size:.95rem}.ds-form input,.ds-form textarea,.ds-form select{font:inherit;padding:.75em .9em;border:1px solid var(--ds-border);border-radius:var(--ds-radius);background:var(--ds-bg);color:var(--ds-text);width:100%;box-sizing:border-box}.ds-form input:focus,.ds-form textarea:focus,.ds-form select:focus{outline:2px solid var(--ds-action);outline-offset:1px}.ds-form textarea{min-height:8em;resize:vertical}.ds-form .ds-req{color:#c0392b}.ds-form .ds-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}.ds-form .ds-msg{font-weight:600}.ds-form .ds-small{font-size:.8rem;color:var(--ds-muted)}.ds-form button{justify-self:start;cursor:pointer;font:inherit}"
    + ".ds-form:has(.ds-half){grid-template-columns:repeat(2,minmax(0,1fr))}.ds-form:has(.ds-half)>:not(.ds-half){grid-column:1/-1}.ds-form .ds-fs{border:0;margin:0;padding:0;display:grid;gap:.35em}.ds-form .ds-fs legend{font-weight:500;font-size:.95rem;padding:0;margin-bottom:.35em}.ds-form .ds-opt{display:flex;align-items:center;gap:.5em;font-weight:400}.ds-form .ds-opt input{width:auto}@media (max-width:767px){.ds-form:has(.ds-half){grid-template-columns:1fr}}",
  js: {
    id: "form",
    code: `document.querySelectorAll("form.ds-form").forEach(function(f){
var t=f.querySelector("input[name=_t]");if(t)t.value=String(Date.now());
f.addEventListener("submit",function(e){
if(!window.fetch||!window.FormData)return;
e.preventDefault();
var b=f.querySelector("button[type=submit]"),m=f.querySelector(".ds-msg");if(b)b.disabled=true;
fetch(f.action,{method:"POST",body:new FormData(f),headers:{Accept:"application/json"}}).then(function(r){return r.ok?r.json().catch(function(){return{}}):Promise.reject(r.status);}).then(function(j){
var to=f.getAttribute("data-redirect");if(to){location.href=to;return;}
if(m){m.textContent=f.getAttribute("data-thanks")||"Thanks!";m.hidden=false;}f.reset();
}).catch(function(){if(m){m.textContent="That did not send. Please try again, or call us.";m.hidden=false;}}).then(function(){if(b)b.disabled=false;});
});
});`,
  },
  render(w, ctx) {
    const fields = list(slot(w, FORM, "fields"));
    const noLabels = opt(w, FORM, "labels") === false;
    const used = new Set<string>();
    const rows = fields.map((f, i) => {
      const kind = ["text", "email", "tel", "textarea", "select", "number", "date", "radio", "checkbox", "acceptance"].includes(str(f.kind)) ? str(f.kind) : "text";
      let name = (str(f.name) || `field_${i + 1}`).toLowerCase().replace(/[^a-z0-9_]+/g, "_");
      while (used.has(name)) name += "_";
      used.add(name);
      const req = f.required === true;
      const id = `${w.id}-${name}`;
      const label = `<span>${esc(str(f.label) || name)}${req ? ' <span class="ds-req" aria-hidden="true">*</span>' : ""}</span>`;
      const auto = name === "email" ? "email" : name === "phone" || kind === "tel" ? "tel" : name === "name" ? "name" : "";
      const ph = str(f.placeholder) || (noLabels && kind !== "select" ? str(f.label) : "");
      const common = ` id="${id}" name="${name}"${req ? " required" : ""}${auto ? ` autocomplete="${auto}"` : ""}${ph && kind !== "select" ? ` placeholder="${esc(ph)}"` : ""}`;
      const half = f.width === "half" ? ' class="ds-half"' : "";
      const choices = str(f.choices).split(",").map((c) => c.trim()).filter(Boolean);
      // Round buttons and check boxes are a group with a legend, so a screen reader names the question.
      if (kind === "radio" || kind === "checkbox") {
        const opts = (choices.length ? choices : ["Yes", "No"]).map((c, j) => `<label class="ds-opt"><input type="${kind}" name="${name}${kind === "checkbox" ? "[]" : ""}" value="${esc(c)}"${req && kind === "radio" && j === 0 ? " required" : ""}> ${esc(c)}</label>`).join("");
        return `<fieldset class="ds-fs${f.width === "half" ? " ds-half" : ""}"><legend>${esc(str(f.label) || name)}${req ? ' <span class="ds-req" aria-hidden="true">*</span>' : ""}</legend>${opts}</fieldset>`;
      }
      if (kind === "acceptance") return `<label class="ds-opt${f.width === "half" ? " ds-half" : ""}" for="${id}"><input type="checkbox" id="${id}" name="${name}" value="yes"${req ? " required" : ""}> ${esc(str(f.label) || "I agree")}</label>`;
      let control = "";
      if (kind === "textarea") control = `<textarea${common}></textarea>`;
      else if (kind === "select") {
        control = `<select${common}><option value="">${esc(ph || "Choose…")}</option>${choices.map((c) => `<option>${esc(c)}</option>`).join("")}</select>`;
      } else control = `<input type="${kind}"${common}>`;
      return `<label for="${id}"${half}>${label}${control}</label>`;
    }).join("");
    const action = ctx.formAction || "/__forms";
    const redirect = linkOf(w.content.redirect);
    const consent = str(w.content.consent);
    const hidden = `<input type="hidden" name="_form" value="${esc(w.id)}"><input type="hidden" name="_page" value="${esc(ctx.pagePath)}"><input type="hidden" name="_purpose" value="${esc(str(slot(w, FORM, "purpose")))}"><input type="hidden" name="_t" value=""><div class="ds-hp" aria-hidden="true"><label>Leave this empty<input type="text" name="_hp" tabindex="-1" autocomplete="off"></label></div>`;
    const cls = ["ds-form"];
    // No labels on screen: the label still names the box for a screen reader; a box with no placeholder shows the label words there.
    if (noLabels) { ctx.use?.("nolabels"); cls.push("ds-nolab"); }
    const ba = String(opt(w, FORM, "buttonAlign"));
    if (opt(w, FORM, "buttonWidth") === "full") { ctx.use?.("full"); cls.push("ds-bfull"); }
    else if (ba === "center" || ba === "end") { ctx.use?.(ba); cls.push(ba === "center" ? "ds-bc" : "ds-be"); }
    const gap = Math.max(0, Math.min(80, Number(opt(w, FORM, "rowGap")) || 0));
    if (gap) ctx.rule(`gap:${gap}px`);
    return `<form${ctx.root(cls.join(" "))} method="post" action="${esc(action)}" data-thanks="${esc(str(slot(w, FORM, "thanks")))}"${redirect ? ` data-redirect="${esc(safeHref(redirect.href))}"` : ""}>${rows}${hidden}<button class="ds-btn" type="submit">${esc(str(slot(w, FORM, "submit")))}</button>${consent ? `<p class="ds-small">${esc(consent)}</p>` : ""}<p class="ds-msg" role="status" hidden></p></form>`;
  },
};

/* The Posts widget is design/widgets/posts.ts (the 13 IA Posts looks and every control of the old widget, 12 Nov 2026). */
export { POSTS } from "./posts";
import { POSTS } from "./posts";

export const BREADCRUMBS: WidgetDef = {
  type: "breadcrumbs", label: "Breadcrumbs", group: "Site", modes: ["website"], elementor: ["breadcrumbs"],
  slots: { items: { type: "list", label: "Steps", item: { label: { type: "text", label: "Words" }, link: { type: "link", label: "Goes to" } }, default: [{ label: "Home", link: { href: "/" } }] } },
  css: ".ds-crumbs ol{display:flex;flex-wrap:wrap;gap:.4em;list-style:none;margin:0;padding:0;font-size:.875rem;color:var(--ds-muted)}.ds-crumbs li+li::before{content:'/';margin-right:.4em}.ds-crumbs a{color:inherit}",
  render(w, ctx) {
    const items = list(slot(w, BREADCRUMBS, "items"));
    const lis = items.map((r, i) => {
      const link = linkOf(r.link);
      return `<li>${link && i < items.length - 1 ? `<a${linkAttrs(link)}>${esc(str(r.label))}</a>` : `<span aria-current="page">${esc(str(r.label))}</span>`}</li>`;
    }).join("");
    return `<nav${ctx.root("ds-crumbs")} aria-label="Breadcrumb"><ol>${lis}</ol></nav>`;
  },
};

/**
 * Phone / hours (header widgets, 6 Nov 2026 mockup screen 9): the phone
 * number as a tap-to-call link and the opening hours, side by side, for a
 * header's top bar. No script.
 */
export const PHONE_HOURS: WidgetDef = {
  type: "phone-hours", label: "Phone / hours", group: "Site", modes: ["website"], elementor: [],
  hint: "Your phone number (tap to call) and your opening hours, for the top of a header.",
  slots: {
    phone: { type: "text", label: "Phone number", default: "" },
    hours: { type: "text", label: "Opening hours", default: "Mon to Fri, 8am to 5pm" },
    email: { type: "text", label: "Email (optional)", default: "" },
  },
  css: ".ds-ph{display:flex;flex-wrap:wrap;gap:.4em 1.4em;align-items:center;font-size:.9em}.ds-ph>*{display:inline-flex;align-items:center;gap:.4em;color:inherit;text-decoration:none}.ds-ph svg{flex:none}",
  render(w, ctx) {
    const phone = str(w.content.phone).trim();
    const hours = str(w.content.hours).trim();
    const email = str(w.content.email).trim();
    const bits: string[] = [];
    if (phone) bits.push(`<a href="tel:${esc(phone.replace(/[^0-9+]/g, ""))}">${svgIcon("phone", 16)}${esc(phone)}</a>`);
    if (email) bits.push(`<a href="mailto:${esc(email)}">${svgIcon("mail", 16)}${esc(email)}</a>`);
    if (hours) bits.push(`<span>${svgIcon("clock", 16)}${esc(hours)}</span>`);
    if (!bits.length && ctx.mode === "website") bits.push(`<span>${svgIcon("phone", 16)}Add your phone number</span>`);
    return `<div${ctx.root("ds-ph")}>${bits.join("")}</div>`;
  },
};

/**
 * Search (header widgets, 6 Nov 2026 mockup screen 9): a search box that
 * looks through THIS website. A published site is plain files with no search
 * of its own, so the box asks DuckDuckGo for results from the website's own
 * address only (the `sites` parameter); without an address yet it searches
 * the web. No script.
 */
export const SITE_SEARCH: WidgetDef = {
  type: "site-search", label: "Search", group: "Site", modes: ["website"], elementor: ["search-form", "search"],
  hint: "A search box that finds pages on your website.",
  slots: {
    placeholder: { type: "text", label: "Words in the empty box", default: "Search this website" },
    button: { type: "text", label: "Button words", default: "Search" },
  },
  css: ".ds-search{display:flex;gap:.4em;align-items:center}.ds-search input{font:inherit;padding:.45em .7em;border:1px solid var(--ds-border);border-radius:var(--ds-radius);min-width:0;width:100%;max-width:16em;background:var(--ds-surface);color:var(--ds-text)}.ds-search button{font:inherit;padding:.45em .8em;border:0;border-radius:var(--ds-radius);background:var(--ds-action);color:var(--ds-on-action);cursor:pointer}",
  render(w, ctx) {
    const host = String(ctx.site?.origin ?? "").replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    const ph = str(w.content.placeholder) || "Search this website";
    const label = str(w.content.button) || "Search";
    return `<form${ctx.root("ds-search")} role="search" action="https://duckduckgo.com/" method="get">${host ? `<input type="hidden" name="sites" value="${esc(host)}">` : ""}<input type="search" name="q" placeholder="${esc(ph)}" aria-label="${esc(ph)}"><button type="submit">${esc(label)}</button></form>`;
  },
};

export const SITE_WIDGETS: WidgetDef[] = [SITE_LOGO, SITE_TITLE, NAV_MENU, FORM, POSTS, BREADCRUMBS, PHONE_HOURS, SITE_SEARCH];
