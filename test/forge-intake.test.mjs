// HESTIA intake (Phase 3, D6): what the Intake screen says and offers
// (src/pages/forge/forgeIntakeCore.ts), its History lines (forgeHistory.ts),
// and how the screens use them.
//
//   node --import ./scripts/test-ts-loader.mjs --test test/forge-intake.test.mjs
//
// THE API ENFORCES; THE SCREEN MIRRORS. forge-api allows a request exactly
// new -> reviewing -> accepted | declined | withdrawn (lib/intakeRules.js
// there, tested there). Here: the screen never offers a step the API would
// refuse, says what Accept will do before it does it, says what happened
// after, and keeps intake out of sight until the organization turns it on.
//
// MUTATION-TESTED (each broken on purpose, this file run, red, restored —
// 2026-10-10, stream I):
//   · stepsFor offers Accept on a new request              -> "a request is offered only the steps the API allows"
//   · acceptedNotice drops the person sentence             -> "after Accept, the new client says what was made …"
//   · intakeShown answers yes while the setting is unknown -> "intake stays out of sight until it is known to be on"
//   · the SubNav opt-in filter removed                     -> "the menu leaves Intake out until the organization turns it on"
//   · 'declined' falls through to the default History line -> "every intake History line is a sentence"
//   · noticeFromState ignores what Intake handed over      -> "the Clients screen shows what Intake handed over"
//   · localToday made toISOString (the UTC date)           -> "a request typed in now is dated today …" (bites on a
//                                                             machine west of UTC, as this one is: UTC-5)
//   · the screen reports an unreadable setting as "off"     -> "intake stays out of sight until it is known to be on"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { stripComments, screenWords } from "./helpers/screenWords.mjs";
import {
  INTAKE_STATUSES, INTAKE_SOURCE_OPTIONS, INTAKE_TONE, STATUS_LABEL, WITHDRAW_CONFIRM, KEY_PURPOSE, KEY_SHOWN_ONCE,
  acceptConfirmText, acceptedNotice, chipFromUrl, chipLabel, decidedLine, declineReasonProblem, editableRequest,
  intakeOffNotice, intakeShown, intakeSwitchLine, keyStatusLine, noticeFromState, stepsFor, localToday, INTAKE_UNREADABLE,
  newRequestsHint,
} from "../src/pages/forge/forgeIntakeCore.ts";
import { describeActivity } from "../src/pages/forge/forgeHistory.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const day = (v) => String(v).slice(0, 10);

/* --------------------------------------------------------------- chips */

test("the chips are the five steps, New by default, each with its count", () => {
  assert.deepEqual(INTAKE_STATUSES, ["new", "reviewing", "accepted", "declined", "withdrawn"]);
  assert.equal(chipFromUrl("reviewing"), "reviewing", "the Overview tile's link (?status=new) and any chip link land where they point");
  for (const odd of [null, undefined, "", "archived", "NEW", "accepted;drop"]) assert.equal(chipFromUrl(odd), "new");
  const counts = { new: 3, reviewing: 0, accepted: 1204, declined: 1, withdrawn: 0 };
  assert.equal(chipLabel("new", counts), "New (3)");
  assert.equal(chipLabel("accepted", counts), "Accepted (1,204)");
  assert.equal(chipLabel("reviewing", counts), "Reviewing (0)");
  assert.equal(chipLabel("declined", null), "Declined", "no count yet is no count, not a zero");
});

/* --------------------------------------------------------------- steps */

test("a request is offered only the steps the API allows, and nothing to someone who cannot change it", () => {
  const legal = { new: ["reviewing"], reviewing: ["accepted", "declined", "withdrawn"], accepted: [], declined: [], withdrawn: [] };
  for (const s of INTAKE_STATUSES) {
    assert.deepEqual(stepsFor(s, true).map((x) => x.step), legal[s], s);
    assert.deepEqual(stepsFor(s, false), [], `${s}: board and read-only are offered nothing`);
  }
  assert.deepEqual(stepsFor("new", true).map((x) => x.label), ["Start reviewing"]);
  assert.deepEqual(stepsFor("reviewing", true).map((x) => x.label), ["Accept", "Decline", "Withdraw"]);
  assert.deepEqual(stepsFor(undefined, true), []);
  assert.equal(editableRequest("new"), true);
  assert.equal(editableRequest("reviewing"), true);
  for (const s of ["accepted", "declined", "withdrawn", undefined]) assert.equal(editableRequest(s), false, `${s} keeps its details`);
});

test("Accept says what it will do before it does it, in the organization's own word", () => {
  assert.match(acceptConfirmText("Jordan Lee"), /^This creates a client named Jordan Lee\./);
  assert.match(acceptConfirmText("Jordan Lee", "participant"), /^This creates a participant named Jordan Lee\./);
  assert.match(acceptConfirmText("  "), /named this person/);
  assert.match(WITHDRAW_CONFIRM, /can't be changed/);
  assert.equal(declineReasonProblem(" "), "Say why this request is being declined.");
  assert.equal(declineReasonProblem("x".repeat(1001)), "Keep the reason to 1000 characters or fewer.");
  assert.equal(declineReasonProblem("Outside our area"), null);
});

test("after Accept, the new client says what was made, whose it is and what happened to its person", () => {
  const made = (person, extra = {}) => ({
    data: { intake_request_id: 9, full_name: "Jordan Lee", status: "accepted", client_id: 41, decline_reason: null,
      decided_by: "tara@x", decided_at: "2026-10-10T12:00:00Z",
      client: { client_id: 41, full_name: "Jordan Lee", assigned_user_id: null, missing_fields: [], ...extra } },
    person,
  });
  assert.equal(acceptedNotice(made({ person_id: 7, action: "created", needs_review: false })),
    "Accepted. Jordan Lee is now a client. A new person was added to People for them.");
  assert.equal(acceptedNotice(made({ person_id: 7, action: "created", needs_review: false }, { assigned_user_id: "AB" }), "participant"),
    "Accepted. Jordan Lee is now a participant, assigned to you. A new person was added to People for them.");
  // Joined to someone already on file: the same sentence a client saved on the Clients screen gets.
  const merged = acceptedNotice(made({ person_id: 7, action: "merged", needs_review: false,
    candidates: [{ person_id: 7, full_name: "Jordan Lee", matched_on: "email" }] }));
  assert.match(merged, /^Accepted\. Jordan Lee is now a client\. This client was linked to the existing person Jordan Lee \(#7\) in People - the email address matched/);
  // A look-alike: flagged, and the sentence says what to do.
  const flagged = acceptedNotice(made({ person_id: 8, action: "created", needs_review: true,
    review_reason: "Same name as Jordan Lee — may be the same person" }));
  assert.match(flagged, /Same name as Jordan Lee — may be the same person\. A separate person was added for this client; if it is the same person, open People and merge the two\./);
  // A field the organization requires on every client.
  assert.match(acceptedNotice(made(null, { missing_fields: ["Preferred language", "Household size"] })),
    /Fill in Preferred language and Household size on this client\.$/);
});

test("a decided request says how, when and by whom", () => {
  const base = { decided_by: "tara@harbor.example", decided_at: "2026-10-10T15:00:00Z" };
  assert.equal(decidedLine({ ...base, status: "accepted" }, day), "Accepted on 2026-10-10 by tara@harbor.example.");
  assert.equal(decidedLine({ ...base, status: "declined", decline_reason: "Outside our area" }, day),
    "Declined on 2026-10-10 by tara@harbor.example. Reason: Outside our area");
  assert.equal(decidedLine({ ...base, status: "withdrawn" }, day), "Withdrawn on 2026-10-10 by tara@harbor.example.");
  assert.equal(decidedLine({ status: "new" }, day), null);
  assert.equal(decidedLine({ status: "reviewing" }, day), null);
});

test("how a request came in reads in words, and the website form's value is shown, never offered", () => {
  assert.deepEqual(INTAKE_SOURCE_OPTIONS.filter((o) => !o.formHidden).map((o) => [o.value, o.label]),
    [["staff", "Entered by staff"], ["phone", "By phone"], ["referral", "Referral"]]);
  assert.deepEqual(INTAKE_SOURCE_OPTIONS.find((o) => o.value === "website"), { value: "website", label: "Website form", formHidden: true });
  assert.deepEqual(Object.keys(INTAKE_TONE), INTAKE_STATUSES);
  assert.equal(STATUS_LABEL.reviewing, "Reviewing");
});

/* ------------------------------------------------------- the switch */

test("intake stays out of sight until it is known to be on", () => {
  assert.equal(intakeShown(null), false, "not known yet");
  assert.equal(intakeShown(undefined), false);
  assert.equal(intakeShown({ enabled: false }), false);
  assert.equal(intakeShown({ enabled: true }), true);
  assert.match(intakeOffNotice(true), /Turn it on in Organization Setup\.$/);
  assert.match(intakeOffNotice(false), /An administrator can turn it on in Organization Setup\.$/);
  assert.match(intakeSwitchLine(false), /^Intake is off\./);
  assert.match(intakeSwitchLine(true), /^Intake is on\./);
  assert.match(INTAKE_UNREADABLE, /couldn't be opened just now/, "an unreadable setting is not reported as 'off'");
  const page = stripComments(read("src/pages/forge/ForgeIntakePage.tsx"));
  assert.match(page, /\{failed \? INTAKE_UNREADABLE : intakeOffNotice\(canSetUp\)\}/);
});

test("a request typed in now is dated today where the person is, not in UTC", () => {
  // 20:30 on 10 October in Des Moines is already 11 October in UTC.
  const evening = new Date(2026, 9, 10, 20, 30);
  assert.equal(localToday(evening), "2026-10-10");
  assert.equal(localToday(new Date(2026, 0, 5, 0, 1)), "2026-01-05");
  assert.match(stripComments(read("src/pages/forge/ForgeIntakePage.tsx")), /received_on: localToday\(\)/);
});

test("the key section says what the key is for, and that it is shown once", () => {
  assert.equal(KEY_PURPOSE, "For a website form, later. Keep it secret.");
  assert.match(KEY_SHOWN_ONCE, /won't be shown again/);
  assert.equal(keyStatusLine(null, day), "No key has been made yet.");
  assert.equal(keyStatusLine({ set: false, hint: null, set_at: null, set_by: null }, day), "No key has been made yet.");
  assert.equal(keyStatusLine({ set: true, hint: "YaUE", set_at: "2026-10-10T16:47:47Z", set_by: "avery@x" }, day),
    "A key ending YaUE was made on 2026-10-10 by avery@x.");
});

test("the menu leaves Intake out until the organization turns it on", () => {
  const sw = stripComments(read("src/pages/forge/forgeSoftware.ts"));
  assert.match(sw, /\{ path: 'intake', label: 'Intake', kind: 'intake', entity: 'intake', unreleased: true, optIn: 'intake', section: 'Programs' \}/,
    "after Overview, behind the release switch, and opt-in");
  assert.ok(sw.indexOf("path: 'intake'") < sw.indexOf("path: 'clients'"), "right after Overview");
  const nav = stripComments(read("src/components/SubNav.tsx"));
  assert.match(nav, /const intakeOn = intakeShown\(forgeIntake\.settings\);/);
  assert.match(nav, /const optInOn = \{ intake: intakeOn, board_review: featureOn\(forgeFeatures\.features, "board_review"\) \};/);
  /* 17 Nov 2026 (the plan ladder): still left out until its switch is on (optInShown), unless the plan does
     not have it, when it is shown locked (forgePlan.optInRowShown; test/forge-plan-ladder.test.mjs). */
  assert.match(nav, /\.filter\(\(it\) => productKey !== "forge" \|\| optInRowShown\(it\.key, forgePlan, optInShown\(it\.key, optInOn\)\)\)/);
  /* Each opt-in screen answers to its OWN switch, and unknown is off. */
  assert.match(sw, /return !k \|\| on\[k\] === true;/);
  assert.match(sw, /\{ path: 'board-review', label: 'Board review', kind: 'board_review', unreleased: true, optIn: 'board_review', section: 'Programs' \}/,
    "Board review is in the menu only once an administrator turns it on (Wave 2 verifier, 10 Oct)");
  const overview = stripComments(read("src/pages/forge/ForgeOverviewPage.tsx"));
  assert.match(overview, /\{intakeReleased && data\?\.intake && \(/, "the tile only when the API sends a count (intake on)");
  assert.match(overview, /label="New intake requests"/);
  assert.match(overview, /to=\{`\$\{R\('intake'\)\}\?status=new`\}/, "and it opens the New chip");
});

/* ------------------------------------------------- the hand-over to Clients */

test("the Clients screen shows what Intake handed over with the record it opens", () => {
  assert.deepEqual(noticeFromState({ forgeNotice: { id: "41", text: "Accepted. Jordan Lee is now a client." } }),
    { id: "41", text: "Accepted. Jordan Lee is now a client." });
  assert.deepEqual(noticeFromState({ forgeNotice: { id: 41, text: "x" } }), { id: "41", text: "x" });
  for (const odd of [null, undefined, {}, { forgeNotice: null }, { forgeNotice: { id: "1" } }, { forgeNotice: { id: "1", text: " " } }, "x"]) {
    assert.equal(noticeFromState(odd), null);
  }
  const page = stripComments(read("src/pages/forge/ForgeEntityPage.tsx"));
  assert.match(page, /useState<\{ id: string; text: string \} \| null>\(\(\) => noticeFromState\(location\.state\)\)/);
  const intake = stripComments(read("src/pages/forge/ForgeIntakePage.tsx"));
  assert.match(intake, /navigate\(`\$\{screenRoute\('hestia', 'clients'\)\}\?record=\$\{clientId\}`, \{\s*state: \{ forgeNotice: \{ id: String\(clientId\), text: acceptedNotice\(res, clientWord\) \} \},/);
});

/* ------------------------------------------------------------- History */

test("every intake History line is a sentence", () => {
  const row = (action, field_name = null, old_value = null, new_value = null) => ({ action, field_name, old_value, new_value });
  const cases = [
    [row("received", "source", null, "website"), "sent in this request"],
    [row("review_started", "status", "new", "reviewing"), "started reviewing this request"],
    [row("accepted", "status", "reviewing", "Jordan Lee (#41)"), "accepted this request and created Jordan Lee (#41)"],
    [row("declined", "status", "reviewing", "Outside our area"), "declined this request: Outside our area"],
    [row("withdrawn", "status", "reviewing", "withdrawn"), "marked this request withdrawn"],
    [row("created_from_intake", null, null, "intake request #9"), "created this record from intake request #9"],
    [row("intake_key_created", "intake_key", null, "ending YaUE"), "made the website form's key (ending YaUE)"],
    [row("intake_key_replaced", "intake_key", "ending YaUE", "ending Q2xP"), "replaced the website form's key (now ending Q2xP)"],
  ];
  for (const [r, said] of cases) {
    assert.equal(describeActivity(r), said, r.action);
    assert.doesNotMatch(describeActivity(r), /_|\bstatus\b/, "no codes");
  }
});

/* ----------------------------------------------------------- the screens */

test("the Intake screens use plain words — no codes, columns or 'tenant'", () => {
  const banned = /\btenant\b|custom_json|intake_request|_id\b|undefined|not_permitted|manage_organisation|read_only|\(4\d\d\)/i;
  for (const rel of ["src/pages/forge/ForgeIntakePage.tsx", "src/pages/forge/ForgeIntakeSetup.tsx", "src/pages/forge/forgeIntakeCore.ts"]) {
    const src = stripComments(read(rel));
    const beside = [
      ...[...src.matchAll(/>([^<>{}]*[A-Za-z][^<>{}]*)\{/g)].map((m) => m[1].trim()),
      ...[...src.matchAll(/\}([^<>{}]*[A-Za-z][^<>{}]*)</g)].map((m) => m[1].trim()),
    ];
    const bad = [...screenWords(read(rel)), ...beside]
      .filter((w) => !/[;=]|\?\?/.test(w))
      .filter((w) => banned.test(w));
    assert.deepEqual(bad, [], `${rel} shows: ${bad.join(" | ")}`);
  }
});

test("every refusal is said beside the buttons that were pressed", () => {
  const page = read("src/pages/forge/ForgeIntakePage.tsx");
  // The steps' error sits right under the step buttons and confirm boxes, inside the steps panel.
  assert.match(page, /\{err && <p className="mt-2 text-sm text-red-700" role="alert">\{err\}<\/p>\}/);
  assert.match(page, /setErr\(describeError\(e, 'this request'\)\)/, "in the API's own words");
  const setup = read("src/pages/forge/ForgeIntakeSetup.tsx");
  assert.match(setup, /\{switchErr && <span className="text-sm text-red-700" role="alert">\{switchErr\}<\/span>\}/, "beside the switch");
  assert.equal((setup.match(/\{keyErr && <span className="text-sm text-red-700" role="alert">\{keyErr\}<\/span>\}/g) || []).length, 2,
    "beside Make a key and beside Replace the key");
  // A decided request offers no Edit, and the steps are drawn on the record's own Overview.
  assert.match(page, /canEditRow=\{\(row\) => editableRequest\(row\.status\)\}/);
  assert.match(page, /overviewTop=\{\(row, reload\) => \(/);
  const modal = stripComments(read("src/pages/forge/ForgeRecordModal.tsx"));
  assert.match(modal, /\{\(!canEditRow \|\| canEditRow\(row\)\) && \(/);
  assert.match(modal, /\{overviewTop\?\.\(row, \(\) => \{ setSaved\(null\); setEditNote\(null\); setRefreshKey\(\(k\) => k \+ 1\); onChanged\?\.\(\); \}\)\}/);
});

test("the record form never offers status or the client, and keeps a website request's source", () => {
  const cfg = stripComments(read("src/pages/forge/forgeConfig.ts"));
  assert.match(cfg, /f\('status', 'Status', 'choice', \{ options: INTAKE_STATUS_OPTIONS, inForm: false, inList: false \}\)/);
  assert.match(cfg, /f\('client_id', 'Client', 'entity', \{ entity: 'clients', displayKey: 'client_name', inForm: false, inList: false \}\)/);
  assert.match(cfg, /f\('description', 'What they need', 'longtext', \{ required: true/);
  const page = stripComments(read("src/pages/forge/ForgeEntityPage.tsx"));
  assert.match(page, /const offered = \(field\.options \?\? \[\]\)\.filter\(\(o\) => !o\.formHidden\);/);
  assert.match(page, /\{keep && <option value=\{current\}>\{keep\}<\/option>\}/, "a value the form does not offer is kept, not blanked");
});

test("the Overview tile says None waiting at 0, and it or them after", () => {
  assert.equal(newRequestsHint(0), "None waiting");
  assert.equal(newRequestsHint(1), "Waiting for someone to review it");
  assert.equal(newRequestsHint(3), "Waiting for someone to review them");
  assert.match(read("src/pages/forge/ForgeOverviewPage.tsx"), /hint=\{newRequestsHint\(data\.intake\.new_requests\)\}/);
});
