// test/helpers/plainMenuCases.mjs: the plain-menu pages the "plain menus
// unchanged" test pins (test/website-mega-menu.test.mjs). The snapshot,
// test/fixtures/plain-menus-review1111.json, was made by this same function
// run against a clean copy of review/1111 (before the mega menu work, 15 Nov
// 2026): every page's HTML, CSS and script as a SHA-256, and the first page's
// menus in full, for the AI build's header (with every Menu option), the IA
// sample site and every header template.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";

export async function plainMenuCases(ROOT) {
  const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
  const { normalizeSite } = await imp("src/design/schema.ts");
  const { compileSite } = await imp("src/design/compile.ts");
  const { iaSampleSite, IA_SAMPLE_KIT } = await imp("src/design/samples/iaHome.ts");
  const { HEADER_STARTS, startSite } = await imp("src/design/samples/siteStarts.ts");
  const { kitFromBrand } = await imp("src/arion/build/buildForm.ts");
  const FIXTURE = JSON.parse(fs.readFileSync(path.join(ROOT, "test/fixtures/ai-build-site.json"), "utf8"));
  const KIT = kitFromBrand({ colors: { primary: "#14532D", secondary: "#F59E0B", accent: "#65A30D" }, fonts: { heading: "Oswald", body: "Inter" }, logoUrl: null, hasBrand: true });
  const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
  const navs = (html) => [...html.matchAll(/<nav class="ds-nav[^"]*"[\s\S]*?<\/nav>/g)].map((m) => m[0]);
  const out = { pages: {}, navs: {} };
  const put = (key, site, kit) => {
    const c = compileSite(site, { kit });
    c.pages.forEach((p, i) => {
      out.pages[`${key}#${i}`] = { html: sha(p.html), css: sha(p.criticalCss + "|" + p.css), js: sha(p.js) };
      if (i === 0) out.navs[key] = navs(p.html);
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
  // A link that says "Opens: A list of links" is the plain menu too.
  put("ai-build-opens-list", ai((w) => ({ ...w, content: { ...w.content, items: w.content.items.map((r) => ({ ...r, opens: "list" })) } })), KIT);
  put("ia-sample", iaSampleSite(), IA_SAMPLE_KIT);
  const ctx = { name: "Cedar Ridge", menu: [{ label: "Home", link: { href: "/" } }, { label: "Services", link: { href: "/services/" }, children: [{ label: "Cleaning", link: { href: "/services/cleaning/" } }] }, { label: "Contact", link: { href: "/contact/" } }], booking: { label: "Book now", href: "/book/" }, phone: "(319) 555-0142" };
  for (const s of HEADER_STARTS) put(`header-${s.id}`, normalizeSite(startSite(null, s, ctx)), KIT);
  return out;
}
