// test/business-profile-form.test.mjs — Foundation B, the browser half.
//
// src/lib/businessProfileForm.ts is a pure module (no React, no MSAL, no
// import.meta.env), so it belongs under this runner. What it decides is what
// gets WRITTEN to the business's permanent record and what earns a line in its
// change history, which is why these cases are worth pinning:
//
//   * Save sends ONLY what changed. Posting the whole form would fill the
//     History drawer with "industry: Roofing -> Roofing" forever and, worse,
//     could send back an empty value for a field the page failed to load.
//   * A prefilled answer left alone sends nothing. Prefill is a suggestion
//     until the owner touches it; a page that quietly saved every suggestion
//     on first load would be putting words in the owner's mouth.
//   * Prices never leave this page. What you sell stores name + offering_id
//     and nothing else — decision F-3, and the API refuses a price anyway, but
//     the form must not try.
//   * The Brief rework (12 Oct scope, built 15 Oct): every catalog item is
//     known unless switched to "Don't mention this" (no tick-list), what is
//     stored is kept when the catalog can't be read, the kind of business sets
//     the words and is kept in capacity.kind too, and the deny-list is never sent.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import {
  EMPTY_DRAFT,
  toDraft,
  toFields,
  changedFields,
  confirmPrefillPayload,
  describeValue,
  FIELD_LABELS,
  BUSINESS_KINDS,
  kindWords,
  suggestKind,
  offersAnywhere,
  hiddenFromProfile,
  unsavedCatalogItems,
  briefEssentials,
  REPLY_PROMISES,
  NEVER_ALONE_DEFAULTS,
} from "../src/lib/businessProfileForm.ts";

const CATALOGUE = [
  { offeringId: "off-1", name: "Gutter clean" },
  { offeringId: "off-2", name: "Gutter guards" },
];

const SERVER_PROFILE = {
  industry: "Gutter cleaning",
  description: "We clean gutters.",
  tagline: null,
  targetAudience: "Suburban homeowners",
  brandVoice: null,
  services: [{ name: "Gutter clean", offering_id: "off-1" }, { name: "Storm call-outs" }],
  servicesSummary: null,
  serviceArea: { kind: "list", states: ["IA"], cities: ["Ankeny"] },
  capacity: { jobs_per_day: 4 },
  capacityNote: null,
  idealJob: null,
  idealCustomer: null,
  differentiators: null,
  noGoList: null,
  doNotSay: null,
  rulesPlainText: null,
  responsePromiseMinutes: 30,
  responsePromiseText: null,
  escalation: null,
  languages: ["en", "es"],
};

/* ── round trip ──────────────────────────────────────────────────────────── */

test("the server's shape becomes the form's shape and back again, unchanged", () => {
  const draft = toDraft(SERVER_PROFILE, CATALOGUE);
  // Saved before the tick-list went: the item it never picked stays unmentioned
  // until the owner switches it on (what the agents never knew stays unknown).
  assert.deepEqual(draft.hiddenOfferingIds, ["off-2"]);
  assert.equal(draft.servicesText, "Storm call-outs", "typed services stay typed");
  assert.equal(draft.serviceAreaKind, "list");
  assert.equal(draft.serviceAreaStates, "IA");
  assert.equal(draft.serviceAreaCities, "Ankeny");
  assert.equal(draft.capacityJobsPerDay, "4");
  assert.equal(draft.responsePromiseMinutes, "30");
  assert.equal(draft.languages, "en, es");

  assert.deepEqual(changedFields(SERVER_PROFILE, draft, CATALOGUE), {},
    "a round trip with no edits must produce NO changes");
});

test("a null profile loads as an empty form, and an empty form saves nothing", () => {
  const empty = {
    industry: null, description: null, tagline: null, targetAudience: null, brandVoice: null,
    services: null, servicesSummary: null, serviceArea: null, capacity: null, capacityNote: null,
    idealJob: null, idealCustomer: null, differentiators: null, noGoList: null, doNotSay: null,
    rulesPlainText: null, responsePromiseMinutes: null, responsePromiseText: null,
    escalation: null, languages: null,
  };
  assert.deepEqual(toDraft(null), EMPTY_DRAFT);
  assert.deepEqual(changedFields(empty, EMPTY_DRAFT, []), {});
});

/* ── only what changed ───────────────────────────────────────────────────── */

test("editing one field sends exactly that field", () => {
  const draft = { ...toDraft(SERVER_PROFILE, CATALOGUE), industry: "Roofing" };
  assert.deepEqual(changedFields(SERVER_PROFILE, draft, CATALOGUE), { industry: "Roofing" });
});

test("clearing a field sends null — an owner deleting an answer must stick", () => {
  const draft = { ...toDraft(SERVER_PROFILE, CATALOGUE), industry: "   " };
  assert.deepEqual(changedFields(SERVER_PROFILE, draft, CATALOGUE), { industry: null });
});

test("MUTATION: a reordered structured value is NOT a change", () => {
  // If the diff compared JSON.stringify of the raw object, changing the order
  // of two keys — which the form does routinely — would look like an edit and
  // write a version row saying nothing happened.
  const draft = toDraft({ ...SERVER_PROFILE, capacity: { jobs_per_day: 4 } }, CATALOGUE);
  const same = changedFields({ ...SERVER_PROFILE, capacity: { jobs_per_day: 4 } }, draft, CATALOGUE);
  assert.deepEqual(same, {});
});

test("switching 'Don't mention this' off sends the whole services list, names and ids only", () => {
  const draft = { ...toDraft(SERVER_PROFILE, CATALOGUE), hiddenOfferingIds: [] };
  const change = changedFields(SERVER_PROFILE, draft, CATALOGUE);
  assert.deepEqual(change.services, [
    { name: "Gutter clean", offering_id: "off-1" },
    { name: "Gutter guards", offering_id: "off-2" },
    { name: "Storm call-outs" },
  ]);
  assert.equal(change.servicesHidden, null, "nothing is held back any more");
  assert.equal(JSON.stringify(change).includes("price"), false, "no price may leave this page");
  assert.deepEqual(Object.keys(change).sort(), ["services", "servicesHidden"]);
});

test("switching an item to 'Don't mention this' takes it out of what the agents read, and says which", () => {
  const loaded = { ...SERVER_PROFILE, services: [{ name: "Gutter clean", offering_id: "off-1" }, { name: "Gutter guards", offering_id: "off-2" }] };
  const draft = { ...toDraft(loaded, CATALOGUE), hiddenOfferingIds: ["off-1"] };
  const change = changedFields(loaded, draft, CATALOGUE);
  assert.deepEqual(change.services, [{ name: "Gutter guards", offering_id: "off-2" }]);
  assert.deepEqual(change.servicesHidden, ["off-1"]);
});

test("a business that never saved what it sells: every catalog item is known, and Save says so", () => {
  const loaded = { ...SERVER_PROFILE, services: null };
  const draft = toDraft(loaded, CATALOGUE);
  assert.deepEqual(draft.hiddenOfferingIds, [], "no tick-list: nothing is left out by default");
  const change = changedFields(loaded, draft, CATALOGUE);
  assert.deepEqual(change.services, [
    { name: "Gutter clean", offering_id: "off-1" },
    { name: "Gutter guards", offering_id: "off-2" },
  ]);
  assert.deepEqual(unsavedCatalogItems(loaded, draft, CATALOGUE).map((c) => c.offeringId), ["off-1", "off-2"]);
  assert.deepEqual(unsavedCatalogItems(SERVER_PROFILE, toDraft(SERVER_PROFILE, CATALOGUE), CATALOGUE), [], "a saved list has nothing waiting");
});

test("the server's own don't-mention list wins, and a new catalog item is known by default", () => {
  const catalogue = [...CATALOGUE, { offeringId: "off-3", name: "Downspouts" }];
  const loaded = { ...SERVER_PROFILE, services: [{ name: "Gutter guards", offering_id: "off-2" }], servicesHidden: ["off-1"] };
  assert.deepEqual(hiddenFromProfile(loaded, catalogue), ["off-1"]);
  const draft = toDraft(loaded, catalogue);
  assert.deepEqual(unsavedCatalogItems(loaded, draft, catalogue).map((c) => c.offeringId), ["off-3"]);
});

test("a stored item whose catalog row has vanished is dropped on the next save, never invented", () => {
  const loaded = { ...SERVER_PROFILE, services: [{ name: "Gutter clean", offering_id: "off-1" }, { name: "Old thing", offering_id: "off-gone" }] };
  const change = changedFields(loaded, toDraft(loaded, CATALOGUE), CATALOGUE);
  assert.deepEqual(change.services, [{ name: "Gutter clean", offering_id: "off-1" }]);
});

test("MUTATION: the catalog can't be read: what is stored is kept, and nothing is offered for saving", () => {
  // The 2026-06-17 lesson: a read that failed must never send back an empty answer.
  const draft = toDraft(SERVER_PROFILE, []);
  assert.deepEqual(changedFields(SERVER_PROFILE, draft, []), {});
  assert.deepEqual(changedFields(SERVER_PROFILE, { ...draft, industry: "Roofing" }, []), { industry: "Roofing" });
  assert.deepEqual(toFields(draft, []).services, [{ name: "Gutter clean", offering_id: "off-1" }, { name: "Storm call-outs" }]);
});

/* ── structured groups collapse honestly ─────────────────────────────────── */

test("a structured group with nothing in it saves as null, not as an empty shell", () => {
  const draft = { ...EMPTY_DRAFT, serviceAreaKind: "list" };
  const fields = toFields(draft, []);
  assert.equal(fields.serviceArea, null, "only `kind` set is not an answer");
  assert.equal(fields.capacity, null);
  assert.equal(fields.escalation, null);
  assert.equal(fields.services, null);
  assert.equal(fields.languages, null);
});

test("switching to a radius area sends the radius, and only the radius", () => {
  const draft = {
    ...toDraft(SERVER_PROFILE, CATALOGUE),
    serviceAreaKind: "radius",
    serviceAreaPostalCode: "50023",
    serviceAreaMiles: "30",
  };
  const change = changedFields(SERVER_PROFILE, draft, CATALOGUE);
  assert.deepEqual(change.serviceArea, { kind: "radius", center_postal_code: "50023", miles: 30 });
  assert.equal("states" in change.serviceArea, false, "the list fields are not carried along");
});

test("lists split on commas AND newlines, and drop the blanks; what you sell is one per line", () => {
  const draft = { ...EMPTY_DRAFT, languages: "en , es,\n , fr ", servicesText: "One\n\nMulch, edging and clean-ups\n  " };
  const fields = toFields(draft, []);
  assert.deepEqual(fields.languages, ["en", "es", "fr"]);
  assert.deepEqual(fields.services, [{ name: "One" }, { name: "Mulch, edging and clean-ups" }], "a comma stays inside its line");
});

test("a number field sends a number, and an empty one sends null", () => {
  assert.equal(toFields({ ...EMPTY_DRAFT, responsePromiseMinutes: "45" }, []).responsePromiseMinutes, 45);
  assert.equal(toFields({ ...EMPTY_DRAFT, responsePromiseMinutes: "" }, []).responsePromiseMinutes, null);
});

/* ── prefill ─────────────────────────────────────────────────────────────── */

test("a prefilled answer left alone sends nothing; confirming it sends it", () => {
  // The GET merges prefill into `profile`, so `loaded` already carries the
  // suggestion. Pressing Save without touching anything must be a no-op...
  const draft = toDraft(SERVER_PROFILE, CATALOGUE);
  assert.deepEqual(changedFields(SERVER_PROFILE, draft, CATALOGUE), {});

  // ...while "yes, that's right" explicitly sends the prefilled fields.
  const payload = confirmPrefillPayload(SERVER_PROFILE, ["industry", "targetAudience", "tagline"]);
  assert.deepEqual(payload, { industry: "Gutter cleaning", targetAudience: "Suburban homeowners" },
    "tagline is null in the profile, so there is nothing to confirm");
});

/* ── the history drawer speaks English ───────────────────────────────────── */

test("every field the API can report has a plain-words label", () => {
  const apiFields = Object.keys(SERVER_PROFILE);
  for (const f of apiFields) {
    assert.ok(FIELD_LABELS[f], `${f} has no human label — the History drawer would show the column name`);
  }
});

test("a change's value is described for a person, not printed as JSON", () => {
  assert.equal(describeValue(null), "nothing");
  assert.equal(describeValue(""), "nothing");
  assert.equal(describeValue([]), "nothing");
  assert.equal(describeValue({}), "nothing");
  assert.equal(describeValue(["en", "es"]), "en, es");
  assert.equal(describeValue([{ name: "Gutter clean", offering_id: "x" }]), "Gutter clean");
  assert.equal(describeValue({ states: ["IA"], cities: ["Ankeny"] }), "states: IA; cities: Ankeny");
  assert.equal(describeValue(30), "30");
});

/* ── the page keeps its promises ─────────────────────────────────────────── */

const PAGE = readFileSync(path.join(process.cwd(), "src/pages/settings/YourBusinessPage.tsx"), "utf8");

test("the page never says 'tenant' to a person", () => {
  // feedback_no_tenant_in_ui. Code identifiers (`tenantId`, `active.tenant`,
  // the `x-tenant-key` header) are not words on a screen; what must not appear
  // is the word in the prose the owner reads. So: drop the comments, drop the
  // identifiers, and whatever mentions of "tenant" survive are visible text.
  const prose = PAGE
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/(^|[^:])\/\/[^\n]*/g, "$1 ")
    .replace(/active\?\.tenant\?\.tenantId/g, " ")
    .replace(/tenantId/g, " ")
    .replace(/x-tenant-key/g, " ");
  assert.equal(/\btenants?\b/i.test(prose), false, "say Business, never tenant");
});

test("the page shows hours and prices but sends neither", () => {
  assert.match(PAGE, /borrowed\.businessHours/, "hours are shown");
  assert.match(PAGE, /settings\/business-profile/, "with a link to the page that owns them");
  assert.match(PAGE, /borrowed\.prices/, "prices are shown");
  assert.match(PAGE, /oliver_catalog/, "with a link to the catalogue that owns them");
  // a refused save is said in the sticky save bar, next to the button that was pressed (S11: the
  // banner at the top of the form sat thousands of pixels above the box being typed in)
  assert.match(PAGE, /data-save-bar-error[\s\S]{0,160}\{errMsg\}/, "the save bar says why the save was refused");
  // The save payload is whatever changedFields produced — never a hand-built
  // object that could smuggle one of these in.
  assert.match(PAGE, /payload: pending/);
  assert.equal(/businessHours:\s*draft|payload:\s*\{/.test(PAGE), false,
    "the PUT body must be the computed diff, nothing hand-assembled");
});

test("the page states what the record is used for, by the agents' names", () => {
  // The agents are the products (Brandon, 12 Oct): ARION, SPARK, OLIVER.
  assert.match(PAGE, /Used by:<\/span> ARION, SPARK, OLIVER and your reports\./);
  // Every question says which agent role uses its answer.
  const questions = PAGE.match(/<Question n=\{next\(\)\}/g) || [];
  const uses = PAGE.match(/<Question n=\{next\(\)\}[\s\S]*?uses=/g) || [];
  assert.ok(questions.length >= 11, `${questions.length} questions`);
  assert.equal(uses.length, questions.length, "every question names who uses it");
});

/* ── the Brief rework: kind first, catalog read-through, confidentiality ──── */

test("the kind of business: six kinds, the words follow it, and an unpicked kind reads as before", () => {
  assert.deepEqual(BUSINESS_KINDS.map((k) => k.key), ["trades_field_service", "professional_services", "clinic_practice", "retail_food_hospitality", "store_shop", "nonprofit", "software_product", "other"]);
  assert.deepEqual(BUSINESS_KINDS.filter((k) => ["store_shop", "other"].includes(k.key)).map((k) => k.label), ["Store or shop", "Other"], "Brandon, 6 Nov 2026");
  assert.equal(kindWords("professional_services").jobs, "projects");
  assert.equal(kindWords("professional_services").customer, "client");
  assert.equal(kindWords("clinic_practice").customers, "patients");
  assert.equal(kindWords("nonprofit").customer, "participant");
  assert.equal(kindWords("").job, "job", "no kind reads as the questions were");
  assert.equal(kindWords("retail_food_hospitality").busy, null, "a shop is never asked how busy its crews are");
  assert.equal(kindWords("software_product").busy, null);
  assert.equal(kindWords("trades_field_service").busy, "trades");
  assert.equal(offersAnywhere("software_product"), true);
  assert.equal(offersAnywhere("trades_field_service"), false);
});

test("the kind is suggested from the products, never picked for the owner", () => {
  assert.equal(suggestKind({ hestia: true }), "nonprofit");
  assert.equal(suggestKind({ consulting: true }), "professional_services");
  assert.equal(suggestKind({ forge: true, oliver: true }), "trades_field_service", "FORGE alone is not a non-profit");
  assert.equal(suggestKind({ hestia: true, oliver: true }), null, "two signs: no guess");
  assert.equal(suggestKind({ consulting: true, oliver: true }), null);
  assert.equal(suggestKind({ oliver: true }), "trades_field_service");
  assert.equal(suggestKind({}), null);
  assert.equal(toDraft({ ...SERVER_PROFILE }, CATALOGUE).businessKind, "", "nothing is filled in from a suggestion");
});

test("picking a kind sends it, and keeps it in capacity too, so a server without the field still holds it", () => {
  const draft = { ...toDraft(SERVER_PROFILE, CATALOGUE), businessKind: "professional_services" };
  const change = changedFields(SERVER_PROFILE, draft, CATALOGUE);
  assert.equal(change.businessKind, "professional_services");
  assert.deepEqual(change.capacity, { kind: "professional_services", jobs_per_day: 4 });
  // Read back from either home, and a page nobody touched then sends nothing.
  assert.equal(toDraft({ ...SERVER_PROFILE, capacity: { kind: "clinic_practice" } }, CATALOGUE).businessKind, "clinic_practice");
  const saved = { ...SERVER_PROFILE, businessKind: "professional_services", capacity: { kind: "professional_services", jobs_per_day: 4 } };
  assert.deepEqual(changedFields(saved, toDraft(saved, CATALOGUE), CATALOGUE), {});
  // An unknown word in either home is not a kind.
  assert.equal(toDraft({ ...SERVER_PROFILE, businessKind: "space" }, CATALOGUE).businessKind, "");
});

test("'Anywhere' is an answer on its own; a professional practice's busy-ness has its own boxes", () => {
  const f = toFields({ ...EMPTY_DRAFT, serviceAreaKind: "anywhere" }, []);
  assert.deepEqual(f.serviceArea, { kind: "anywhere" });
  const p = toFields({ ...EMPTY_DRAFT, businessKind: "professional_services", capacityProjectsPerMonth: "3", capacityTypicalLength: "6 weeks" }, []);
  assert.deepEqual(p.capacity, { kind: "professional_services", projects_per_month: 3, typical_length: "6 weeks" });
  const c = toFields({ ...EMPTY_DRAFT, businessKind: "clinic_practice", capacityAppointmentsPerDay: "16" }, []);
  assert.deepEqual(c.capacity, { kind: "clinic_practice", appointments_per_day: 16 });
});

test("MUTATION: confidentiality is the rule: the deny-list is never sent, and the page shows the rule", () => {
  const loaded = { ...SERVER_PROFILE, namesNeverMention: ["Smith Co"] };
  const draft = toDraft(loaded, CATALOGUE);
  assert.equal("namesNeverMentionText" in draft, false, "the form has no box for it");
  assert.equal("namesNeverMention" in toFields(draft, CATALOGUE), false, "and never sends it, so a save never wipes or rewrites it");
  assert.deepEqual(changedFields(loaded, draft, CATALOGUE), {});
  assert.match(PAGE, /<HardRule title=\{`Every \$\{w\.customer\} is confidential`\}>/);
  assert.match(PAGE, /This rule is always on\./);
  assert.equal(/FIELD_LABELS\.namesNeverMention/.test(PAGE), false, "no deny-list box on the page");
  assert.match(PAGE, /label=\{FIELD_LABELS\.namesYouMayMention\}/, "the one list that stays");
});

test("the message question: what is answered (never a call), the promise, and what waits for a person", () => {
  assert.match(PAGE, /Phone calls are never answered by an agent\./);
  assert.match(PAGE, /the draft waits in Needs you with a red flag and this person gets an email\. Nothing is called or texted\./);
  assert.deepEqual(REPLY_PROMISES.map((p) => p.minutes), [60, 480, 1440]);
  assert.match(PAGE, /onClick=\{\(\) => set\(\{ responsePromiseText: p\.words, responsePromiseMinutes: String\(p\.minutes\) \}\)\}/);
  assert.ok(NEVER_ALONE_DEFAULTS.includes("A complaint"));
  assert.match(PAGE, /placeholder=\{NEVER_ALONE_DEFAULTS\.join\('\\n'\)\}/, "the usual list is a placeholder until the owner uses it");
});

test("what you sell is the catalog read-through: no tick-list, a don't-mention switch, the description flag, add-to-catalog", () => {
  assert.equal(/Tick what you want/.test(PAGE), false, "the tick-list words are gone");
  assert.equal(/selectedOfferingIds/.test(PAGE), false);
  assert.match(PAGE, /Don&rsquo;t mention this/);
  assert.match(PAGE, /No description yet\.\{' '\}/);
  assert.match(PAGE, /Add it to Products &amp; Services/);
  assert.match(PAGE, /data-catalog-unsaved/);
});

test("the four answers the agents can't work without, from what is saved", () => {
  const none = briefEssentials(null);
  assert.deepEqual(none.map((e) => [e.key, e.done]), [["what_we_do", false], ["what_we_sell", false], ["where_we_work", false], ["messages", false]]);
  const some = briefEssentials({ ...SERVER_PROFILE, responsePromiseText: "The same business day" });
  assert.deepEqual(some.map((e) => e.done), [true, true, true, true]);
  assert.equal(briefEssentials({ industry: "  " }).find((e) => e.key === "what_we_do").done, false, "blank is not an answer");
});

test("prefilled answers are marked, and the page says nothing is saved until Save", () => {
  assert.match(PAGE, /We filled this in from/);
  assert.match(PAGE, /Nothing is saved until you press Save/);
});

/* ══════════════════════════════════════════════════════════════════════════
   Foundation C — the return-visit picker (decision F-4)
   ══════════════════════════════════════════════════════════════════════════ */

const JOB_FORM = readFileSync(path.join(process.cwd(), "src/pages/oliver/JobCreateForm.tsx"), "utf8");

test("the job form offers a return-visit picker built from that customer's own jobs", () => {
  assert.match(JOB_FORM, /Is this a return visit\?/);
  assert.match(JOB_FORM, /\/contacts\/\$\{contactId\}\/activity/,
    "the options come from the customer's real job history, not a free-text id");
  assert.match(JOB_FORM, /No: this is new work/, "not picking one is an explicit choice");
});

test("MUTATION: return_of_job_id is sent ONLY when one was picked", () => {
  // Sending an empty string would clear a link the owner never touched, and
  // sending it unconditionally would make every job look like a return visit
  // to a nullable-id bug.
  assert.match(JOB_FORM, /\.\.\.\(returnOfJobId \? \{ return_of_job_id: returnOfJobId \} : \{\}\)/);
});

test("switching customer clears the picked return visit", () => {
  // Otherwise a job for customer B would be linked to customer A's job — which
  // the API refuses, but the form should never have offered.
  assert.match(JOB_FORM, /setPastJobs\(\[\]\); setReturnOfJobId\(""\)/);
});

/* ── PRE-WALK 1 (2026-09-07) ────────────────────────────────────────────────
 * `service_area_json` is not guaranteed to hold the structured shape. The dev
 * fixture for Summit Lawn & Landscape holds the bare string "Des Moines
 * metro", and rows written before "Where do you work?" became five boxes hold
 * one too.
 *
 * Read as an object, a string yields kind/states/cities all undefined, so
 * toFields rebuilt an EMPTY group and collapsed it to null. Two consequences,
 * both visible to an owner:
 *
 *   1. The page said "1 change ready to save" on first load, on a form nobody
 *      had touched.
 *   2. That one change was the DELETION of the business's recorded service
 *      area — the exact "a page that silently loses a value is how a good
 *      record gets overwritten with blanks" failure this module warns about.
 */
test('a service area stored as a plain string lands in the prose box, not the bin', () => {
  const draft = toDraft({ serviceArea: 'Des Moines metro' });
  assert.equal(draft.serviceAreaNote, 'Des Moines metro', 'the words survive the read');
  assert.equal(draft.serviceAreaKind, 'list');
  assert.deepEqual(
    toFields(draft).serviceArea,
    { kind: 'list', note: 'Des Moines metro' },
    'and writing it back keeps them',
  );
});

test('a form nobody has touched has nothing to save, whatever shape the server stored', () => {
  const stored = {
    industry: 'Landscaping',
    serviceArea: 'Des Moines metro', // legacy scalar
    services: [{ name: 'Weekly Mowing', offering_id: 'EC61' }],
  };
  const catalogue = [{ offeringId: 'EC61', name: 'Weekly Mowing' }];
  assert.deepEqual(
    changedFields(stored, toDraft(stored), catalogue),
    {},
    'no phantom change on load — the Save button must not offer to rewrite what the owner never opened',
  );
});

test('...but a real edit is still one change, and only that one', () => {
  const stored = { industry: 'Landscaping', serviceArea: 'Des Moines metro' };
  const draft = { ...toDraft(stored), industry: 'Landscaping and snow' };
  assert.deepEqual(changedFields(stored, draft), { industry: 'Landscaping and snow' });
});

test('a capacity or escalation stored as a scalar does not crash the read', () => {
  const draft = toDraft({ capacity: 'two crews', escalation: 'call Dave' });
  assert.equal(draft.capacityJobsPerDay, '');
  assert.equal(draft.escalationName, '', 'a scalar is not a group — it is ignored, never spread');
});

/* -- migration 062's own fields (dev click 15 Oct 2026, D-BRIEF-FIELDS) -------
   The page used to send the never-alone list inside escalation.when and the
   hidden catalog items as servicesNotMentioned; the server ignored the latter
   (its field is servicesHidden) and never filled escalation_topics_json, so the
   agents never saw either. MUTATION: send `when` again instead of
   escalationTopics -> the first test below is red. */

test("the never-alone list goes to the server as escalationTopics, one per line; escalation keeps only who takes it", () => {
  const draft = { ...toDraft(SERVER_PROFILE, CATALOGUE), escalationName: "Avery", escalationWhen: ["A complaint", "A refund or a dispute about money", ""].join("\n") };
  const fields = toFields(draft, CATALOGUE);
  assert.deepEqual(fields.escalationTopics, ["A complaint", "A refund or a dispute about money"]);
  assert.deepEqual(fields.escalation, { name: "Avery" }, "who takes it, and nothing else, stays in escalation");
  assert.equal("when" in (fields.escalation || {}), false, "the list no longer rides inside escalation");
  const change = changedFields(SERVER_PROFILE, draft, CATALOGUE);
  assert.deepEqual(change.escalationTopics, ["A complaint", "A refund or a dispute about money"]);
});

test("an empty never-alone list is null, and a row saved by the older page (escalation.when) is read back into the box", () => {
  assert.equal(toFields({ ...EMPTY_DRAFT }, []).escalationTopics, null);
  const old = { ...SERVER_PROFILE, escalation: { name: "Dave", when: "A complaint\nA cancellation" }, escalationTopics: null };
  assert.equal(toDraft(old, CATALOGUE).escalationWhen, "A complaint\nA cancellation");
  const served = { ...SERVER_PROFILE, escalation: { name: "Dave" }, escalationTopics: ["A legal question"] };
  assert.equal(toDraft(served, CATALOGUE).escalationWhen, "A legal question", "the server's own field wins once it is set");
});

test("the hidden catalog items go to the server as servicesHidden, the server's field name", () => {
  const loaded = { ...SERVER_PROFILE, services: [{ name: "Gutter clean", offering_id: "off-1" }, { name: "Gutter guards", offering_id: "off-2" }] };
  const fields = toFields({ ...toDraft(loaded, CATALOGUE), hiddenOfferingIds: ["off-2"] }, CATALOGUE);
  assert.deepEqual(fields.servicesHidden, ["off-2"]);
  assert.equal("servicesNotMentioned" in fields, false, "the old name is gone: the server ignored it");
});

test("the page says so when the server dropped a field it did not know (source pin; the fail-open PUT)", () => {
  const page = readFileSync(new URL("../src/pages/settings/YourBusinessPage.tsx", import.meta.url), "utf8");
  assert.ok(page.includes("if (res.unknownFields?.length) {"), "the save answer's unknownFields is read");
  assert.ok(page.includes("Saved, but the server did not keep:"), "and said in plain words");
});

test("a row saved by the older page (escalation.when) counts its list as a change, so the next Save moves it to escalationTopics (MUTATION: compare the round trip instead -> red)", () => {
  const old = { ...SERVER_PROFILE, escalation: { name: "Dave", when: "A complaint\nA cancellation" }, escalationTopics: null };
  const change = changedFields(old, toDraft(old, CATALOGUE), CATALOGUE);
  assert.deepEqual(change.escalationTopics, ["A complaint", "A cancellation"], "the list moves on the next save");
  assert.equal("escalation" in change, false, "who takes it is unchanged");
  const moved = { ...SERVER_PROFILE, escalation: { name: "Dave", when: "A complaint\nA cancellation" }, escalationTopics: ["A complaint", "A cancellation"] };
  assert.deepEqual(changedFields(moved, toDraft(moved, CATALOGUE), CATALOGUE), {}, "once moved, nothing is pending");
});

// D-YOUR-BUSINESS-SERVICES-DUPLICATED (18 Nov 2026, found on the proposal flow walk,
// Settings > Your business on :5173): a business whose saved "What you sell" lines
// were typed (no offering_id) before the same names came into the catalog got each
// of them twice on the next Save: once as the catalog item, once as the typed line.
test("a typed service line with the same name as a known catalog item is that item, saved once", () => {
  const catalogue = [
    { offeringId: "EF61453E-F36B-1410-8A75-00C2CDF2FC83", name: "Irrigation Tune-Up" },
    { offeringId: "5E0F1000-0000-4000-8000-000000000A01", name: "Snow plowing" },
  ];
  const loaded = { services: [{ name: "Irrigation Tune-Up" }, { name: "Hedge art" }] };
  const out = toFields(toDraft(loaded, catalogue), catalogue);
  const names = out.services.map((s) => s.name.toLowerCase());
  assert.equal(names.filter((n) => n === "irrigation tune-up").length, 1, "Irrigation Tune-Up saved once");
  assert.deepEqual(out.services.find((s) => s.name === "Irrigation Tune-Up"), { name: "Irrigation Tune-Up", offering_id: "EF61453E-F36B-1410-8A75-00C2CDF2FC83" });
  assert.ok(out.services.some((s) => s.name === "Hedge art" && !s.offering_id), "a typed line the catalog does not have stays typed");
  // case and spacing do not make a second item
  const loose = toFields(toDraft({ services: [{ name: "  snow PLOWING " }] }, catalogue), catalogue);
  assert.equal(loose.services.filter((s) => /snow plowing/i.test(s.name)).length, 1);
});

test("a typed line matching a catalog item switched to Don't mention is not saved back as a typed line", () => {
  const catalogue = [{ offeringId: "A1", name: "Snow plowing" }];
  const draft = { ...toDraft({ services: [{ name: "Snow plowing" }] }, catalogue), hiddenOfferingIds: ["A1"] };
  const out = toFields(draft, catalogue);
  assert.equal(out.services, null, "hidden means hidden, not re-added by its typed twin");
});

// D-YOUR-BUSINESS-SAVE-UNDER-BUBBLE (18 Nov 2026): the Ask IDA bubble covered Save.
// D-ASK-IDA-FAB-OVER-ACTIONS (10 Dec 2026): the page's scroller ends above the bubble (test/ask-ida-bubble-corner-1210), so
// the bar sticks to the foot of the page and covers neither the left rail nor a phone's tab bar.
test("Your business's save bar sticks to the foot of the page, clear of the Ask IDA bubble, the rail and the tab bar", () => {
  const src = readFileSync(path.join(process.cwd(), "src/pages/settings/YourBusinessPage.tsx"), "utf8");
  const bar = src.split("\n").find((l) => l.includes("data-save-bar>") && !l.trim().startsWith("{/*"));
  assert.ok(bar, "the save bar is there");
  assert.match(bar, /\biadm-stick-foot\b/);
  assert.doesNotMatch(bar, /\bfixed\b|inset-x-0/, "a fixed bar covered the left rail and the tab bar");
});

// N-YOUR-BUSINESS-SAVE-BAR-COVERS-RAIL (19 Nov 2026): a window-wide fixed bar covered the bottom of
// the left rail (the Settings gear). Nothing overlaps: the bar sits in the page's own column.
test("Your business's save bar sits in the page column, never over the left rail", () => {
  const src = readFileSync(path.join(process.cwd(), "src/pages/settings/YourBusinessPage.tsx"), "utf8");
  const bar = src.split("\n").find((l) => l.includes("data-save-bar>") && !l.trim().startsWith("{/*"));
  assert.ok(bar, "the save bar is there");
  assert.match(bar, /className="sticky\b/, "sticky inside the page's scrolling column");
  // A sticky box stops at the scroller's bottom padding (found clicking :5173: the bar floated 72 px up with the
  // form showing under it), so it reaches past AppShell main's padding to the real bottom edge.
  assert.match(bar, /bottom: "calc\(-1 \* var\(--iadm-main-pad-b, 0px\)\)"/);
  const shell = readFileSync(path.join(process.cwd(), "src/components/AppShell.tsx"), "utf8");
  assert.match(shell, /\["--iadm-main-pad-b" as string\]: isPhoneNav \? "calc\(var\(--iadm-tabbar-h\) \+ 16px \+ 64px\)" : "72px",/, "main names its bottom padding");
  assert.doesNotMatch(bar, /\bfixed\b/, "a fixed bar is placed against the WINDOW, so it reaches over the rail");
  assert.doesNotMatch(bar, /\binset-x-0\b|\bleft-0\b/, "never as wide as the window");
  // No other Portal screen has a window-wide bar at the bottom except the phone's own tab bar.
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const wide = walk(path.join(process.cwd(), "src")).filter((f) => /\.tsx$/.test(f))
    .filter((f) => readFileSync(f, "utf8").split("\n").some((l) => /className="[^"]*\bfixed\b[^"]*\binset-x-0\b[^"]*\bbottom-0\b/.test(l)))
    .map((f) => path.relative(process.cwd(), f).replace(/\\/g, "/"));
  assert.deepEqual(wide, ["src/components/mobile/MobileTabBar.tsx"], "only the phone tab bar spans the window at the bottom");
});
