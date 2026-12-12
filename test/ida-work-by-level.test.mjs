// test/ida-work-by-level.test.mjs - IDA does work by the business's IDA level (Brandon, 19 Nov 2026: "yes, queue
// removing the list" and "Then IDA only does the work when the business asks it to"). LUMEN's GET /argus/do/enabled
// now says the level and, for IDA Basic, the upgrade sentence (LUMEN services/argus/doer/gate.js). The Portal:
//   1. reads it (lib/argusDo.ts readDoLevel; the api's session() carries it; hooks/useArgusDo.ts useIdaBasicOnly);
//   2. answers a request for work from an IDA Basic business with IDA Basic's answer + the upgrade sentence and
//      Plan & Pricing, in the bubble/panel (lib/askArgusBubble.ts routeBubble) and on the full page (never Research);
//   3. Settings > IDA says the upgrade sentence instead of "can't do work yet", and lists the new row
//      "Write a morning summary of yesterday with AI" (Never by default; LUMEN's registry has the same line).
// Tests named GUARD go red when the guard they name is removed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { readDoLevel, createArgusDoApi } from "../src/lib/argusDo.ts";
import { routeBubble, turnsOf, pickedOffered, IDA_UPGRADE_ROUTE, IDA_UPGRADE_LABEL } from "../src/lib/askArgusBubble.ts";
import { ARGUS_AI_ROUTE } from "../src/lib/askArgus.ts";
import { IDA_REGISTRY } from "../src/lib/idaSettings.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const INDEX = JSON.parse(read("src/help/helpIndex.json"));
const deps = (over = {}) => ({
  matchIntent: () => ({ intent: null, score: 0 }),
  searchSteps: () => [],
  help: { index: INDEX, features: null, flowNames: [] },
  ...over,
});

/** LUMEN's sentence (services/argus/doer/gate.js IDA_ADVANCED_UPGRADE). */
const UPGRADE = "IDA Basic answers questions from your business's data. Writing and doing the work is IDA Advanced: add it for $29 a month, or move to a Pro plan, under Settings -> Plan & Pricing.";

test("readDoLevel: IDA Basic carries the upgrade sentence; Advanced, a level not read and an older server carry none", () => {
  assert.deepEqual(readDoLevel({ data: { enabled: false, level: "basic", why: "basic", words: UPGRADE } }), { level: "basic", basicOnly: UPGRADE });
  assert.deepEqual(readDoLevel({ data: { enabled: true, level: "advanced", why: "level", words: null } }), { level: "advanced", basicOnly: null });
  assert.deepEqual(readDoLevel({ data: { enabled: false, level: null, why: "undecided", words: "We couldn't check your IDA level just now." } }), { level: null, basicOnly: null });
  assert.deepEqual(readDoLevel({ data: { enabled: false } }), { level: null, basicOnly: null }, "an older server");
  // A listed Basic business (the override) is on: no upgrade line.
  assert.deepEqual(readDoLevel({ data: { enabled: true, level: "basic", why: "listed", words: null } }), { level: "basic", basicOnly: null });
});

test("the api's session() is one read that also carries the level", async () => {
  const api = createArgusDoApi({ get: async () => ({ data: { enabled: false, workingIn: null, consultant: false, level: "basic", why: "basic", words: UPGRADE } }), post: async () => ({}), put: async () => ({}) });
  const s = await api.session();
  assert.deepEqual({ enabled: s.enabled, level: s.level, basicOnly: s.basicOnly }, { enabled: false, level: "basic", basicOnly: UPGRADE });
});

test("GUARD bubble: a Standard (IDA Basic) business asking IDA to write a social post gets IDA Basic's answer + the upgrade sentence + Plan & Pricing", () => {
  const r = routeBubble("write a social post about our fall tune-up", "/app/home", deps({ idaBasicOnly: UPGRADE }));
  assert.equal(r.kind, "answer");
  assert.ok(r.message.text.startsWith(`That's AI work. ${UPGRADE}`), r.message.text);
  assert.match(r.message.text, /Social posts are written in the post builder: /, "IDA Basic still says where it is done by hand");
  assert.deepEqual(r.message.cta, { label: IDA_UPGRADE_LABEL, to: IDA_UPGRADE_ROUTE });
  assert.equal(IDA_UPGRADE_ROUTE, "/app/settings/plan-pricing");
  assert.ok(!/where IDA Advanced does the work/.test(r.message.text), "never offers IDA Advanced as if it would do it");
});

test("bubble: with no level line (not Basic, or not read) the answer is today's: Ask IDA, where IDA Advanced does the work", () => {
  const r = routeBubble("write a social post about our fall tune-up", "/app/home", deps());
  assert.ok(r.message.text.startsWith("That's AI work. IDA Basic, the free help here, doesn't use AI, so it stays free."));
  assert.equal(r.message.cta.to, ARGUS_AI_ROUTE);
});

test("GUARD the panel passes the level line into the bubble's routing", () => {
  const panel = read("src/components/argus/AskArgusPanel.tsx");
  assert.match(panel, /const idaBasicOnly = useIdaBasicOnly\(businessId\);/);
  assert.match(panel, /routeBubble\(text, pathname, \{ \.\.\.free\.localDeps, turns, business: free\.business, idaBasicOnly, meaning: semanticMap\(near\) \}\)/);
});

test("GUARD the full page answers a request for work from an IDA Basic business itself, before Research is called", () => {
  const page = read("src/pages/argus/AskArgusPage.tsx");
  const guard = page.indexOf("if (idaBasicOnly && AI_WORK.test(text)) { say(chatId, aiWorkMessage(text, HELP_INDEX, localDeps.help?.features ?? null, idaBasicOnly)); return; }");
  const research = page.indexOf("await spark.post<unknown>(RESEARCH_PATH, researchBody(text, current, proj))");
  assert.ok(guard > 0, "the guard is there");
  assert.ok(research > guard, "and comes before the Research call");
});

test("GUARD the hook keeps the upgrade sentence per business, from the same one read, and only while IDA is off there", () => {
  const hook = read("src/hooks/useArgusDo.ts");
  assert.match(hook, /BASIC_ONLY\.set\(key, s\.basicOnly \?\? null\)/);
  assert.match(hook, /return on === false && businessId \? BASIC_ONLY\.get\(businessId\) \?\? null : null;/);
  assert.match(hook, /BASIC_ONLY\.clear\(\);/);
});

test("Settings > IDA: IDA Basic sees the upgrade sentence in place of \"can't do work yet\"", () => {
  const page = read("src/pages/ida/IdaSettingsPage.tsx");
  assert.match(page, /<IdaPermissionsView api=\{api\} enabled=\{enabled\} offWords=\{basicOnly\} \/>/);
  assert.match(page, /<IdaHistoryPage api=\{api\} enabled=\{enabled\} offWords=\{basicOnly\} \/>/);
  assert.match(read("src/pages/ida/IdaPermissionsView.tsx"), /\{offWords \|\| DO_OFF_WORDS\}/);
});

test("Settings > IDA lists \"Write a morning summary of yesterday with AI\", IDA's own row, Never by default (LUMEN's line)", () => {
  const line = IDA_REGISTRY.ida.flatMap((a) => a.lines).find((l) => l.kind === "ida.morning_summary");
  assert.ok(line);
  assert.deepEqual([line.label, line.default, line.live], ["Write a morning summary of yesterday with AI", "never", true]);
});

test("GUARD N-IDA-BASIC-HOWTO-PICK-GIVES-LEVEL-LINE: an IDA Basic business picking \"Write and schedule a social post\" from a Do you mean gets that How To's steps, never the level line", () => {
  const q = "how do I schedule a post to facebook";
  const first = routeBubble(q, "/app/home", deps({ idaBasicOnly: UPGRADE }));
  assert.equal(first.kind, "answer");
  assert.ok(first.message.suggestions.includes("Write and schedule a social post"), JSON.stringify(first.message.suggestions));
  const turns = turnsOf([{ from: "you", text: q }, { from: "ida", ...first.message }]);
  const pick = routeBubble("Write and schedule a social post", "/app/home", deps({ idaBasicOnly: UPGRADE, turns }));
  assert.equal(pick.kind, "answer");
  assert.match(pick.message.text, /^Write and schedule a social post\n1\. /, pick.message.text);
  assert.ok(!pick.message.text.startsWith("That's AI work."), "a picked How To is never the level line");
  assert.notDeepEqual(pick.message.cta, { label: IDA_UPGRADE_LABEL, to: IDA_UPGRADE_ROUTE });
  // A request for work typed in that same chat is still the level line.
  const work = routeBubble("write a social post about our fall teeth whitening special", "/app/home", deps({ idaBasicOnly: UPGRADE, turns }));
  assert.ok(work.message.text.startsWith(`That's AI work. ${UPGRADE}`), work.message.text);
  // pickedOffered reads only IDA's last Do you mean.
  assert.equal(pickedOffered("write and schedule a social post", turns), true);
  assert.equal(pickedOffered("write and schedule a social post", []), false);
});
