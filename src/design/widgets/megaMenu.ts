/**
 * design/widgets/megaMenu.ts: mega menus inside the Menu widget (approved
 * mockups MOCKUP_STUDIO_MEGA_MENU_2026-11-15 and MOCKUP_IA_SITE_MENUS_2026-11-15,
 * Brandon, 15 Nov 2026).
 *
 * Any top-level link of a Menu can open one of three things ("Opens"):
 *   "list"  A list of links: the plain dropdown, exactly as before.
 *   "two"   Mega menu: two panels. Groups on the left (icon, name, one line,
 *           an optional link); point at one (click on touch screens) and its
 *           links list on the right, one under another.
 *   "cols"  Mega menu: columns. Sections side by side (a picture, an icon or
 *           none, a heading with an optional link, then links), 2 to 5 in a row.
 * Both mega kinds share a width (the page's or the content's), an optional bar
 * along the bottom, and "Show the header's button in the bar".
 *
 * Published: plain HTML and CSS plus one small script (MEGA_JS), shipped only
 * on a page whose Menu has a mega menu (extraCss / extraJs "mega"), so a plain
 * menu keeps its bytes. Without the script the panel opens on pointer-over and
 * keyboard focus and every group's links show. On a folded menu (the phone
 * menu, or the dropdown a Menu folds into on smaller screens) it folds by
 * itself: each group or section is a small heading with its links under it.
 *
 * Phone menu styles (approved mockup MOCKUP_PHONE_MENUS_2026-11-15, Brandon,
 * 15 Nov 2026): with Accordion or Drill-down (site.ts phoneStyleOf) the item
 * also carries the phone's own pieces, hidden everywhere else: the row that
 * opens it (.ds-px-go), each group's row (.ds-px-gr: icon, name, its line),
 * Back (a real button) and "All of <group>". The menu's phone script shows
 * them only while the menu is folded; without it the fold above is what shows.
 */
import { esc, safeHref } from "../html";
import { asImage, pictureHtml } from "../images";
import { hasIcon, svgIcon } from "../icons";
import { linkAttrs, linkOf } from "./basic";
import { list, str, type RenderCtx, type SlotSpec } from "./types";
import type { SlotValue } from "../schema";

export type MegaKind = "list" | "two" | "cols";

/** What a top-level link opens: anything but "two" or "cols" is the plain list. */
export function megaKind(r: Record<string, unknown>): MegaKind {
  return r.opens === "two" || r.opens === "cols" ? r.opens : "list";
}

const MEGA = ["two", "cols"];

/**
 * The fields a top-level link adds to the Menu's Links list, in the mockup's
 * order (after Words and Goes to). Each kind's fields show only while it is
 * picked (`when`); "Under it" is the plain list's own.
 */
export const MEGA_ITEM_SLOTS: Record<string, SlotSpec> = {
  opens: {
    type: "choice", label: "Opens", look: "cards", default: "list",
    choices: [
      { value: "list", label: "A list of links", help: "The plain dropdown (today)." },
      { value: "two", label: "Mega menu: two panels", help: "Groups on the left; point at one and its links list on the right.", chip: "two panels" },
      { value: "cols", label: "Mega menu: columns", help: "Sections side by side: a picture or icon, a heading, then links.", chip: "columns" },
    ],
  },
  groups: {
    type: "list", label: "Left side: groups", when: { key: "opens", is: ["two"] }, addLabel: "+ Add a group",
    item: {
      icon: { type: "icon", label: "Icon" },
      name: { type: "text", label: "Name" },
      line: { type: "text", label: "One line under it" },
      link: { type: "link", label: "Goes to (when clicked)" },
      links: {
        type: "list", label: "Right side: its links", addLabel: "+ Add a link",
        item: {
          label: { type: "text", label: "Words" },
          line: { type: "text", label: "One line under it (optional)" },
          link: { type: "link", label: "Goes to" },
          icon: { type: "icon", label: "Icon (or none)" },
        },
      },
      title: {
        type: "choice", label: "Title over the links", default: "name",
        choices: [{ value: "name", label: "The group's name" }, { value: "own", label: "Your own words" }, { value: "none", label: "None" }],
      },
      titleText: { type: "text", label: "Your own words", when: { key: "title", is: ["own"] } },
    },
  },
  openOn: {
    type: "choice", label: "Opens the right side on", default: "hover", when: { key: "opens", is: ["two"] },
    choices: [{ value: "hover", label: "Pointer over a group (click on touch screens)" }, { value: "click", label: "Click" }],
  },
  sections: {
    type: "list", label: "Sections", when: { key: "opens", is: ["cols"] }, addLabel: "+ Add a section",
    item: {
      heading: { type: "text", label: "Heading" },
      media: { type: "choice", label: "Picture or icon", default: "picture", choices: [{ value: "picture", label: "Picture" }, { value: "icon", label: "Icon" }, { value: "none", label: "None" }] },
      image: { type: "image", label: "Picture", when: { key: "media", is: ["picture"] } },
      icon: { type: "icon", label: "Icon", when: { key: "media", is: ["icon"] } },
      link: { type: "link", label: "Heading goes to (optional)" },
      links: {
        type: "list", label: "Links", addLabel: "+ Add a link",
        item: { label: { type: "text", label: "Words" }, link: { type: "link", label: "Goes to" } },
      },
    },
  },
  perRow: {
    type: "choice", label: "Sections in a row", default: "4", when: { key: "opens", is: ["cols"] },
    choices: [{ value: "2", label: "2" }, { value: "3", label: "3" }, { value: "4", label: "4" }, { value: "5", label: "5" }],
  },
  width: {
    type: "choice", label: "Width", default: "page", when: { key: "opens", is: MEGA }, heading: "Both kinds",
    choices: [{ value: "page", label: "The whole page width" }, { value: "content", label: "The content width" }],
  },
  bar: { type: "text", label: "Bar along the bottom", when: { key: "opens", is: MEGA } },
  barLabel: { type: "text", label: "Its link words", when: { key: "opens", is: MEGA } },
  barLink: { type: "link", label: "Goes to", when: { key: "opens", is: MEGA } },
  barButton: {
    type: "bool", label: "Show the header's button in the bar", when: { key: "opens", is: MEGA },
    help: "On a phone it opens in the phone menu one level at a time (the Menu's Phone menu > Style), each group with its icon and line. Nothing to set up.",
  },
};

type Row = Record<string, SlotValue | undefined>;

/** The phone menu's row arrow (pointing right; turned down when an Accordion row is open). */
export const PX_CHEV = '<svg class="ds-px-ch" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const PX_BACK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';

/** Drill-down's Back: a real button, named after the level it goes back to. */
export function pxBack(to: string): string {
  return `<button class="ds-px-bk" type="button" aria-label="${esc(`Back to ${to}`)}">${PX_BACK}${esc(to)}</button>`;
}

/** A group's (or section's) phone row: its icon, name and line, and the arrow; it opens its links. */
function pxRow(icon: string, name: string, line: string, controls: string): string {
  return `<button class="ds-px-gr" type="button" aria-expanded="false" aria-controls="${controls}">${icon ? `<span class="ds-mg-ic">${icon}</span>` : ""}<span class="ds-px-gw"><span class="ds-px-gn">${esc(name)}</span>${line ? `<span class="ds-px-gl">${esc(line)}</span>` : ""}</span>${PX_CHEV}</button>`;
}

/** "All of <name>" at the end of a group's links on the phone (only when the group goes somewhere). */
function pxAll(name: string, link: ReturnType<typeof linkOf>): string {
  return link ? `<a class="ds-px-all"${linkAttrs(link)}>All of ${esc(name)}</a>` : "";
}

/** The phone pieces an item carries: none, or Accordion / Drill-down's (`parent`: the item's words, for Back). */
type Px = { parent: string } | null;

/** The mega item's down arrow (its button); a plain drop-down beside it wears the same with Arrow marks. */
export const MEGA_CHEVRON = '<svg class="ds-ic" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

/** Preview only: the path the canvas writes typed words back to (never in published bytes). */
function edit(ctx: RenderCtx, path: string): string {
  return ctx.preview ? ` data-ds-edit="${esc(path)}"` : "";
}

/** Words that link when they have somewhere to go. */
function maybeLink(words: string, link: ReturnType<typeof linkOf>, cls: string, ed: string): string {
  return link ? `<a class="${cls}"${linkAttrs(link)}${ed}>${words}</a>` : `<span class="${cls}"${ed}>${words}</span>`;
}

/** The bar along the bottom: words, a link and (in a header) the header's button. */
function barHtml(r: Row, base: string, ctx: RenderCtx): string {
  const text = str(r.bar).trim();
  const label = str(r.barLabel).trim();
  const link = linkOf(r.barLink);
  const cta = r.barButton === true ? ctx.header?.cta ?? null : null;
  const own = label && link ? `<a class="ds-mega-bl"${linkAttrs(link)}${edit(ctx, `${base}.barLabel`)}>${esc(label)}</a>` : "";
  // The header button's own class too (d-<id>), so the bar's button wears the look set on that button
  // (IA site, 15 Nov 2026: the header's orange Book a call came out in the theme's Core Blue in the bar).
  const own_ = cta?.id ? ` d-${String(cta.id).replace(/[^A-Za-z0-9_-]/g, "")}` : "";
  const btn = cta ? `<a class="ds-btn ds-s${cta.variant === "outline" || cta.variant === "ghost" ? ` ds-${cta.variant}` : ""}${own_}"${linkAttrs(cta.link)}>${esc(cta.label)}</a>` : "";
  if (!text && !own && !btn) return "";
  return `<div class="ds-mega-bar"><span${edit(ctx, `${base}.bar`)}>${esc(text)}</span>${own || btn ? `<span class="ds-mega-bls">${own}${btn}</span>` : ""}</div>`;
}

function twoPanels(r: Row, pid: string, base: string, ctx: RenderCtx, px: Px): string {
  const groups = list(r.groups ?? null);
  const click = r.openOn === "click";
  const left = groups.map((g, gi) => {
    const link = linkOf(g.link);
    const on = gi === 0;
    const icon = hasIcon(g.icon) ? `<span class="ds-mg-ic">${svgIcon(g.icon, 30)}</span>` : "";
    const line = str(g.line).trim();
    const href = link ? ` data-href="${esc(safeHref(link.href))}"${link.newTab ? ' data-new=""' : ""}` : "";
    return `<button class="ds-mg-g${on ? " ds-on" : ""}" type="button" aria-expanded="${on}" aria-controls="${pid}-g${gi}"${href}>${icon}<span class="ds-mg-gt"><span class="ds-mg-gn"${edit(ctx, `${base}.groups.${gi}.name`)}>${esc(str(g.name))}</span>${line ? `<span class="ds-mg-gd"${edit(ctx, `${base}.groups.${gi}.line`)}>${esc(line)}</span>` : ""}</span></button>`;
  }).join("");
  const right = groups.map((g, gi) => {
    const gp = `${base}.groups.${gi}`;
    const name = str(g.name);
    const how = g.title === "own" || g.title === "none" ? g.title : "name";
    const titleWords = how === "own" ? str(g.titleText) : name;
    const title = how !== "none" && titleWords.trim()
      ? `<p class="ds-mg-t">${maybeLink(esc(titleWords), linkOf(g.link), "ds-mg-tl", edit(ctx, how === "own" ? `${gp}.titleText` : `${gp}.name`))}</p>` : "";
    const line = str(g.line).trim();
    const links = list(g.links ?? null).map((l, li) => {
      const ln = str(l.line).trim();
      const ic = hasIcon(l.icon) ? `<span class="ds-mg-ic">${svgIcon(l.icon, 20)}</span>` : "";
      return `<a class="ds-mg-a"${linkAttrs(linkOf(l.link) ?? { href: "#" })}>${ic}<span class="ds-mg-w"><span class="ds-mg-n"${edit(ctx, `${gp}.links.${li}.label`)}>${esc(str(l.label))}</span>${ln ? `<span class="ds-mg-s"${edit(ctx, `${gp}.links.${li}.line`)}>${esc(ln)}</span>` : ""}</span></a>`;
    }).join("");
    const gid = `${pid}-g${gi}`;
    const row = px ? pxRow(hasIcon(g.icon) ? svgIcon(g.icon, 22) : "", name, line, `${gid}-l`) + `<div class="ds-px-hd">${pxBack(px.parent)}</div>` : "";
    return `<div class="ds-mg-p${gi === 0 ? " ds-on" : ""}" id="${gid}">${row}<p class="ds-mg-fh">${esc(name)}</p>${title}${line ? `<p class="ds-mg-d">${esc(line)}</p>` : ""}<div class="ds-mg-ls"${px ? ` id="${gid}-l"` : ""}>${links}</div>${px ? pxAll(name, linkOf(g.link)) : ""}</div>`;
  }).join("");
  return `<div class="ds-mg"${click ? ' data-open="click"' : ""}><div class="ds-mg-l">${left}</div><div class="ds-mg-r">${right}</div></div>`;
}

function columns(r: Row, pid: string, base: string, ctx: RenderCtx, px: Px): string {
  const n = Math.max(2, Math.min(5, Number(r.perRow) || 4));
  const cols = list(r.sections ?? null).map((s, si) => {
    const sp = `${base}.sections.${si}`;
    const media = s.media === "icon" || s.media === "none" ? s.media : "picture";
    const img = media === "picture" ? asImage(s.image) : null;
    const m = img ? pictureHtml(img, ctx, { lazy: true, noLcp: true, maxPx: 320 })
      : media === "icon" && hasIcon(s.icon) ? svgIcon(s.icon, 40) : "";
    const heading = str(s.heading).trim();
    const links = list(s.links ?? null).map((l, li) => `<a${linkAttrs(linkOf(l.link) ?? { href: "#" })}${edit(ctx, `${sp}.links.${li}.label`)}>${esc(str(l.label))}</a>`).join("");
    const cid = `${pid}-c${si}`;
    const row = px ? pxRow(media === "icon" && hasIcon(s.icon) ? svgIcon(s.icon, 22) : "", heading, "", `${cid}-l`) + `<div class="ds-px-hd">${pxBack(px.parent)}</div>` : "";
    return `<div class="ds-mc-c">${row}${m ? `<span class="ds-mc-m${img ? "" : " ds-mc-i"}">${m}</span>` : ""}${heading ? `<p class="ds-mc-h">${maybeLink(esc(heading), linkOf(s.link), "ds-mc-hl", edit(ctx, `${sp}.heading`))}</p>` : ""}<div class="ds-mc-ls"${px ? ` id="${cid}-l"` : ""}>${links}</div>${px ? pxAll(heading, linkOf(s.link)) : ""}</div>`;
  }).join("");
  return `<div class="ds-mc ds-mc-${n}">${cols}</div>`;
}

/**
 * One top-level link that opens a mega menu, as its <li>: the link, the
 * button that opens the panel (aria-expanded, aria-controls) and the panel.
 * `open` (the Studio's preview only): drawn open, and kept open.
 * `px`: the phone menu's pieces too (Accordion or Drill-down); `pxIn` (the
 * Studio's preview only): drawn open one level in on a phone.
 */
export function megaItemHtml(r: Row, i: number, menuId: string, ctx: RenderCtx, o: { current: string; open: boolean; px?: boolean; pxIn?: boolean }): string {
  const kind = megaKind(r);
  const link = linkOf(r.link) ?? { href: "#" };
  const pid = `${menuId}-p${i}`;
  const base = `items.${i}`;
  const words = str(r.label);
  const px: Px = o.px ? { parent: words } : null;
  const inner = kind === "two" ? twoPanels(r, pid, base, ctx, px) : columns(r, pid, base, ctx, px);
  const wide = r.width === "content" ? "ds-mega-c" : "ds-mega-w";
  const pin = !!(px && o.pxIn);
  // The phone's row that opens it, and Drill-down's Back and title at the top of its panel.
  const go = px ? `<button class="ds-px-go" type="button" aria-expanded="${pin}" aria-controls="${pid}">${esc(words)}${PX_CHEV}</button>` : "";
  const hd = px ? `<div class="ds-px-hd">${pxBack("Menu")}<p class="ds-px-t">${esc(words)}</p></div>` : "";
  const cls = `ds-mm-li${o.open ? " ds-mm-open" : ""}${pin ? " ds-px-in" : ""}`;
  return `<li class="${cls}"${o.open ? " data-ds-keep" : ""}><a${linkAttrs(link)}${o.current}>${esc(words)}</a>`
    + `<button class="ds-mm-tg" type="button" aria-expanded="${o.open}" aria-controls="${pid}" aria-label="${esc(words ? `Show the ${words} menu` : "Show the menu")}">${MEGA_CHEVRON}</button>${go}`
    + `<div class="ds-mega ds-mega-${kind} ${wide}" id="${pid}"><div class="ds-mega-in">${hd}${inner}${barHtml(r, base, ctx)}</div></div></li>`;
}

/* ── CSS ──────────────────────────────────────────────────────────────────
 * The default look is the approved IA site mockup's (spacing, the selected
 * group's card, the icon tiles and the bottom bar), in theme variables so a
 * site's colors and fonts restyle it. Weights stay low (one or two classes)
 * so the Style tab's parts win; the folded rules weigh more, so the phone menu
 * keeps its own look.
 */
const TINT = "color-mix(in srgb,var(--ds-action) 9%,var(--ds-surface))";
const SAND = "color-mix(in srgb,var(--ds-text) 4%,var(--ds-surface))";
const HEAD = "font-family:var(--ds-font-heading)";

/** Folded (the phone menu, or the dropdown a Menu folds into): small headings, links under them. */
function fold(p: string): string {
  return `${p} .ds-mm-li>.ds-mega{display:block;position:static;padding:0 0 6px 1em;margin:0;max-width:none;animation:none}`
    + `${p} .ds-mega-in{background:none;border:0;border-radius:0;box-shadow:none;padding:0}`
    + `${p} .ds-mm-tg,${p} .ds-mg-l,${p} .ds-mg-t,${p} .ds-mg-d,${p} .ds-mg-ic,${p} .ds-mg-s,${p} .ds-mc-m,${p} .ds-mega-bar{display:none}`
    + `${p} .ds-mg,${p} .ds-mg-r,${p} .ds-mc,${p} .ds-mg-p,${p} .ds-mg-ls,${p} .ds-mc-ls{display:block;padding:0;margin:0;max-width:none}`
    + `${p} .ds-mg-fh,${p} .ds-mc-h{display:block;margin:.7em 0 .15em;padding:0;border:0;font-size:.75rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--ds-muted)}`
    + `${p} .ds-mg-a,${p} .ds-mc-ls a{display:block;padding:.35em 0;border-radius:0;background:none;font-size:.95rem}`
    + `${p} .ds-mg-n{font-weight:400;font-size:inherit;font-family:inherit}`;
}

export const MEGA_CSS =
  // The panel hangs from the Menu's band (the header section), not from the Menu or its link.
  ".ds-nav:where(.ds-mm){position:static}.ds-nav li.ds-mm-li{position:static}"
  + ".ds-s:has(.ds-mega):not(:has(>.ds-bg))>.ds-in{position:static}"
  + ".ds-mm-tg{display:inline-flex;align-items:center;vertical-align:middle;background:none;border:0;padding:.3em .2em;margin-left:.1em;color:inherit;cursor:pointer}"
  + ".ds-mm-tg .ds-ic{transition:transform .2s}.ds-mm-open>.ds-mm-tg .ds-ic{transform:rotate(180deg)}"
  + ".ds-mega{display:none;position:absolute;left:0;right:0;top:100%;z-index:30;padding-top:var(--ds-mega-gap,0px);text-align:left;font-weight:400;line-height:1.5}"
  + ".ds-mega.ds-mega-c{max-width:var(--ds-content,1200px);margin:0 auto}"
  + ".ds-nav:not(.ds-js) .ds-mm-li:hover>.ds-mega,.ds-nav:not(.ds-js) .ds-mm-li:focus-within>.ds-mega,.ds-mm-li.ds-mm-open>.ds-mega{display:block}"
  + ".ds-mm-open>.ds-mega{animation:ds-mega-in .18s ease-out}@keyframes ds-mega-in{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}"
  + "@media (prefers-reduced-motion:reduce){.ds-mm-open>.ds-mega{animation:none}.ds-mm-tg .ds-ic{transition:none}}"
  + ".ds-mega-in{background:var(--ds-surface);color:var(--ds-text);border-top:1px solid var(--ds-border);box-shadow:0 24px 50px rgba(11,28,36,.1)}"
  // Over the Menu's own link rule (one class and a tag), never over a button's look.
  + ".ds-mega a:where(:not(.ds-btn)){display:inline;padding:0;font-weight:inherit;color:inherit;text-decoration:none}"
  // Two panels: groups left, the picked group's links right.
  + `.ds-mg{display:grid;grid-template-columns:320px minmax(0,1fr)}`
  + `.ds-mg-l{background:${SAND};padding:18px 14px;display:grid;gap:6px;align-content:start}`
  + ".ds-mg-g{display:flex;gap:12px;align-items:center;width:100%;padding:12px;border:1px solid transparent;border-radius:12px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}"
  + ".ds-mg-g.ds-on{background:var(--ds-surface);border-color:var(--ds-border);box-shadow:0 6px 18px rgba(11,28,36,.06)}"
  + ".ds-mg-g:focus-visible,.ds-mm-tg:focus-visible{outline:2px solid var(--ds-action);outline-offset:2px}"
  + ".ds-mg-ic{flex:0 0 34px;height:34px;border-radius:9px;display:grid;place-items:center;background:" + TINT + ";color:var(--ds-action)}"
  + ".ds-mg-g .ds-mg-ic{flex-basis:44px;height:44px;border-radius:11px;background:var(--ds-surface)}.ds-mg-g.ds-on .ds-mg-ic{background:" + TINT + "}"
  + ".ds-mg-g .ds-mg-ic .ds-ic{width:30px;height:30px}.ds-mg-a .ds-mg-ic .ds-ic{width:18px;height:18px}"
  + ".ds-mg-gt,.ds-mg-w{display:grid;min-width:0}"
  + `.ds-mg-gn{${HEAD};font-weight:800;font-size:15px;line-height:1.3}.ds-mg-gd{font-size:12.5px;color:var(--ds-muted);line-height:1.4}`
  + ".ds-mg-r{padding:24px 32px}.ds-mg-p{display:grid;gap:10px;align-content:start}.ds-nav.ds-js .ds-mg-p{display:none}.ds-nav.ds-js .ds-mg-p.ds-on{display:grid}"
  + ".ds-nav:not(.ds-js) .ds-mg-p+.ds-mg-p{margin-top:18px}"
  + ".ds-mg-fh{display:none}"
  + `.ds-mg-t{margin:0;${HEAD};font-weight:800;font-size:22px;letter-spacing:-.3px;line-height:1.25}.ds-mg-d{margin:0;color:var(--ds-muted);max-width:640px}`
  + ".ds-mg-ls{display:grid;gap:2px;margin-top:6px;max-width:620px}"
  + ".ds-mega .ds-mg-a{display:flex;gap:12px;align-items:flex-start;padding:8px;border-radius:10px}"
  + `.ds-mg-a:hover,.ds-mc-ls a:hover{background:${SAND}}.ds-mg-a:hover .ds-mg-n,.ds-mc-ls a:hover{color:var(--ds-action)}`
  + `.ds-mg-n{${HEAD};font-weight:700;font-size:14.5px;line-height:1.3}.ds-mg-s{font-size:13px;color:var(--ds-muted);line-height:1.4}`
  // Columns: a picture or icon, the heading under it, then the links.
  + ".ds-mc{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;padding:22px 32px}"
  + ".ds-mc.ds-mc-2{grid-template-columns:repeat(2,minmax(0,1fr))}.ds-mc.ds-mc-3{grid-template-columns:repeat(3,minmax(0,1fr))}.ds-mc.ds-mc-5{grid-template-columns:repeat(5,minmax(0,1fr))}"
  + ".ds-mc-c{display:grid;gap:6px;align-content:start;min-width:0}"
  + ".ds-mc-m img{display:block;width:auto;max-width:100%;height:64px;object-fit:cover;border-radius:10px}.ds-mc-i{color:var(--ds-action)}"
  + `.ds-mc-h{margin:4px 0 2px;${HEAD};font-weight:800;font-size:16px;line-height:1.25}`
  + ".ds-mc-ls{display:grid;gap:2px}.ds-mega .ds-mc-ls a{display:block;padding:4px 6px;margin:0 -6px;border-radius:8px;font-size:14px}"
  // The bar along the bottom.
  + `.ds-mega-bar{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;background:${SAND};padding:14px 32px;font-size:14px;color:var(--ds-muted)}`
  + `.ds-mega-bls{display:flex;gap:18px;align-items:center;flex-wrap:wrap}.ds-mega .ds-mega-bl{${HEAD};font-weight:700;color:var(--ds-action)}.ds-mega-bl::after{content:" \\2192"}`
  // Smaller screens with the Menu unfolded: the two panels stack.
  + "@media (max-width:1024px){.ds-mg{grid-template-columns:1fr}.ds-mc{grid-template-columns:repeat(2,minmax(0,1fr))}}"
  // Folded: the menu stands on its own again; each group or section a small heading with its links.
  + "@media (max-width:1024px){.ds-nav:where(.ds-mm.ds-js:not(.ds-bp-phone,.ds-bp-never)){position:relative}"
  + fold(".ds-nav.ds-js:not(.ds-bp-phone,.ds-bp-never)") + "}"
  + "@media (max-width:767px){.ds-nav:where(.ds-mm.ds-js.ds-bp-phone){position:relative}"
  + fold(".ds-nav.ds-js.ds-bp-phone") + fold(".ds-nav.ds-js.ds-pm")
  + ".ds-nav.ds-pm.ds-open>ul>li.ds-mm-li>a::after{content:\"\";position:static;flex:none;width:8px;height:8px;margin:-4px 4px 0 12px;border:solid currentColor;border-width:0 2px 2px 0;background:none;transform:rotate(45deg)}}";

/**
 * The mega menus' script, after the Menu's own ("menu" adds .ds-js). Pointer
 * over a link opens its panel (a short pause before it closes); its button
 * opens and closes it from the keyboard (Enter or Space) and on touch; the
 * first tap on a link on a touch screen opens the panel, the second goes.
 * Escape closes it and puts the focus back on its button; focus or a click
 * leaving it closes it. Groups: pointer over one (or click, as set) shows its
 * links; Enter or Space on a group shows them; a mouse click on a group with
 * a link goes there. Folded, none of this runs: the CSS lists everything.
 */
export const MEGA_JS = `document.querySelectorAll(".ds-nav.ds-mm").forEach(function(n){
var lis=n.querySelectorAll(".ds-mm-li"),touch=false,t=null;
var folded=function(){var b=n.querySelector(".ds-nav-tg");return !!b&&window.getComputedStyle(b).display!=="none";};
var set=function(li,o){li.classList.toggle("ds-mm-open",o);var b=li.querySelector(".ds-mm-tg");if(b)b.setAttribute("aria-expanded",o?"true":"false");};
var shut=function(x){for(var i=0;i<lis.length;i++)if(lis[i]!==x&&!lis[i].hasAttribute("data-ds-keep"))set(lis[i],false);};
n.addEventListener("pointerdown",function(e){touch=e.pointerType==="touch";},true);
document.addEventListener("click",function(e){if(!n.contains(e.target))shut(null);});
lis.forEach(function(li){
var b=li.querySelector(".ds-mm-tg"),a=li.firstElementChild;
var open=function(){clearTimeout(t);shut(li);set(li,true);};
li.addEventListener("mouseenter",function(){if(!touch&&!folded())open();});
li.addEventListener("mouseleave",function(){if(touch||folded()||li.hasAttribute("data-ds-keep"))return;clearTimeout(t);t=setTimeout(function(){set(li,false);},150);});
if(b)b.addEventListener("click",function(e){if(e.detail>0&&!touch){open();return;}var o=!li.classList.contains("ds-mm-open");shut(li);set(li,o);});
if(a&&a.tagName==="A")a.addEventListener("click",function(e){if(touch&&!folded()&&!li.classList.contains("ds-mm-open")){e.preventDefault();open();}});
li.addEventListener("keydown",function(e){if(e.key==="Escape"&&li.classList.contains("ds-mm-open")&&!folded()&&!li.hasAttribute("data-ds-keep")){set(li,false);if(b)b.focus();e.stopPropagation();}});
li.addEventListener("focusout",function(e){if(!folded()&&e.relatedTarget&&!li.contains(e.relatedTarget)&&!li.hasAttribute("data-ds-keep"))set(li,false);});
li.querySelectorAll(".ds-mg").forEach(function(m){
var gs=m.querySelectorAll(".ds-mg-g"),byClick=m.getAttribute("data-open")==="click";
var show=function(g){gs.forEach(function(x){var on=x===g;x.classList.toggle("ds-on",on);x.setAttribute("aria-expanded",on?"true":"false");var p=document.getElementById(x.getAttribute("aria-controls"));if(p)p.classList.toggle("ds-on",on);});};
gs.forEach(function(g){
g.addEventListener("mouseenter",function(){if(!touch&&!byClick)show(g);});
g.addEventListener("click",function(e){var h=g.getAttribute("data-href");if(h&&e.detail>0&&!touch&&!byClick){if(g.hasAttribute("data-new"))window.open(h,"_blank","noopener");else window.location.href=h;return;}show(g);});
});
});
});
});`;
