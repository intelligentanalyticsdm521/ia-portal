// test/plan-limit-team-contacts.test.mjs
//
// 3.9 plan limit screens that ride the Thursday release after Brandon's walk
// (walks/MOCKUP_PLAN_LIMITS_2026-11-16.html sections 1 and 5, Questions 2, 10, 12; approved 16 Nov 2026):
// OLIVER users on Team (its switch waits for his 1 Jan 2027 start), SPARK contacts on New contact and
// Import, the SPARK banner from 80% (orange, red from 90%), and the campaign send past the month's emails.
//
// MUTATIONS (each made, red here, restored):
//   T1 Add worker prints err.message on a limit again          -> "Team" red
//   T2 Import goes back to a browser pop-up                    -> "Import answers in the drawer" red
//   T3 a held row counted as a failure                         -> "Import answers in the drawer" red
//   T4 the SPARK banner's 60% yellow step comes back           -> "SPARK banner from 80%" red
//   T5 the send prints "SPARK API 402" again                   -> "campaign send" red
//   T6 oliverApi throws the raw error before the limit         -> "oliverApi" red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { importAnswer } from "../src/lib/contactImportAnswer.ts";
import { bandFor } from "../src/components/spark/SparkCapacityBanner.tsx";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("Team: Add worker and Add yourself show the users box; the note shows above the list", () => {
  const src = read("src/pages/oliver/OliverWorkersPage.tsx");
  // 8 Dec 2026: the save error goes through apiErrorMessage (D-WORKER-SAVE-RAW-400: "OLIVER API 400" was shown raw).
  assert.match(src, /const lim = planLimitFromError\(e\);\s*if \(lim\) setLimit\(lim\); else setErr\(apiErrorMessage\(e\) \|\| "That was not saved\. Please try again\."\);/);
  assert.match(src, /\{limit && <PlanLimitBox limit=\{limit\} className="mb-4" testid="add-worker-limit" \/>\}/);
  assert.match(src, /if \(lim\) setSelfLimit\(lim\);/);
  assert.match(src, /<PlanLimitNotes kinds=\{\["users"\]\} className="my-2" \/>/);
});

test("oliverApi throws the limit (its sentence) before the raw error, and passes notes on", () => {
  const src = read("src/lib/oliverApi.ts");
  const at = src.indexOf("const limit = planLimitFromText(text, res.status);");
  assert.ok(at > 0 && at < src.indexOf("API ${res.status}: ${text}`", at));
  assert.match(src, /publishLimitNoteFromBody\(json\);/);
});

test("New contact: the contacts box shows in the drawer and the list stays", () => {
  const src = read("src/pages/spark/SparkContactsPage.tsx");
  assert.match(src, /\{addLimit && <PlanLimitBox limit=\{addLimit\} className="mb-3" testid="new-contact-limit" \/>\}/);
});

test("Import answers in the drawer: kept and held, never a browser pop-up", () => {
  const src = read("src/pages/spark/SparkContactsPage.tsx");
  const imp = src.slice(src.indexOf("let held = 0;"), src.indexOf("setImportResult(importAnswer("));
  assert.match(imp, /if \(lim && lim\.code === "contact_limit_reached"\) \{ held\+\+; limit = lim; continue; \}/);
  assert.doesNotMatch(src.slice(src.indexOf("let held = 0;"), src.indexOf("let held = 0;") + 2500), /alert\(/);
  assert.match(src, /data-testid="import-result"/);
  const a = importAnswer({ count: 400, total: 500, held: 100, failures: [], limit: { code: "contact_limit_reached", sentence: "Your SPARK plan includes 500 contacts and they are all in use. Upgrade to a paid SPARK plan for more.", cap: null } });
  assert.equal(a.headline, "Imported 400 of 500. Kept 400, held 100.");
  assert.equal(a.limit.sentence, "100 contacts were not added: Your SPARK plan includes 500 contacts and they are all in use. Upgrade to a paid SPARK plan for more.");
  assert.equal(importAnswer({ count: 3, total: 3, held: 0, failures: [], limit: null }).headline, "Imported 3 contacts.");
});

test("SPARK banner from 80% (orange), red from 90%; nothing below 80% (Question 2)", () => {
  assert.equal(bandFor(79), null);
  assert.equal(bandFor(60), null);
  assert.equal(bandFor(80), "high");
  assert.equal(bandFor(90), "critical");
  assert.equal(bandFor(100), "critical");
});

test("campaign send past the month's emails: the box with the way up, never SPARK API 402", () => {
  const src = read("src/components/spark/SparkCampaignComposerModal.tsx");
  assert.match(src, /const lim = planLimitFromError\(err\);\s*if \(lim\) setSendLimit\(lim\);/);
  assert.match(src, /\{sendLimit && <PlanLimitBox limit=\{sendLimit\} className="mb-3" testid="campaign-send-limit" \/>\}/);
});

test("Gate B: the How To covers users and contacts, and the Team and Contacts stops say the messages", () => {
  const how = read("src/help/howto/plan-limits.ts");
  assert.match(how, /"oliver\.oliver_workers"/);
  assert.match(how, /"spark\.spark_contacts"/);
  assert.match(how, /heading: "Users \(OLIVER\)"/);
  assert.match(how, /heading: "Contacts and emails \(SPARK\)"/);
  assert.match(how, /Imported 400 of 500\. Kept 400, held 100\./);
  // 8 Dec 2026 (Brandon, F2): Social Hub is ARION Pro and up, so the posts-a-month section says so (no Free count).
  assert.match(how, /Social Hub comes with ARION Pro and up \(8 Dec 2026\), and Pro and Business have no monthly number of social posts/);
  assert.match(read("src/journeys/content/oliverPages.ts"), /Add worker shows a red box with Add an extra user and See OLIVER plans/);
  assert.match(read("src/journeys/content/sparkPages.ts"), /Save contact shows a red box in the New contact drawer/);
});

// 17 Nov 2026 walk step 28 (phone 375 px): the page banner's way-up button ran 13 px off the screen
// because its wrapper never shrank. Below sm it takes its own full-width line and its words wrap.
// MUTATION T7: put the wrapper back to "flex-shrink-0" alone, or drop flex-wrap/max-w-full on the
// button -> red here.
test("SPARK banner: the way-up button wraps on a phone and never runs off the screen", () => {
  const src = read("src/components/spark/SparkCapacityBanner.tsx");
  // Beside the sentence (no "N left" line): its own full-width line below sm.
  assert.match(src, /\{action && !left && <div className="w-full min-w-0 sm:w-auto sm:flex-shrink-0">\{action\}<\/div>\}/);
  assert.doesNotMatch(src, /\{action && !left && <div className="flex-shrink-0">/);
  // Under the "N left" line (17 Nov parity fix): a column on a phone, a row from sm.
  assert.match(src, /flex flex-col gap-1\.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">\s*<div className="text-xs font-semibold" data-testid="spark-capacity-left">/);
  assert.match(src, /data-testid="spark-capacity-wayup"\s*className="inline-flex max-w-full flex-wrap /);
});
