// test/brand-chrome.test.mjs — the page chrome follows the address's brand
// (brand by host, 10 Nov 2026). Runs src/lib/brandChrome.ts against a jsdom
// copy of the real index.html: IA changes nothing at all; IDA swaps the title,
// icons, manifest and theme color, sets the color variables, and recolors the
// app's own stylesheet while a stylesheet a page injects (a business's own
// content) keeps its colors.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { applyBrandChrome } from "../src/lib/brandChrome.ts";
import { IA_THEME, IDA_THEME } from "../src/config/brand.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INDEX = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

const APP_CSS = ".iadm-btn-primary { background-color: #EF6C33; } .iadm-header { color: rgb(12, 74, 96); } .arion { color: #2D9CDB; }";
const BUSINESS_CSS = ".their-button { background-color: #EF6C33; }";

function page() {
  const dom = new JSDOM(INDEX, { url: "https://portal.getida.ai/app/overview" });
  const doc = dom.window.document;
  const app = doc.createElement("style");
  app.setAttribute("data-vite-dev-id", "src/styles/index.css");
  app.textContent = APP_CSS;
  doc.head.appendChild(app);
  const theirs = doc.createElement("style");
  theirs.textContent = BUSINESS_CSS;
  doc.head.appendChild(theirs);
  return { dom, doc, app, theirs };
}

// jsdom keeps a color as written (#RRGGBB) while a browser reports rgb(); compare channels.
const channels = (v) => {
  const hex = /^#([0-9a-f]{6})$/i.exec(v.trim());
  if (hex) { const n = parseInt(hex[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(","); }
  return (v.match(/\d+/g) || []).slice(0, 3).join(",");
};
const ruleColor = (styleEl, i, prop) => channels(styleEl.sheet.cssRules[i].style.getPropertyValue(prop));

test("IA: nothing in the document changes", () => {
  const { doc } = page();
  const before = doc.documentElement.outerHTML;
  const sheetsBefore = [...doc.querySelectorAll("style")].map((s) => [...s.sheet.cssRules].map((r) => r.cssText).join("\n"));
  applyBrandChrome(doc, "ia", IA_THEME);
  assert.equal(doc.documentElement.outerHTML, before);
  const sheetsAfter = [...doc.querySelectorAll("style")].map((s) => [...s.sheet.cssRules].map((r) => r.cssText).join("\n"));
  assert.deepEqual(sheetsAfter, sheetsBefore);
});

test("IDA: title, tab icons, manifest, theme color and home-screen title", () => {
  const { doc } = page();
  applyBrandChrome(doc, "ida", IDA_THEME);
  assert.equal(doc.title, "IDA Portal");
  assert.equal(doc.documentElement.getAttribute("data-brand"), "ida");
  const hrefs = [...doc.querySelectorAll("link[href]")].map((l) => l.getAttribute("href"));
  assert.ok(hrefs.includes("/ida-favicon.svg"));
  assert.ok(hrefs.includes("/ida-manifest.webmanifest"));
  assert.ok(hrefs.includes("/ida-apple-touch-icon.png"));
  for (const ia of ["/favicon.svg", "/favicon.ico", "/favicon-32.png", "/icon-192.png", "/apple-touch-icon.png", "/manifest.webmanifest"]) {
    assert.ok(!hrefs.includes(ia), `${ia} swapped`);
  }
  assert.equal(doc.querySelectorAll('link[rel="apple-touch-startup-image"]').length, 0, "IA launch images dropped");
  assert.equal(doc.querySelector('meta[name="theme-color"]').getAttribute("content"), "#0F1630");
  assert.equal(doc.querySelector('meta[name="apple-mobile-web-app-title"]').getAttribute("content"), "IDA Portal");
});

test("IDA: color variables on <html>", () => {
  const { doc } = page();
  applyBrandChrome(doc, "ida", IDA_THEME);
  const s = doc.documentElement.style;
  assert.equal(s.getPropertyValue("--iadm-orange"), "139 61 255");
  assert.equal(s.getPropertyValue("--iadm-dark-blue"), "15 22 48");
  assert.equal(s.getPropertyValue("--iadm-rail"), "15 22 48");
});

test("IDA: the app's stylesheet is recolored; a business's own stylesheet is not; products keep their colors", () => {
  const { doc, app, theirs } = page();
  applyBrandChrome(doc, "ida", IDA_THEME);
  assert.equal(ruleColor(app, 0, "background-color"), "139,61,255", "orange -> Ultraviolet");
  assert.equal(ruleColor(app, 1, "color"), "15,22,48", "Core Blue -> Midnight");
  assert.equal(ruleColor(app, 2, "color"), "45,156,219", "ARION stays ARION");
  assert.equal(ruleColor(theirs, 0, "background-color"), "239,108,51", "a business's orange stays theirs");
});

test("IDA: an app stylesheet added later (lazy page, dev reload) is recolored too", async () => {
  const { doc } = page();
  applyBrandChrome(doc, "ida", IDA_THEME);
  const late = doc.createElement("style");
  late.setAttribute("data-vite-dev-id", "src/pages/late.css");
  late.textContent = ".late { border-color: #EF6C33; }";
  doc.head.appendChild(late);
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(ruleColor(late, 0, "border-color"), "139,61,255");
});
