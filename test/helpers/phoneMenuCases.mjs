// test/helpers/phoneMenuCases.mjs: what the phone menu styles (approved mockup
// MOCKUP_PHONE_MENUS_2026-11-15, Brandon, 15 Nov 2026) may change in a design
// that has no Phone menu setting, and what they may not.
//
// For every case (the AI build's header with every Menu option, the same with
// mega menus, the IA sample site, the blank site and every page, post, header
// and footer start) and every page:
//   rest.html  the page's HTML with each Menu (<nav class="ds-nav ...">) cut out
//              (and its CSS and the CSS and script files' names, compared below)
//   rest.css   the page's CSS with the Menu's own CSS pieces cut out
//   rest.js    the page's script with the Menu's own scripts cut out
//   navs       the Menus themselves (first page in full, every page as a SHA-256)
// The snapshot (test/fixtures/phone-menu-before-1115.json) was made by this
// function on review/1111 before the phone menu styles (15 Nov 2026). The test
// holds the "rest" equal: only the Menu's markup, CSS and script may change.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";

// Hotfix 8 Dec 2026: a page drawn with a Brand kit now loads the kit's web fonts (one link in the head, made after
// this snapshot). The snapshot's pages loaded no fonts, so that link is left out here; nothing else may change.
const withoutKitFontLink = (h) => h.replace(/<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin><link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/css2\?[^"]*">/, "");

// Hotfix 8 Dec 2026 (IA Game Lab): a stuck header has the page's background, and outline buttons on a band with its own
// text colour take that colour. Both rules came after this snapshot; nothing else may change.
const withoutHotfix1208Css = (c) => c.replace(".ds-stick{position:sticky;top:0;z-index:40;background:var(--ds-bg)}", ".ds-stick{position:sticky;top:0;z-index:40}").replace(/\.d-[A-Za-z0-9_-]+ \.ds-btn:where\(\.ds-outline,\.ds-ghost\)\{color:inherit;border-color:currentColor\}/g, "");

export async function phoneMenuCases(ROOT) {
  const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
  const { normalizeSite } = await imp("src/design/schema.ts");
  const { compileSite } = await imp("src/design/compile.ts");
  const { minCss, minJs } = await imp("src/design/html.ts");
  const { NAV_MENU } = await imp("src/design/widgets/site.ts");
  const { iaSampleSite, IA_SAMPLE_KIT } = await imp("src/design/samples/iaHome.ts");
  const { PAGE_STARTS, POST_STARTS, HEADER_STARTS, FOOTER_STARTS, startSite } = await imp("src/design/samples/siteStarts.ts");
  const { blankSite } = await imp("src/design/samples/blank.ts");
  const { kitFromBrand } = await imp("src/arion/build/buildForm.ts");
  const { SERVICES, DENTAL } = await imp("test/helpers/megaMenuSamples.mjs");
  const FIXTURE = JSON.parse(fs.readFileSync(path.join(ROOT, "test/fixtures/ai-build-site.json"), "utf8"));
  const KIT = kitFromBrand({ colors: { primary: "#14532D", secondary: "#F59E0B", accent: "#65A30D" }, fonts: { heading: "Oswald", body: "Inter" }, logoUrl: null, hasBrand: true });
  const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
  const NAV = /<nav class="ds-nav[^"]*"[\s\S]*?<\/nav>/g;
  // The Menu's own CSS and scripts (as the code now defines them), longest first so no piece is cut in half.
  const cssPieces = [NAV_MENU.css, ...Object.values(NAV_MENU.extraCss ?? {})].map((c) => minCss(c)).filter(Boolean).sort((a, b) => b.length - a.length);
  const jsPieces = [NAV_MENU.js, ...Object.values(NAV_MENU.extraJs ?? {})].filter(Boolean).map((s) => minJs(s.code)).sort((a, b) => b.length - a.length);
  const cut = (s, pieces) => pieces.reduce((acc, p) => acc.split(p).join(""), s);
  const out = { pages: {}, navs: {} };
  const put = (key, site, kit) => {
    const c = compileSite(site, { kit });
    c.pages.forEach((p, i) => {
      const navs = [...p.html.matchAll(NAV)].map((m) => m[0]);
      out.pages[`${key}#${i}`] = {
        // (the CSS and script are compared on their own: the <style> and the files' names, which carry their hash, are left out)
        html: sha(withoutKitFontLink(p.html).replace(NAV, "<nav>").replace(/<style>[\s\S]*?<\/style>/, "<style>").replace(/assets\/p-[0-9a-f]+\.(css|js)/g, "assets/p.$1")),
        css: sha(withoutHotfix1208Css(cut(p.criticalCss, cssPieces)) + "|" + withoutHotfix1208Css(cut(p.css, cssPieces))),
        // (the scripts are joined by line breaks, so the line breaks are left out)
        js: sha(cut(p.js, jsPieces).replace(/\n/g, "")),
        navs: sha(navs.join("\n")),
      };
      if (i === 0) out.navs[key] = navs;
    });
  };
  const ai = (fix) => {
    const s = structuredClone(FIXTURE);
    if (fix) for (const p of s.parts) for (const sec of p.sections) for (const c of sec.columns) c.widgets = c.widgets.map((w) => (w.type === "nav-menu" ? fix(structuredClone(w)) : w));
    return normalizeSite(s);
  };
  put("ai-build", ai(), KIT);
  const variants = {
    underline: { pointer: "underline" }, framed: { pointer: "framed" }, background: { pointer: "background" },
    chevron: { indicator: "chevron" }, plus: { indicator: "plus" },
    bpPhone: { breakpoint: "phone" }, bpNever: { breakpoint: "never" },
    dropdown: { phoneMenu: "dropdown" }, screen: { phoneMenu: "screen" }, button: { phoneMenu: "button" },
    center: { align: "center" },
  };
  for (const [k, o] of Object.entries(variants)) put(`ai-build-${k}`, ai((w) => ({ ...w, options: { ...(w.options ?? {}), ...o } })), KIT);
  // Mega menus (two panels and columns), as the folded list today, on each phone menu.
  const mega = (w) => ({ ...w, content: { ...w.content, items: [SERVICES, DENTAL, ...w.content.items.slice(2)] } });
  for (const pm of ["dropdown", "screen", "button"]) put(`ai-build-mega-${pm}`, ai((w) => ({ ...mega(w), options: { ...(w.options ?? {}), phoneMenu: pm } })), KIT);
  // A link with a plain list under it.
  put("ai-build-dropdowns", ai((w) => ({ ...w, content: { ...w.content, items: w.content.items.map((r, i) => (i === 1 ? { ...r, children: [{ label: "Cleaning", link: { href: "/services/cleaning/" } }, { label: "Repairs", link: { href: "/services/repairs/" } }] } : r)) } })), KIT);
  put("ia-sample", iaSampleSite(), IA_SAMPLE_KIT);
  const ctx = { name: "Cedar Ridge", menu: [{ label: "Home", link: { href: "/" } }, { label: "Services", link: { href: "/services/" }, children: [{ label: "Cleaning", link: { href: "/services/cleaning/" } }] }, { label: "Contact", link: { href: "/contact/" } }], booking: { label: "Book now", href: "/book/" }, phone: "(319) 555-0142" };
  for (const s of HEADER_STARTS) put(`header-${s.id}`, normalizeSite(startSite(null, s, ctx)), KIT);
  // The blank site and every page, post and footer start (test/design-output-pinned.test.mjs's set).
  put("blank", blankSite("Briarwood"), KIT);
  for (const s of [...PAGE_STARTS, ...POST_STARTS, ...FOOTER_STARTS]) put(`start-${s.kind}-${s.id}`, normalizeSite(startSite(null, s, ctx)), KIT);
  return out;
}

/**
 * A Menu's markup with the phone menu styles' pieces taken out (the style's class, the rows that open a
 * level, Back and the titles, All of, the drop-down Menu's bottom row) and the bottom's buttons put in one
 * order: what is left must be the Menu's markup from before the styles.
 */
export function withoutPhonePieces(nav) {
  return nav
    .replace(/ ds-ps-[sad]\b/, "").replace(/ ds-pm-d\b/, "")
    .replace(/<button class="ds-px-go"[\s\S]*?<\/button>/g, "").replace(/<button class="ds-px-gr"[\s\S]*?<\/button>/g, "")
    .replace(/<(div|li) class="ds-px-hd">[\s\S]*?<\/\1>/g, "").replace(/<li class="ds-px-all">[\s\S]*?<\/li>/g, "").replace(/<a class="ds-px-all"[^>]*>[\s\S]*?<\/a>/g, "")
    .replace(/<li class="ds-px-ft">[\s\S]*?<\/li>/g, "").replace(/<li class="ds-px">/g, "<li>").replace(/<ul id="[\w-]+-x\d+">/g, "<ul>").replace(/ id="[\w-]+-[gc]\d+-l"/g, "")
    .replace(/<a class="ds-pm-cta"[^>]*>[^<]*<\/a>/g, "").replace(/<div class="ds-pm-fb">([\s\S]*?)<\/div>/, "$1");
}
