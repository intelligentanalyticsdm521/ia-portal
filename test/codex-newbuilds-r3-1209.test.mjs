// 9 Dec 2026 - Codex grading, round 3 of the three new builds (report 2026-12-09-new-builds-r3), Portal side. Each test goes red
// when its fix is reverted.
//  1  the "IDA split this into N" line on an answer counts steps (the cards under it), never "jobs" (a move of one job showed "2 jobs")
//  2  New page > Address says when the address made from the name is taken, what the page will use instead and why
//  3  the Studio preview's menu draws a link to a draft page as a draft (dashed outline and "Draft"); a live page's link stays plain
//  4  Website Studio: the disabled Publish ("No host yet") has the provider request (Talk to {agency}, IT & Hosting) beside it
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { addressTakenNote, createPage, startingFields } from "../src/design/newPage.ts";
import { emptySite } from "../src/design/samples/blank.ts";
import { compilePage, previewHtml } from "../src/design/compile.ts";
import { markDraftLinks } from "../src/design/draftLinks.ts";
import { NEUTRAL_BRAND_KIT } from "../src/lib/brandKit.ts";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
const read = (...p) => fs.readFileSync(path.join(SRC, ...p), "utf8");

test("1. the split line counts steps, not jobs", () => {
  const src = read("components", "ida", "IdaParts.tsx");
  assert.match(src, /split this into \$\{hops\.length\} steps/);
  assert.doesNotMatch(src, /split this into \$\{hops\.length\} jobs/);
});

function siteWithMenu() {
  let s = emptySite("Your Business", "Home");
  s = { ...s, header: [{ id: "h1", columns: [{ id: "h1c", widgets: [{ id: "menu", type: "nav-menu", content: { items: [{ label: "Home", link: { href: "/" } }] } }] }] }] };
  return s;
}

test("2. a taken address says what the page will use and why; a free one says nothing", () => {
  let s = siteWithMenu();
  assert.equal(addressTakenNote(s, "Fall Aeration Special"), null, "free: no note");
  s = createPage(s, { ...startingFields(s, "Fall Aeration Special", "Your Business"), addToMenu: true }).site;
  const note = addressTakenNote(s, "Fall Aeration Special");
  assert.match(note, /^\/fall-aeration-special is already Fall Aeration Special's address, so this page will use \/fall-aeration-special-2\.$/);
  assert.equal(addressTakenNote(s, ""), null);
  const d = read("design", "ui", "NewPageDialog.tsx");
  assert.match(d, /data-testid="ds-new-page-address-hint"/);
  assert.match(d, /addressTakenNote\(p\.site, f\.name/);
});

test("3. the preview menu draws a draft page's link as a draft; a live page's link and a published page stay plain", () => {
  let s = siteWithMenu();
  s = createPage(s, { ...startingFields(s, "Fall Aeration Special", "Your Business"), addToMenu: true }).site;
  const doc = { ...s.pages[0], theme: s.theme };
  const page = compilePage(doc, { site: s, kit: NEUTRAL_BRAND_KIT, annotate: true, pagePath: "/" });
  const preview = previewHtml(page);
  const marked = markDraftLinks(preview, ["/fall-aeration-special/"]);
  assert.match(marked, /<a href="\/fall-aeration-special\/" data-draft="true"[^>]*>Fall Aeration Special<\/a>/);
  assert.doesNotMatch(marked, /<a href="\/"[^>]*data-draft/, "the home link stays plain");
  assert.match(marked, /a\[data-draft\]\{outline:1px dashed/);
  assert.match(marked, /content:"Draft"/);
  assert.equal(markDraftLinks(preview, []), preview, "nothing is a draft: unchanged");
  assert.equal(markDraftLinks(preview, ["/nowhere/"]), preview, "a link that is not in the menu: unchanged");
  assert.doesNotMatch(compilePage(doc, { site: s, kit: NEUTRAL_BRAND_KIT, pagePath: "/" }).html, /data-draft/, "a published page never has it");
  const b = read("design", "ui", "DesignBuilder.tsx");
  assert.match(b, /markDraftLinks\(previewHtml\(compiled\), drafts\)/);
  assert.match(read("design", "ui", "DesignBuilderDoor.tsx"), /pageStateAt\(s, i, live\) === "draft"/);
});

test("4. Website Studio's held Publish has the provider request beside it", () => {
  const b = read("design", "ui", "DesignBuilder.tsx");
  assert.match(b, /applyReason\?\.blocks && props\.applyHelp/);
  const door = read("design", "ui", "DesignBuilderDoor.tsx");
  assert.match(door, /applyHelp=\{draftPublish && noHost \? <ConsultingAsk serviceType="IT & Hosting Management"/);
  const ui = read("arion", "components", "Ui.tsx");
  assert.match(ui, /export function ConsultingAsk\(/);
  assert.match(door, /testId="ds-apply-host-ask" floating/, "the dialog draws over the Studio with its own styles (the bar has no ARION page styles)");
  assert.match(ui, /createPortal\(node, document\.body\)/);
  assert.match(ui, /<ConsultingAsk serviceType=\{serviceType\} triggerPage=\{triggerPage\} className="upsell-btn" \/>/, "the upsell card uses the same action");
});
