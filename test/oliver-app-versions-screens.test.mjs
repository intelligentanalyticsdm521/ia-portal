// test/oliver-app-versions-screens.test.mjs - Settings > OLIVER > Your apps and OLIVER > Jobs > Coverage
// (OLIVER app versions phase 1, approved by Brandon 19 Nov 2026; MOCKUP_OLIVER_APP_VERSIONS_2026-11-19
// screens 1 and 2b; scope SCOPE_OLIVER_EDITIONS_AND_APPS_2026-11-19 section 6).
//
// What is pinned: the template pills (Coming next / Coming Q1 2027) and that only a ready template can be
// picked; the words a pick changes in the mockup's order; the extra-version price is a RECOMMENDATION
// marked pending; the coverage board's lines (post line, call-off line, the fill title and needs line);
// "Offer to the top N now" offers only people who can be offered; the swap sentence; the menu rows, the
// router cases and the catalog keys; and no false claims (texts for offers are coming, nothing bills a
// client request) and no "tenant" or em dash on either screen.
//
// MUTATION-TESTED 19 Nov 2026 (each break made on purpose, the case named went red, restored):
//   canPick lets a "coming_next" template through          "only a ready template can be picked"
//   priceWords hides a pending price                        "a price still pending IA's decision is never shown; a decided one is"
//   topOfferable keeps blocked people                      "offer to the top N offers only people who can be offered"
//   postLine shows filled above the headcount              "the coverage board's lines"
//   the Coverage menu row removed from SubNav              "the menu rows, router cases and catalog"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { statusPill, canPick, wordBoxes, priceWords, modulesOnLine, APP_WORDS } from "../src/lib/appVersions.ts";
import {
  postLine, callOffLine, fillTitle, needsLine, topOfferable, tagTone, headingLine, swapLine, shortTime, STAFFING_WORDS,
} from "../src/lib/staffing.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const TZ = "America/Chicago";

test("only a ready template can be picked; the pills say when the others come", () => {
  assert.equal(canPick({ status: "ready" }), true);
  assert.equal(canPick({ status: "coming_next" }), false);
  assert.equal(canPick({ status: "coming" }), false);
  assert.equal(statusPill({ status: "ready", wave: 1 }), null);
  assert.equal(statusPill({ status: "coming_next", wave: 1 }), "Coming next");
  assert.equal(statusPill({ status: "coming", wave: 2 }), "Coming Q1 2027");
});

test("the words a pick changes, in the mockup's order", () => {
  const w = { work: "Shift", work_plural: "Shifts", served: "Client", served_plural: "Clients", team: "Team", where: "Site" };
  assert.deepEqual(wordBoxes(w).map((b) => [b.label, b.value]), [
    ["A piece of work", "Shift"], ["The people you serve", "Client"], ["Your team", "Team"], ["Where", "Site"],
  ]);
  assert.deepEqual(wordBoxes(null), []);
  assert.match(modulesOnLine({ modules: [{ key: "pay", label: "Pay invoices and quotes", on: true }, { key: "buy", label: "Buy", on: false }] }), /pay invoices and quotes\.$/);
});

test("a price still pending IA's decision is never shown; a decided one is", () => {
  assert.equal(priceWords({ amount: 29.99, per: "month", pending: true, note: "OLIVER Business includes one." }), null);
  const p = priceWords({ amount: 29.99, per: "month", pending: false, note: "OLIVER Business includes one." });
  assert.equal(p.amount, "$29.99 /mo");
  assert.equal(p.note, "OLIVER Business includes one.");
  assert.ok(!/Brandon|pending/i.test(JSON.stringify(APP_WORDS)), "no internal note in the words");
  assert.equal(APP_WORDS.changeIn, "Change it in IDA Apps (coming)");
});

test("the coverage board's lines", () => {
  const s = { post_name: "Lobby post", start: "2026-11-21T20:00:00Z", end: "2026-11-22T04:00:00Z", filled: 3, headcount: 2 };
  assert.equal(postLine(s, TZ), "Lobby post 2p-10p: 2 of 2");
  assert.equal(shortTime("2026-11-21T20:30:00Z", TZ), "2:30p");
  assert.equal(callOffLine({ name: "Jordan Lee", reason: "Sick", at: "2026-11-21T12:12:00Z" }, TZ), "Jordan Lee called off (sick) at 6:12 AM");
  assert.equal(fillTitle({ site_name: "Harbor Point", post_name: "Lobby post", start: s.start, end: s.end, hours: 8, time_zone: TZ }),
    "Fill: Harbor Point, Lobby post, Sat 2p-10p (8 h)");
  assert.equal(needsLine(["Unarmed license", "CPR"]), "Needs: unarmed license, CPR. Ranked by overtime risk first, then distance.");
  assert.equal(needsLine([]), "Ranked by overtime risk first, then distance.");
});

test("offer to the top N offers only people who can be offered", () => {
  const list = [
    { worker_id: "a", blocked: null, overtime_hours: 0 }, { worker_id: "b", blocked: "busy", overtime_hours: 0 },
    { worker_id: "c", blocked: null, overtime_hours: 6 }, { worker_id: "d", blocked: null, overtime_hours: 0 },
  ];
  assert.deepEqual(topOfferable(list, 2).map((c) => c.worker_id), ["a", "c"]);
  assert.equal(tagTone(list[0]), "good");
  assert.equal(tagTone(list[1]), "muted");
  assert.equal(tagTone(list[2]), "warn");
  assert.equal(STAFFING_WORDS.offerTop(2), "Offer to the top 2 now");
});

test("live hours: the heading line and the swap sentence", () => {
  assert.equal(headingLine({ worked: 38, forecast: 46 }), "38 h now, 46 h scheduled");
  assert.equal(swapLine({ from_name: "Sam Patel", start: "2026-11-22T12:00:00Z", title: "Westgate, Patrol", to_name: "Luis Ortega", to_hours_now: 28, saves_hours: 6, saves_amount: 54 }, TZ),
    "Swap Sam's Sun Westgate, Patrol to Luis Ortega (28 h) and save about $54 in overtime.");
});

test("the menu rows, router cases and catalog keys", () => {
  const nav = read("src/components/SubNav.tsx");
  assert.match(nav, /\{ key: "oliver_coverage", label: "Coverage", route: "\/app\/services\/oliver_coverage" \}/);
  assert.match(nav, /\{ key: "oliver_app_versions", label: "Your apps", route: "\/app\/services\/oliver_app_versions" \}/);
  const router = read("src/pages/ServiceRouter.tsx");
  assert.match(router, /case 'oliver_coverage': oliverPage = <OliverCoveragePage \/>/);
  assert.match(router, /case 'oliver_app_versions': oliverPage = <OliverAppVersionsPage \/>/);
  const keys = JSON.parse(read("test/fixtures/feature-keys.json")).keys;
  assert.ok(keys.includes("oliver_coverage") && keys.includes("oliver_app_versions"));
});

test("no false claims, no 'tenant', no em dash on either screen", () => {
  for (const f of ["src/pages/oliver/OliverAppVersionsPage.tsx", "src/pages/oliver/OliverCoveragePage.tsx", "src/lib/appVersions.ts", "src/lib/staffing.ts"]) {
    const src = read(f);
    const ui = src.split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
    assert.doesNotMatch(ui, /—/, `${f} has an em dash`);
    assert.doesNotMatch(ui, /["'`][^"'`]*\btenant\b[^"'`]*["'`]/i, `${f} says tenant`);
  }
  assert.match(STAFFING_WORDS.firstWins, /texts and phone alerts for offers are coming/);
  assert.doesNotMatch(read("src/lib/staffing.ts"), /Texts and app alerts go out together/);
});
