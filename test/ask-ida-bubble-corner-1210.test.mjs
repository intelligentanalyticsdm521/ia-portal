// test/ask-ida-bubble-corner-1210.test.mjs - D-ASK-IDA-FAB-OVER-ACTIONS (DEV click test, 10 Dec 2026).
//
// The Ask IDA bubble (fixed bottom right) covered page actions; it was fixed only on Settings > IDA > Voice (a row that
// measured the bubble). Fixed once for every page: while the bubble is on the screen the page's scroller (<main>, the one
// scroller) ends ABOVE it, a strip the height of the bubble and its margins, so nothing on a page is ever under it at any
// scroll position. Brandon's rule: nothing overlaps (memory feedback_ui_inline_or_column_no_overlap).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const CSS = read("src/styles/index.css");
const SHELL = read("src/components/AppShell.tsx");
const BUBBLE = read("src/components/argus/ArgusChatbot.tsx");

test("C1 while the bubble is on the screen, the page's scroller ends above it", () => {
  assert.match(SHELL, /<main[\s\S]{0,80}className="iadm-main /, "the one scroller carries the class the rule names");
  assert.match(CSS, /body:has\(\[data-ask-argus-bubble\]\) \{ --iadm-ask-band: (\d+)px;/);
  assert.match(CSS, /body:has\(\[data-ask-argus-bubble\]\) \.iadm-main \{ margin-bottom: var\(--iadm-ask-band\); \}/);
  // The strip beside the bubble is the page's own colour, not a band of another colour.
  assert.match(SHELL, /<div className="flex flex-1 min-h-0 relative bg-\[#F2F6F9\]">/);
});

test("C2 the strip is tall enough for the bubble: its bottom offset + its height + a gap", () => {
  const band = Number(/--iadm-ask-band: (\d+)px/.exec(CSS)[1]);
  // The bubble: fixed 1.25rem (20px) from the bottom on a desktop (no tab bar), py-2 around a 30px orb = 46px tall.
  assert.match(BUBBLE, /className="fixed bottom-\[calc\(1\.25rem\+var\(--iadm-tabbar-h,0px\)\)\] right-5 z-\[9000\][^"]*min-h-\[44px\][^"]*py-2/);
  assert.match(BUBBLE, /<IdaOrb size=\{30\}/);
  const bubbleTop = 20 + Math.max(44, 8 + 30 + 8);
  assert.ok(band >= bubbleTop + 8, `strip ${band}px clears the bubble's top at ${bubbleTop}px with a gap`);
});

test("C3 no bubble, no strip: a phone (tab bar), a builder, a modal or the docked chat never draw the bubble", () => {
  assert.match(BUBBLE, /\{showBubble && !phoneBar && \(/);
  assert.match(BUBBLE, /if \(builderOpen\) return null;/);
  assert.match(BUBBLE, /const showBubble = \(size === "closed" \|\| \(size === "small" && !isPhone\)\) && !modalOpen && !onChatPage;/);
});

test("C4 one rule, not one page at a time: the Voice page's own measuring is gone; bottom-right toasts rise above the strip", () => {
  assert.equal(existsSync(path.join(ROOT, "src/lib/clearOfAskIda.ts")), false);
  assert.doesNotMatch(read("src/components/ida/VoiceCalibration.tsx"), /useClearOfAskIda|bubbleRoom/);
  assert.match(read("src/components/spark/NewLeadsBanner.tsx"), /fixed bottom-\[calc\(1\.25rem\+var\(--iadm-ask-band,0px\)\)\] right-5/);
  assert.match(read("src/components/EmergencyActAsToast.tsx"), /fixed bottom-\[calc\(1\.5rem\+var\(--iadm-ask-band,0px\)\)\] right-6/);
});

test("C5 a page's sticky save bar sits on the foot of the scroller (past main's padding), above a phone's tab bar", () => {
  assert.match(SHELL, /\["--iadm-main-pad" as string\]: isPhoneNav \? [^,]+ : "var\(--iadm-main-pb, 72px\)", paddingBottom: "var\(--iadm-main-pad\)"/);
  assert.match(CSS, /\.iadm-stick-foot \{ position: sticky; bottom: calc\(var\(--iadm-tabbar-h, 0px\) - var\(--iadm-main-pad, 0px\)\); \}/);
  for (const f of ["src/pages/settings/YourBusinessPage.tsx", "src/pages/spark/SparkCustomerLifecyclePage.tsx", "src/pages/spark/SparkWebhooksPage.tsx", "src/pages/consulting/ConsultingIntakeFormPage.tsx"]) {
    // ConsultingIntakeFormPage picks its class in a ternary (release's client V2 card), so the class string is matched.
    assert.match(read(f), /(className=|: )"iadm-stick-foot /, f);
  }
});
