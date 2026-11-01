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
import { list, opt, slot, str, type WidgetDef } from "./types";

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

export const NAV_MENU: WidgetDef = {
  type: "nav-menu", label: "Menu", group: "Site", modes: ["website"], elementor: ["nav-menu", "mega-menu", "ia_mega_menu", "ia_mobile_menu"],
  hint: "On a phone it folds into a button.",
  slots: {
    items: {
      type: "list", label: "Links",
      item: {
        label: { type: "text", label: "Words" }, link: { type: "link", label: "Goes to" },
        children: { type: "list", label: "Under it", item: { label: { type: "text", label: "Words" }, link: { type: "link", label: "Goes to" } } },
      },
      default: [{ label: "Home", link: { href: "/" } }, { label: "About", link: { href: "/about/" } }, { label: "Contact", link: { href: "/contact/" } }],
    },
    label: { type: "text", label: "Name for screen readers", default: "Main" },
  },
  options: { align: { label: "Line up", type: "select", default: "end", choices: [{ value: "start", label: "Left" }, { value: "center", label: "Center" }, { value: "end", label: "Right" }] } },
  css: ".ds-nav{position:relative}.ds-nav>ul{display:flex;flex-wrap:wrap;gap:.25em 1.4em;list-style:none;margin:0;padding:0;justify-content:var(--ds-nav-j,flex-end)}"
    + ".ds-nav a{color:inherit;text-decoration:none;font-weight:500;padding:.4em 0;display:inline-block}.ds-nav a:hover,.ds-nav a[aria-current]{color:var(--ds-action)}"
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
    const here = ctx.pagePath;
    const item = (r: Record<string, unknown>): string => {
      const link = linkOf(r.link) ?? { href: "#" };
      const current = safeHref(link.href) === here ? ' aria-current="page"' : "";
      const kids = list((r.children ?? null) as never).map((c) => item(c as Record<string, unknown>)).join("");
      return `<li><a${linkAttrs(link)}${current}>${esc(str(r.label))}</a>${kids ? `<ul>${kids}</ul>` : ""}</li>`;
    };
    const items = list(slot(w, NAV_MENU, "items")).map((r) => item(r as Record<string, unknown>)).join("");
    const menuId = `${w.id}-m`;
    return `<nav${ctx.root("ds-nav")} aria-label="${esc(str(slot(w, NAV_MENU, "label")))}"><button class="ds-nav-tg" type="button" aria-expanded="false" aria-controls="${menuId}" aria-label="Menu">${svgIcon("menu", 26)}</button><ul id="${menuId}">${items}</ul></nav>`;
  },
};

export const FORM: WidgetDef = {
  type: "form", label: "Form", group: "Forms", modes: ["website"], elementor: ["form", "ia_form", "hostinger-contact-form", "login"],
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
      const ph = str(f.placeholder);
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
    return `<form${ctx.root("ds-form")} method="post" action="${esc(action)}" data-thanks="${esc(str(slot(w, FORM, "thanks")))}"${redirect ? ` data-redirect="${esc(safeHref(redirect.href))}"` : ""}>${rows}${hidden}<button class="ds-btn" type="submit">${esc(str(slot(w, FORM, "submit")))}</button>${consent ? `<p class="ds-small">${esc(consent)}</p>` : ""}<p class="ds-msg" role="status" hidden></p></form>`;
  },
};

export const POSTS: WidgetDef = {
  type: "posts", label: "Posts", group: "Posts", modes: ["website"], elementor: ["posts", "ia_posts", "loop-grid", "archive-posts", "portfolio", "taxonomy-filter"],
  hint: "A grid of your posts in the IA Posts look. Posts come from the platform when the site is published.",
  slots: {
    posts: {
      type: "list", label: "Posts",
      item: {
        title: { type: "text", label: "Title" }, excerpt: { type: "text", label: "Summary" }, image: { type: "image", label: "Picture" },
        link: { type: "link", label: "Address" }, category: { type: "text", label: "Category" }, date: { type: "text", label: "Date" },
      },
      default: [],
    },
    source: { type: "data", label: "Fill from", default: "latest" },
  },
  options: { columns: { label: "Columns", type: "number", default: 3, min: 1, max: 4 }, count: { label: "How many", type: "number", default: 6, min: 1, max: 24 } },
  css: ".ds-posts{display:grid;grid-template-columns:repeat(var(--ds-posts-cols,3),minmax(0,1fr));gap:1.5em}@media (max-width:1024px){.ds-posts{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:767px){.ds-posts{grid-template-columns:1fr}}"
    + ".ds-post{display:flex;flex-direction:column;background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:var(--ds-radius-lg);overflow:hidden}.ds-post img{width:100%;height:auto;aspect-ratio:16/10;object-fit:cover;display:block}.ds-post>div{padding:1.1em 1.2em 1.3em;display:grid;gap:.5em}"
    + ".ds-post .ds-cat{justify-self:start;font-size:.72rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#fff;background:var(--ds-cat-1);padding:.2em .6em;border-radius:999px}.ds-post:nth-child(6n+2) .ds-cat{background:var(--ds-cat-2)}.ds-post:nth-child(6n+3) .ds-cat{background:var(--ds-cat-3)}.ds-post:nth-child(6n+4) .ds-cat{background:var(--ds-cat-4)}"
    + ".ds-post h3{margin:0;font-family:var(--ds-font-heading);font-size:1.15rem;line-height:1.3}.ds-post h3 a{color:inherit;text-decoration:none}.ds-post p{margin:0;color:var(--ds-muted)}.ds-post time{font-size:.8rem;color:var(--ds-muted)}",
  render(w, ctx) {
    const cols = Math.max(1, Math.min(4, Number(opt(w, POSTS, "columns")) || 3));
    const count = Math.max(1, Math.min(24, Number(opt(w, POSTS, "count")) || 6));
    if (cols !== 3) ctx.rule(`--ds-posts-cols:${cols}`);
    const rows = list(slot(w, POSTS, "posts")).slice(0, count);
    if (!rows.length) ctx.note("posts-empty", `${w.id}: no posts yet; the published site fills this from your posts`);
    const cards = rows.map((r) => {
      const img = asImage(r.image);
      const link = linkOf(r.link) ?? { href: "#" };
      const cat = str(r.category);
      const date = str(r.date);
      return `<article class="ds-post">${img ? pictureHtml(img, { ...ctx, aboveFold: false, colShare: ctx.colShare / cols }) : ""}<div>${cat ? `<span class="ds-cat">${esc(cat)}</span>` : ""}<h3><a${linkAttrs(link)}>${esc(str(r.title))}</a></h3>${str(r.excerpt) ? `<p>${esc(str(r.excerpt))}</p>` : ""}${date ? `<time>${esc(date)}</time>` : ""}</div></article>`;
    }).join("");
    return `<div${ctx.root("ds-posts")}>${cards}</div>`;
  },
};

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

export const SITE_WIDGETS: WidgetDef[] = [SITE_LOGO, SITE_TITLE, NAV_MENU, FORM, POSTS, BREADCRUMBS];
