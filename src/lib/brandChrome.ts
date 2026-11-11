// src/lib/brandChrome.ts — the page chrome follows the brand of the web
// address (brand by host, Brandon 10 Nov 2026): tab title, tab icon, install
// manifest and icons, the browser theme color, and the platform colors.
//
// index.html and the stylesheet ARE the Intelligent Analytics white label, so
// for the IA brand this does nothing at all (current clients see no change).
// For the IDA brand it:
//   1. swaps the title, the <link> icons / manifest and the theme-color meta;
//   2. sets the --iadm-* color variables (index.css, Tailwind iadm-* tokens);
//   3. recolors the APP'S OWN stylesheets (the built /assets/*.css, or Vite's
//      dev <style data-vite-dev-id>) from IA's colors to IDA's with the
//      theme's colorMap: "Midnight replaces today's blue, Ultraviolet replaces
//      today's orange" (MOCKUP_IDA_BRAND_2026-11-10.html). Product colors are
//      not in the map. Stylesheets a page injects for a business's own
//      content (builder previews, a business's brand colors) are never
//      touched, and neither are inline styles: a business may have picked
//      IA's orange as ITS color, and that must stay its color.
// The warning amber (--iadm-warning*, brand.ts WARNING_COLORS; Brandon,
// 10 Nov 2026) is NOT a brand color: it is in no colorMap and no cssVars, so
// a warning reads the same amber on both addresses
// (test/brand-warning-color.test.mjs).
import { BRAND_KEY, BRAND_THEME, makeRecolor, type BrandKey, type BrandTheme } from "../config/brand";

function isAppStylesheet(node: Element | null, origin: string): boolean {
  if (!node) return false;
  if (node.tagName === "STYLE") return node.hasAttribute("data-vite-dev-id");
  if (node.tagName === "LINK") {
    const href = (node as HTMLLinkElement).href || "";
    return /stylesheet/i.test(node.getAttribute("rel") || "") && href.startsWith(`${origin}/assets/`);
  }
  return false;
}

function recolorRules(rules: CSSRuleList, recolor: (v: string) => string): void {
  for (let i = 0; i < rules.length; i += 1) {
    const rule = rules[i] as CSSRule & { style?: CSSStyleDeclaration; cssRules?: CSSRuleList };
    const style = rule.style;
    if (style) {
      for (let j = 0; j < style.length; j += 1) {
        const prop = style[j];
        const value = style.getPropertyValue(prop);
        const next = recolor(value);
        if (next !== value) style.setProperty(prop, next, style.getPropertyPriority(prop));
      }
    }
    if (rule.cssRules) recolorRules(rule.cssRules, recolor);
  }
}

/**
 * Apply the brand's chrome to the document. Safe to call once at start-up;
 * returns early for the IA brand. Never throws (a chrome problem must not
 * stop the Portal from loading).
 */
export function applyBrandChrome(
  doc: Document = document,
  key: BrandKey = BRAND_KEY,
  theme: BrandTheme = BRAND_THEME,
): void {
  if (key === "ia") return;
  try {
    const root = doc.documentElement;
    root.setAttribute("data-brand", key);

    // 1. title, icons, manifest, theme color, home-screen title
    doc.title = theme.documentTitle;
    doc.querySelectorAll("link[href]").forEach((el) => {
      const to = theme.links[el.getAttribute("href") || ""];
      if (to) el.setAttribute("href", to);
      // The iOS launch images are drawn from the IA icon: drop them (a plain
      // white launch screen) rather than show IA's mark on the IDA address.
      if (el.getAttribute("rel") === "apple-touch-startup-image") el.remove();
    });
    doc.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme.themeColor);
    doc.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute("content", theme.appTitle);

    // 2. color variables
    for (const [name, value] of Object.entries(theme.cssVars)) root.style.setProperty(name, value);

    // 3. the app's own stylesheets, now and as more load (lazy pages, dev HMR)
    const recolor = makeRecolor(theme.colorMap);
    const origin = doc.defaultView?.location?.origin ?? "";
    const done = new WeakSet<CSSStyleSheet>();
    const recolorNode = (node: Element) => {
      if (!isAppStylesheet(node, origin)) return;
      const sheet = (node as HTMLLinkElement | HTMLStyleElement).sheet as CSSStyleSheet | null;
      if (!sheet) {
        if (node.tagName === "LINK") node.addEventListener("load", () => recolorNode(node), { once: true });
        return;
      }
      if (done.has(sheet)) return;
      done.add(sheet);
      try { recolorRules(sheet.cssRules, recolor); } catch { /* not readable: leave it */ }
    };
    doc.querySelectorAll("link[rel~='stylesheet'], style").forEach(recolorNode);

    const Observer = doc.defaultView?.MutationObserver;
    if (Observer) {
      new Observer((records) => {
        for (const r of records) {
          if (r.type === "characterData" || (r.type === "childList" && r.target.nodeType === 1 && (r.target as Element).tagName === "STYLE")) {
            // Vite dev HMR rewrites a <style>'s text: a new sheet object.
            const el = r.target.nodeType === 1 ? (r.target as Element) : r.target.parentElement;
            if (el) recolorNode(el);
          }
          r.addedNodes.forEach((n) => { if (n.nodeType === 1) recolorNode(n as Element); });
        }
      }).observe(doc.head, { childList: true, subtree: true, characterData: true });
    }
  } catch (err) {
    console.warn("[brand] chrome not applied:", err);
  }
}
