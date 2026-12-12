// 9 Dec 2026 - Codex "agent output quality" r9 defects, Portal side. Each check goes red when its fix is reverted.
//  1 modal above the Ask IDA panel   3 (placeholder, ARION)   5 (link, LUMEN)
//  2/9 brand check beside the words   6 all issues + what clears each   7 compact rows + Agents filter   8 plan card on SPARK Overview
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MODAL_OVER_ASK_IDA_Z } from "../src/components/IadmModal.tsx";
import { oneLineOf } from "../src/components/argus/team/NeedsYouList.tsx";
import { PANEL_ROWS } from "../src/components/ida/IdaNeedsYou.tsx";
import { senderSample } from "../src/components/argus/team/DraftPreview.tsx";
import { clearsWords, draftHasOwnWords } from "../src/lib/draftPreview.ts";
import { flagsOfNetwork, flagCounts, quotedWords, markWords } from "../src/lib/handoffBatches.ts";
import { contentPlanLinks, planMonthOf } from "../src/lib/contentPlanLinks.ts";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
const read = (...p) => fs.readFileSync(path.join(SRC, ...p), "utf8");

test("1. a modal sits above the docked Ask IDA panel (z 9000) and is portalled out of the draft drawer", () => {
  assert.ok(MODAL_OVER_ASK_IDA_Z > 9000);
  const s = read("components", "IadmModal.tsx");
  assert.match(s, /createPortal\(node, document\.body\)/);
  assert.match(s, /return Math\.max\(z \?\? 0, MODAL_OVER_ASK_IDA_Z\);/);
});

test("2/9. the brand check is read per network, beside the words it flags", () => {
  const flags = [{ words: "Uses 'unbeatable'", network: "facebook" }, { words: "Too long", network: "any" }, { words: "Hashtags", network: "instagram" }];
  assert.equal(flagsOfNetwork(flags, "facebook").length, 2);
  assert.deepEqual(flagCounts(flags, ["instagram", "facebook"]), { instagram: 2, facebook: 2 });
  assert.deepEqual(quotedWords(flags), ["unbeatable"]);
  const parts = markWords("The unbeatable lawn. Unbeatable!", ["unbeatable"]);
  assert.deepEqual(parts.filter((p) => p.mark).map((p) => p.text), ["unbeatable", "Unbeatable"]);
  assert.equal(draftHasOwnWords(["facebook", "instagram"], { facebook: "a", instagram: "b" }), true);
  assert.equal(draftHasOwnWords(["facebook", "instagram"], { facebook: "a" }), false);
  const panel = read("components", "myBrand", "HandoffDraftPanel.tsx");
  assert.match(panel, /data-panel-flagged/);
  assert.match(panel, /data-panel-net-check/);
});

test("4. an email preview fills the sender's tags with the business, never Acme Supply or Your Business", () => {
  assert.deepEqual(senderSample("Summit Lawn & Landscape").values, { "my business name": "Summit Lawn & Landscape", "your business name": "Summit Lawn & Landscape" });
  assert.equal(senderSample(""), undefined);
  assert.match(read("components", "argus", "team", "DraftPreview.tsx"), /sample: senderSample\(brand\.name\)/);
});

test("6. a hold says what clears each place; every place is listed with a count", () => {
  assert.match(clearsWords("In the post, \"x\": it cites a source it cannot back."), /To clear each one/);
  assert.match(clearsWords("no source given for this claim"), /Proof you allow/);
  assert.equal(clearsWords("The words are too long."), null);
  const ed = read("components", "argus", "team", "DraftEditor.tsx");
  assert.match(ed, /data-held-count/);
  assert.match(ed, /data-held-clears/);
});

test("7. Needs you is compact rows plus filters; Workflows has an Agents chip", () => {
  assert.equal(PANEL_ROWS, 8);
  assert.equal(oneLineOf("First sentence here. Second sentence follows."), "First sentence here.");
  assert.ok(oneLineOf("word ".repeat(80)).length <= 140);
  const panel = read("components", "ida", "IdaNeedsYou.tsx");
  assert.match(panel, /data-ida-needs-panel-filter/);
  assert.match(panel, /data-ida-needs-panel-more/);
  assert.match(read("components", "argus", "team", "NeedsYouList.tsx"), /data-needs-row-line/);
  const wf = read("pages", "argus", "ArgusWorkflowsPage.tsx");
  assert.match(wf, /data-workflows-show-chip/);
  assert.match(wf, /v === "agents" \|\| v === "workflows" \? v : "all"/);
});

test("8. SPARK Overview opens this month's content plans in two clicks", () => {
  assert.equal(planMonthOf(new Date(2026, 11, 9)), "2026-12");
  const links = contentPlanLinks(new Date(2026, 11, 9));
  assert.deepEqual(links.map((l) => l.role), ["arion.social", "arion.blog"]);
  for (const l of links) assert.match(l.to, /^\/app\/services\/argus_agent_arion\?role=arion\.(social|blog)&tab=plan&month=2026-12$/);
  const page = read("pages", "spark", "SparkOverviewPage.tsx");
  assert.match(page, /data-spark-content-plan/);
  assert.match(page, /contentPlanLinks\(\)/);
});
