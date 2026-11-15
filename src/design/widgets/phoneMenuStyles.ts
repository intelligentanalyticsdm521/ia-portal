/**
 * design/widgets/phoneMenuStyles.ts: the phone menu's three styles (approved
 * mockup MOCKUP_PHONE_MENUS_2026-11-15, Brandon, 15 Nov 2026: "yes those three
 * options are the approved designs").
 *
 *   Simple       Big plain links. Nothing opens; a link with a list or a mega
 *                menu under it goes to its own page.
 *   Accordion    In place, one open at a time per level. Groups show their
 *                icons; each group ends with "All of <group>", a mega menu with
 *                its bar link.
 *   Drill-down   One level at a time. A mega item opens a panel: Back, its
 *                title, its groups (icon, name, one line, arrow) and the bar.
 *                A group opens a panel: Back (named after its parent), title,
 *                line, its links (words and line) and "All of <group>".
 *
 * It is the Menu's own folded list (site.ts and megaMenu.ts draw it), not a
 * second menu. Everything here applies only while the menu is folded AND its
 * phone script has marked it (.ds-pxj: the Menu button is showing). Without
 * the script the folded list of before shows (every group and link); without
 * any script nothing folds. The Studio's canvas runs no scripts, so its own
 * layer sets .ds-pxj the same way (CanvasChrome.ts), and the phone preview
 * shows the style.
 *
 * Weights: layout (what shows) weighs four classes or more, over the fold's
 * (megaMenu.ts fold()) and the phone menu's (site.ts PHONE_MENU_CSS). Looks
 * (sizes, colors, lines) weigh three classes, the same as the Style tab's
 * phone parts, which are written later and so win.
 */

const SAND = "color-mix(in srgb,var(--ds-text) 4%,var(--ds-surface))";
const HEAD = "font-family:var(--ds-font-heading)";

/** Layout: the menu folded, the script ran, this style. */
const Y = (s: string) => `.ds-nav.ds-js.ds-pxj${s}`;
/** Looks: the open folded menu of this style (the style class weighs nothing). */
const L = (s: string) => `.ds-nav.ds-pxj.ds-open:where(${s})`;

const row = "display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;margin:0;border:0;border-radius:0;background:none;color:inherit;font:inherit;line-height:1.3;text-align:left;cursor:pointer";

/**
 * Every style: the phone pieces hidden everywhere else (two classes, over the
 * Menu's own link rule), the drop-down box's padding (the full-screen phone
 * menu's own, one class heavier, keeps its), the header's buttons at the
 * bottom of a drop-down Menu, and the arrow.
 */
export const TOUCH_CSS =
  ".ds-nav .ds-px-go,.ds-nav .ds-px-hd,.ds-nav .ds-px-all,.ds-nav .ds-px-gr,.ds-nav .ds-px-ft{display:none}"
  + ".ds-nav.ds-js:where(.ds-pxj)>ul{padding:6px 0}"
  // The header's buttons at the bottom (a Menu that drops down): one row if they fit, else one under another.
  + `${Y("")}>ul>li.ds-px-ft{display:flex;flex-wrap:wrap;gap:10px;padding:12px 18px 14px}`
  + `.ds-nav.ds-pxj.ds-open>ul>li.ds-px-ft>a{display:block;flex:1 1 auto;margin:0;padding:11px 14px;border:1px solid var(--ds-border);border-radius:10px;background:var(--ds-surface);color:var(--ds-text);font-family:inherit;font-size:15px;font-weight:700;line-height:1.3;text-align:center;white-space:nowrap}`
  + ".ds-nav.ds-pxj.ds-open>ul>li.ds-px-ft>a.ds-px-pri{background:var(--ds-action);border-color:var(--ds-action);color:var(--ds-on-action)}"
  + ".ds-nav.ds-pxj.ds-open>ul>li.ds-px-ft::after{content:none}"
  + ".ds-px-ch{flex:none;margin-left:auto;color:var(--ds-muted);transition:transform .2s}"
  + "@media (prefers-reduced-motion:reduce){.ds-px-ch{transition:none}}";

/** Simple: big plain links; nothing under them opens. */
export const TOUCH_SIMPLE_CSS =
  `${Y(".ds-ps-s")} li ul,${Y(".ds-ps-s")} .ds-mm-li>.ds-mega,${Y(".ds-ps-s")} .ds-sub-i{display:none}`
  + `${Y(".ds-ps-s")}>ul>li>a::after{content:none}`
  + `${L(".ds-ps-s")}>ul>li>a{display:block;margin:0;padding:16px 22px;border:0;${HEAD};font-size:20px;font-weight:800;line-height:1.25}`;

const P = Y(":is(.ds-ps-a,.ds-ps-d)");
const Q = L(".ds-ps-a,.ds-ps-d");

/** Accordion and Drill-down: rows that open a level, groups with their icons, links one level in. */
export const TOUCH_LEVELS_CSS =
  // A link with a list or a mega menu under it: its row is the button that opens it.
  `${P}>ul>li:has(>.ds-px-go)>a{display:none}${P} .ds-px-go,${P} .ds-px-gr{display:flex}`
  + `${P}>ul>li>ul{display:none}${P} .ds-mm-li>.ds-mega{display:none;padding:0;margin:0}`
  + `${P}>ul>li.ds-px-in>ul,${P} .ds-mm-li.ds-px-in>.ds-mega{display:block}`
  + `${P} li.ds-px-all{display:block}${P} .ds-px-gr .ds-mg-ic{display:grid}${P} .ds-mc-c{display:block}`
  // A group shows its row; its links (and All of) only once it is open.
  + `${P} .ds-mg-fh,${P} .ds-mc-h,${P} .ds-mg-ls,${P} .ds-mc-ls{display:none}`
  + `${P} .ds-px-in>.ds-mg-ls,${P} .ds-px-in>.ds-mc-ls,${P} .ds-px-in>.ds-px-all{display:block}`
  // The bar: its link (and, in Drill-down, its words); never the header's button (it is at the bottom).
  + `${P} .ds-mega-bar{display:block}${P} .ds-mega-bar .ds-btn{display:none}`
  // Looks.
  + `${Q}>ul>li>a,${Q} .ds-px-go{${row};padding:14px 18px;font-size:16px;font-weight:700}`
  + `${Q} .ds-px-gr{${row};padding:12px 18px;font-size:15px;font-weight:600}`
  + `${Q} .ds-px-gw{display:grid;min-width:0}${Q} .ds-px-gl{font-size:12px;font-weight:500;color:var(--ds-muted);line-height:1.35}`
  + `${Q}>ul>li::after,${Q} .ds-mg-p::after,${Q} .ds-mc-c::after{content:"";display:block;height:1px;background:currentColor;color:var(--ds-border)}`
  + `${Q} li ul{margin:0;padding:0;min-width:0;border:0;border-radius:0;box-shadow:none;background:none}`
  + `${Q} li ul a{display:block;margin:0;padding:10px 18px 10px 34px;font-size:15px;font-weight:600}`
  + `${Q} .ds-mg-a,${Q} .ds-mc-ls a{display:block;margin:0;padding:10px 18px 10px 64px;border-radius:0;background:none;font-size:14.5px;font-weight:600}`
  + `${Q} .ds-mg-n{font-size:inherit;font-weight:inherit}`
  + `${Q} .ds-px-all,${Q} .ds-px-all>a,${Q} .ds-mega-bl{color:var(--ds-action);font-weight:800}`
  + `${Q} a.ds-px-all{padding:10px 18px 12px 64px}${Q} a.ds-px-all::after,${Q} li.ds-px-all>a::after{content:" \\2192"}`;

/** Accordion: open in place (a light fill behind what opened), the arrow turns down; the mega item ends with its bar link. */
export const TOUCH_ACCORDION_CSS =
  `${Y(".ds-ps-a")} .ds-px-gl,${Y(".ds-ps-a")} .ds-mega-bar>span:not(.ds-mega-bls){display:none}`
  + `${L(".ds-ps-a")} .ds-px-in>ul,${L(".ds-ps-a")} .ds-mm-li.ds-px-in>.ds-mega{background:${SAND}}`
  + `${L(".ds-ps-a")} [aria-expanded="true"]>.ds-px-ch{transform:rotate(90deg)}`
  + `${L(".ds-ps-a")} .ds-mega-bar{margin:0;padding:6px 18px 12px;background:none;font-size:15px}${L(".ds-ps-a")} .ds-mega-bls{display:block}`;

const D = Y(".ds-ps-d");
const QD = L(".ds-ps-d");

/** Drill-down: one level at a time, Back at the top of each, a short slide in (none with reduced motion). */
export const TOUCH_DRILL_CSS =
  // One item open: only it shows; its row gives way to its panel.
  `${D}>ul:has(>li.ds-px-in)>li:not(.ds-px-in){display:none}${D}>ul>li.ds-px-in>.ds-px-go{display:none}`
  + `${D}>ul>li.ds-px-in>ul>.ds-px-hd{display:block}${D} .ds-px-in .ds-mega-in>.ds-px-hd{display:block}`
  // One group open: only it shows, with its own Back, title, line, links (and their lines) and All of.
  + `${D} .ds-mega-in:has(.ds-px-in)>.ds-px-hd,${D} .ds-mega-in:has(.ds-px-in)>.ds-mega-bar{display:none}`
  + `${D} .ds-mg-r:has(>.ds-px-in)>.ds-mg-p:not(.ds-px-in),${D} .ds-mc:has(>.ds-px-in)>.ds-mc-c:not(.ds-px-in){display:none}`
  + `${D} .ds-px-in>.ds-px-gr{display:none}${D} .ds-px-in>.ds-px-hd,${D} .ds-px-in>.ds-mg-fh,${D} .ds-px-in>.ds-mc-h,${D} .ds-px-in>.ds-mg-d,${D} .ds-px-in .ds-mg-s{display:block}`
  + `${D} .ds-px-in>ul,${D} .ds-mm-li.ds-px-in>.ds-mega,${D} .ds-mg-p.ds-px-in,${D} .ds-mc-c.ds-px-in{animation:ds-px-sl .22s ease-out}`
  + "@keyframes ds-px-sl{from{opacity:0;transform:translateX(24px)}to{opacity:1;transform:none}}"
  + `@media (prefers-reduced-motion:reduce){${D} .ds-px-in>ul,${D} .ds-mm-li.ds-px-in>.ds-mega,${D} .ds-mg-p.ds-px-in,${D} .ds-mc-c.ds-px-in{animation:none}}`
  // Looks.
  + `${QD} .ds-px-bk{display:flex;align-items:center;gap:6px;margin:0;padding:14px 16px 6px;border:0;background:none;color:var(--ds-action);font:inherit;font-size:14px;font-weight:700;cursor:pointer}`
  + `${QD} .ds-px-t,${QD} .ds-px-in>.ds-mg-fh,${QD} .ds-px-in>.ds-mc-h{margin:0;padding:2px 18px 10px;border:0;${HEAD};font-size:22px;font-weight:800;letter-spacing:-.3px;line-height:1.25;text-transform:none;color:inherit}`
  + `${QD} .ds-px-in>.ds-mg-d{margin:0;padding:0 18px 12px;font-size:13px;color:var(--ds-muted)}`
  + `${QD} li ul a,${QD} .ds-mg-a,${QD} .ds-mc-ls a{padding:10px 18px}${QD} a.ds-px-all{padding:10px 18px 14px}`
  + `${QD} .ds-mg-s{font-size:12px;font-weight:500;color:var(--ds-muted);line-height:1.35}`
  + `${QD} .ds-mega-bar{margin:10px 16px 18px;padding:12px 14px;border-radius:12px;background:${SAND};font-size:13px;color:var(--ds-muted)}`
  + `${QD} .ds-mega-bls{display:block;margin-top:4px}${QD} .ds-mega-bl{display:block}`
  + `${QD}>ul>li.ds-px-in::after,${QD} .ds-px-in::after{content:none}`;

/**
 * The phone script, after the Menu's own (which adds .ds-js, opens and closes
 * the menu and closes it on Escape with the focus back on the Menu button)
 * and the mega menu's. It marks the menu .ds-pxj while folded (its button
 * showing), and opens a level from its row: Accordion in place, one open at a
 * time per level; Drill-down one level at a time, the focus moving to the new
 * level's Back, and Back returning the focus to the row that opened it.
 * aria-expanded follows. Opening the menu starts again at the top.
 */
export const TOUCH_JS = `document.querySelectorAll(".ds-nav.ds-js.ds-ps-s,.ds-nav.ds-js.ds-ps-a,.ds-nav.ds-js.ds-ps-d").forEach(function(n){
var b=n.querySelector(".ds-nav-tg"),drill=n.classList.contains("ds-ps-d");if(!b)return;
var sync=function(){n.classList.toggle("ds-pxj",window.getComputedStyle(b).display!=="none");};
var row=function(c){return c.querySelector(":scope>.ds-px-go,:scope>.ds-px-gr");};
var set=function(c,o){c.classList.toggle("ds-px-in",o);var t=row(c);if(t)t.setAttribute("aria-expanded",o?"true":"false");if(!o)c.querySelectorAll(".ds-px-in").forEach(function(k){set(k,false);});};
var reset=function(){n.querySelectorAll(".ds-px-in").forEach(function(c){set(c,false);});};
sync();window.addEventListener("resize",sync);
b.addEventListener("click",function(){sync();if(n.classList.contains("ds-open"))reset();});
n.addEventListener("click",function(e){var t=e.target&&e.target.closest?e.target.closest(".ds-px-go,.ds-px-gr,.ds-px-bk"):null;if(!t||!n.contains(t))return;
if(t.classList.contains("ds-px-bk")){var c=t.parentElement.closest(".ds-px-in");if(!c)return;set(c,false);var g=row(c);if(g)g.focus();return;}
var p=t.parentElement,o=!p.classList.contains("ds-px-in");
[].forEach.call(p.parentElement.children,function(s){if(s!==p&&s.classList.contains("ds-px-in"))set(s,false);});
set(p,o);if(drill&&o){var k=p.querySelector(".ds-px-bk");if(k)k.focus();}
});
});`;
