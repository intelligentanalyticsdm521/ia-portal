// test/brand-colors-ia-unchanged.test.mjs: brand by host, part 2 (Brandon, 10 Nov 2026).
// "portal.intelligentanalyticsdm.com must look and behave EXACTLY as today."
// Every IA platform color in page code is now brandColor("<the old value>").
// This pins that, for IA, brandColor hands back the old value byte for byte
// (so every inline style, chart color and SVG fill computes exactly as
// before), and that for IDA none of IA's orange / blue family is left.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { brandColorFor, brandKeyForHost, themeForKey, IA_THEME, IDA_THEME, IDA_COLORS, WARNING_COLORS } from "../src/config/brand.ts";
import { PRODUCT_COLORS } from "../src/config/productTheme.ts";

const PRODUCT_COLORS_GUARD = [...new Set(Object.entries(PRODUCT_COLORS).filter(([k]) => k !== "consulting").map(([, v]) => v.toUpperCase()))];

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(ROOT, "package.json"));
const ts = require("typescript");
const IA_FAMILY = /#(?:EF6C33|0C4A60|D75A25|D85F2A|D85A25|D95E2B|D95D27|0A3D50|083747|3D6E80|A8CDD8|ABDFF1)(?![0-9a-f])|rgba?\(\s*(?:239\s*,?\s*108\s*,?\s*51|12\s*,?\s*74\s*,?\s*96)\b/i;

/** Every literal handed to brandColor(...) in src, with its file and line. */
function wrappedLiterals() {
  const out = [];
  const walk = (rel) => {
    const abs = path.join(ROOT, rel);
    if (fs.statSync(abs).isDirectory()) { for (const e of fs.readdirSync(abs)) walk(`${rel}/${e}`); return; }
    if (!/\.(ts|tsx)$/.test(rel) || /\.d\.ts$/.test(rel)) return;
    const text = fs.readFileSync(abs, "utf8");
    if (!text.includes("brandColor(")) return;
    const sf = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, rel.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const visit = (n) => {
      if (ts.isCallExpression(n) && n.expression.getText(sf) === "brandColor" && n.arguments.length === 1) {
        const a = n.arguments[0];
        let value = null;
        if (ts.isStringLiteral(a) || ts.isNoSubstitutionTemplateLiteral(a)) value = a.text;
        else if (ts.isTemplateExpression(a)) value = a.head.text + a.templateSpans.map((s) => "${…}" + s.literal.text).join("");
        if (value !== null) out.push({ file: rel, line: sf.getLineAndCharacterOfPosition(a.getStart(sf)).line + 1, value });
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  };
  walk("src");
  return out;
}

const LITERALS = wrappedLiterals();

test("the IA address is the IA brand, and the IA theme maps no color at all", () => {
  assert.equal(brandKeyForHost("portal.intelligentanalyticsdm.com"), "ia");
  assert.equal(brandKeyForHost("localhost"), "ia", "dev and any unlisted host with no setting");
  assert.deepEqual({ ...IA_THEME.colorMap }, {});
  assert.equal(themeForKey("ia"), IA_THEME);
});

test("IA: every wrapped page-code color comes back byte for byte as it was written", () => {
  // 11 Nov 2026: the old builder shell (BuilderShell, WebsiteBuilder and their panels) is deleted and took its colors with it.
  assert.ok(LITERALS.length >= 250, `found ${LITERALS.length} wrapped colors`);
  const ia = brandColorFor("ia");
  for (const { file, line, value } of LITERALS) assert.equal(ia(value), value, `${file}:${line}`);
  for (const v of ["#EF6C33", "#ef6c33", "#EF6C3318", "rgba(239,108,51,0.08)", "rgb(12 74 96 / .5)", "1px solid #0C4A60"]) assert.equal(ia(v), v);
});

test("IDA: no wrapped page-code color keeps IA orange or IA blue", () => {
  const ida = brandColorFor("ida");
  for (const { file, line, value } of LITERALS) {
    assert.doesNotMatch(ida(value), IA_FAMILY, `${file}:${line} ${value} -> ${ida(value)}`);
  }
  assert.equal(ida("#EF6C33"), IDA_COLORS.ultraviolet);
  assert.equal(ida("#0C4A60"), IDA_COLORS.midnight);
  assert.equal(ida("#EF6C3355"), `${IDA_COLORS.ultraviolet}55`, "alpha kept");
  assert.equal(ida("rgba(12,74,96,0.8)"), "rgba(15,22,48,0.8)");
  assert.equal(ida("linear-gradient(135deg, #1A3A4A 0%, #0C4A60 100%)"), `linear-gradient(135deg, #1A3A4A 0%, ${IDA_COLORS.midnight} 100%)`);
});

test("product colors are never remapped, on either brand", () => {
  for (const key of ["ia", "ida"]) {
    const c = brandColorFor(key);
    for (const hex of PRODUCT_COLORS_GUARD) assert.equal(c(hex), hex, `${key} ${hex}`);
  }
  for (const from of Object.keys(IDA_THEME.colorMap)) assert.ok(!PRODUCT_COLORS_GUARD.includes(from.toUpperCase()), `${from} is a product color`);
});

// ── WARNINGS (Brandon, 10 Nov 2026 23:55Z, PLAN_IDA_WORK_2026-11-10 T4) ──────────────────────────
// "go with your recommendation ... keep it brand focused": warnings no longer use IA orange (which
// turned Ultraviolet, the button color, on the IDA address). They use the warning amber of
// src/config/brand.ts WARNING_COLORS, the same on BOTH addresses. So on the IA address these, and
// only these, changed from IA orange to amber; every other wrapped color above is still byte for byte
// IA's. Each changed usage (file: what it colors -> token):
export const WARNING_USAGES = Object.freeze([
  // ARION > SEO > Site Audit
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "Site health score 50-79 (Needs attention): card edge", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "issue bar: the warnings share", "mark"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "Warnings count badge", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "Page Health 50-79%: card edge", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "issues chart: Warnings slice", "mark"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "status codes chart: 4XX slice", "mark"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "issue list: warning severity badge (white words)", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "Warnings summary chip", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "pages table: 3xx status", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "pages table: load over 1 second", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "pages table: warnings count", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "page weight table: over 1,000 KB", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "issue detail: warning severity badge (white words)", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "crawled pages table: warnings count", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "issues by category chart: Warnings bars", "mark"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "issues by category table: Warn heading", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "issues by category table: warnings count", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "page detail: overall result with warnings", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "page detail: 3xx status", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "page detail: Warnings stat edge", "mark"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "page detail: title length warning value", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "page detail: description length warning value", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "page preview: title length warning", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "page preview: description length warning", "text"],
  ["src/arion/pages/seo/SeoSiteAudit.tsx", "plugin audit: Warning severity word", "text"],
  // ARION > SEO > Overview, Competitors, AI Search, Market Monitor
  ["src/arion/pages/seo/SeoOverview.tsx", "Site health 50-79 (Needs Attention)", "text"],
  ["src/arion/pages/seo/SeoOverview.tsx", "issues chart: Warnings", "mark"],
  ["src/arion/pages/seo/SeoCompetitors.tsx", "competitor link strength 40-69: card edge", "text"],
  ["src/arion/pages/seo/SeoCompetitors.tsx", "competitor limit reached notice: words", "text"],
  ["src/arion/pages/seo/SeoCompetitors.tsx", "competitor limit reached notice: background", "tint"],
  ["src/arion/pages/seo/SeoAiSearch.tsx", "prompts table: engines citing competitors", "text"],
  ["src/arion/pages/seo/MarketMonitorWatchlistModal.tsx", "over the watchlist limits notice: background", "tint"],
  ["src/arion/pages/seo/MarketMonitorWatchlistModal.tsx", "over the watchlist limits notice: edge", "mark"],
  // ARION > Business > Reviews and Insights reports: the 3-star (mixed) step of the rating scale;
  // Return Visitor Rate below the 15% benchmark
  ["src/arion/pages/business/BusinessReviews.tsx", "rating distribution: 3 stars", "mark"],
  ["src/arion/pages/analytics/IAInsightsReports.tsx", "Return Visitor Rate under 15%: card edge", "mark"],
  ["src/arion/pages/analytics/IAInsightsReports.tsx", "rating distribution: 3 stars", "mark"],
  // Insights (every product): Focus on and Major focus
  ["src/config/chartPalette.ts", "INSIGHT_COLORS.focus (Focus on)", "text"],
  ["src/config/chartPalette.ts", "INSIGHT_COLORS.major (Major focus; was darker orange #B8461A)", "strong"],
  // Insights BI v2 (11 Nov 2026): the Focus dot, its badge and its notice
  ["src/config/chartPalette.ts", "INSIGHT_COLORS.focusMark (Focus dot and bar)", "mark"],
  ["src/config/chartPalette.ts", "INSIGHT_COLORS.focusFill (Focus badge)", "fill"],
  ["src/config/chartPalette.ts", "INSIGHT_COLORS.focusTint (Focus notice background)", "tint"],
]);
// Not in page code, also warnings now amber: Platform Admin > Client-Facing Error Log's warning icon
// (src/pages/PlatformAdminPage.tsx, text-iadm-warningText) and the ARION ".warn-notice" box
// (src/styles/index.css, --iadm-warning-tint / -mark / -strong).

test("warnings: each listed usage is a warning token, and that is every warning token in page code", () => {
  const want = {};
  for (const [file, , tok] of WARNING_USAGES) want[`${file}|${tok}`] = (want[`${file}|${tok}`] || 0) + 1;
  const found = {};
  const walk = (rel) => {
    const abs = path.join(ROOT, rel);
    if (fs.statSync(abs).isDirectory()) { for (const e of fs.readdirSync(abs)) walk(`${rel}/${e}`); return; }
    if (!/\.(ts|tsx)$/.test(rel) || rel === "src/config/brand.ts") return;
    for (const m of fs.readFileSync(abs, "utf8").matchAll(/WARNING_COLORS\.(\w+)/g)) found[`${rel}|${m[1]}`] = (found[`${rel}|${m[1]}`] || 0) + 1;
  };
  walk("src");
  assert.deepEqual(found, want);
  assert.match(fs.readFileSync(path.join(ROOT, "src/pages/PlatformAdminPage.tsx"), "utf8"), /<AlertTriangle className="h-4 w-4 text-iadm-warningText" \/>/);
  assert.match(fs.readFileSync(path.join(ROOT, "src/styles/index.css"), "utf8"),
    /\.arion-page \.warn-notice \{ background: rgb\(var\(--iadm-warning-tint\)\); border: 1px solid rgb\(var\(--iadm-warning-mark\) \/ 0\.35\);[^}]*color: rgb\(var\(--iadm-warning-strong\)\);/);
});

test("warnings: the same amber on both addresses; brandColor leaves it exactly as written", () => {
  for (const key of ["ia", "ida"]) {
    const c = brandColorFor(key);
    for (const v of Object.values(WARNING_COLORS)) assert.equal(c(v), v, `${key} ${v}`);
  }
  for (const v of Object.values(WARNING_COLORS)) {
    assert.doesNotMatch(v, IA_FAMILY, "a warning is never IA orange or blue");
    assert.ok(!Object.keys(IDA_THEME.colorMap).map((k) => k.toUpperCase()).includes(v.toUpperCase()), `${v} is not remapped`);
    assert.ok(!Object.values(IDA_THEME.colorMap).map((k) => k.toUpperCase()).includes(v.toUpperCase()), `${v} is not an IDA brand color`);
  }
});
