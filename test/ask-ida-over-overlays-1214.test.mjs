// test/ask-ida-over-overlays-1214.test.mjs - D-ASK-IDA-FAB-OVER-CONTINUE (14 Dec 2026).
//
// The 10 Dec fix (ask-ida-bubble-corner-1210) keeps the Ask IDA bubble off the PAGE: <main> ends above it. A hand-rolled
// modal or drawer is not in <main>: it is `fixed inset-0` at z 40-80 while the bubble is z 9000, so the bubble sat over
// the overlay's bottom-right Save / Continue / Next (SPARK rule + template dialogs, Settings drawers, Billing add-ons,
// Get started, the Build interview panel that opens in the bubble's own corner). IadmModal already hides the bubble
// (lib/modalOpen.ts); every other full-screen overlay now does too, by one CSS rule. Tours point AT the bubble, so they
// are the only overlays that keep it. Brandon's rule: nothing overlaps (memory feedback_ui_inline_or_column_no_overlap).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const CSS = read("src/styles/index.css");

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.tsx$/.test(name)) out.push(p);
  }
  return out;
}

// Every JSX opening tag whose literal class list carries both `fixed` and `inset-0`.
function overlays() {
  const found = [];
  for (const file of walk(path.join(ROOT, "src"))) {
    const text = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    const re = /<[a-zA-Z][\w.]*\s[^<>]*?className=(?:"([^"]*)"|\{`([^`]*)`\}|\{"([^"]*)"\})[^<>]*?>/g;
    let m;
    while ((m = re.exec(text))) {
      const cls = (m[1] ?? m[2] ?? m[3] ?? "").split(/\s+/);
      if (cls.includes("fixed") && cls.includes("inset-0")) {
        found.push({ file: path.relative(ROOT, file).replace(/\\/g, "/"), tag: m[0], keeps: /\bdata-keeps-ask-ida\b/.test(m[0]) });
      }
    }
  }
  return found;
}

test("O1 any full-screen overlay on the screen hides the bubble; a hidden one and a keeper do not", () => {
  assert.match(CSS, /body:has\(\.fixed\.inset-0:not\(\[data-keeps-ask-ida\]\):not\(\[hidden\]\):not\(\[style\*="display: none"\]\)\) \[data-ask-argus-bubble\] \{ display: none; \}/);
});

test("O2 the tours, the walkthrough runner and the bubble's own chat keep the bubble (tour steps point at it)", () => {
  assert.match(read("src/journeys/argusDoJourney.ts"), /targetSelector: '\[data-tour="ask-argus-bubble"\]'/);
  assert.match(read("src/components/GuidedTour.tsx"), /<div className="fixed inset-0 z-\[9997\]" data-keeps-ask-ida /);
  assert.match(read("src/components/walkthroughs/InteractiveWalkthroughRunner.tsx"), /data-keeps-ask-ida\n\s+className="fixed inset-0 z-\[9997\]"/);
  assert.match(read("src/components/argus/AskArgusPanel.tsx"), /data-tour="ask-argus-panel"\n\s+data-keeps-ask-ida/);
});

test("O3 every other full-screen overlay hides the bubble: only the three keepers carry the mark", () => {
  const all = overlays();
  const keepers = all.filter((o) => o.keeps).map((o) => o.file).sort();
  assert.deepEqual(keepers, ["src/components/GuidedTour.tsx", "src/components/walkthroughs/InteractiveWalkthroughRunner.tsx"]);
  // The overlays the bubble used to sit over (z below 9000) are all found by the rule's selector.
  const under = all.filter((o) => !o.keeps && /\bz-(?:40|50|\[(?:44|60|75|80|100)\])(?![\w-])/.test(o.tag)).map((o) => o.file);
  for (const f of [
    "src/pages/spark/SparkTemplatesPage.tsx",
    "src/pages/spark/SparkRulesPage.tsx",
    "src/pages/settings/YourBusinessPage.tsx",
    "src/pages/spark/SparkWebhooksPage.tsx",
    "src/components/billing/AddonsSection.tsx",
    "src/components/command/GetStartedCard.tsx",
    "src/pages/settings/TenantSettings.tsx",
    "src/components/insights/InsightsBI.tsx",
  ]) assert.ok(under.includes(f), `${f} has a full-screen overlay under the bubble that the rule now covers`);
  assert.ok(under.length >= 30, `found ${under.length} overlays below the bubble`);
  // The Build interview panel opens in the bubble's own corner (sm:bottom-5 sm:right-5): it is an overlay the rule sees.
  assert.ok(all.some((o) => o.file === "src/arion/build/ArgusInterviewPanel.tsx" && !o.keeps));
});
