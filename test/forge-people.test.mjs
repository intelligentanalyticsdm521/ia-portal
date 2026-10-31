// HESTIA people work on screen: hours, demographics, units of service, outcomes
// and the "Needs review" mark (Phase 3, stream V; src/pages/forge/forgePeople.ts).
//
// The API enforces (forge-api test/people-api.test.mjs). What is pinned here is
// what the SCREENS decide: which fields a form asks for — with the
// organization's "Collect demographics" and "Record units of service" switches
// OFF (the default) the client and service forms are exactly what they were —
// how a date of birth is shown (an age band, never the date), the words for a
// result and a total of hours, and that the list asks for "Needs review".
//
// forgeConfig.ts reads import.meta.env (through forgeSoftware.ts), which this
// runner cannot load, so the configuration itself is pinned from its source,
// the way test/forge-access.test.mjs pins it.
//
// MUTATION-TESTED (each broken on purpose, the catching assertion named — see
// the stream report):
//   · applyOrgFeatures ignores the switches                -> "with both switches OFF the form is exactly as before"
//   · the birthday comparison made `td <= d`               -> "an age band turns over on the birthday, not the day after"
//   · `feature: 'demographics'` taken off gender           -> "every demographic field is behind the switch, sensitive, and off the list"
//   · withReview returns the query unchanged               -> "Needs review asks the list for exactly the flagged rows"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  FEATURES_OFF, FORM_SWITCHES, RESULT_CHOICES, ageBand, applyOrgFeatures, choiceLabel, featuresFromSettings,
  formatHours, hoursSummary, isFlagged, releasePeopleFeatures, resultTone, switchSavedText, withReview,
  withDependentsCleared,
} from "../src/pages/forge/forgePeople.ts";
import { describeActivity } from "../src/pages/forge/forgeHistory.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const TODAY = new Date(Date.UTC(2026, 9, 10, 15, 0, 0)); // 10 October 2026

/* A miniature of the real client and service configurations. */
const fd = (key, extra = {}) => ({ key, label: key, type: "text", inList: true, inForm: true, ...extra });
const CLIENT = {
  key: "clients", title: "Clients", singular: "Client", subtitle: "", pk: "client_id", primaryField: "full_name",
  fields: [
    fd("full_name"), fd("phone"), fd("county"),
    fd("age_band", { type: "derived", inForm: false, inList: false, feature: "demographics", sensitive: true }),
    fd("date_of_birth", { type: "date", inList: false, inRecord: false, feature: "demographics", sensitive: true }),
    fd("gender", { type: "lookup", inList: false, feature: "demographics", sensitive: true }),
  ],
};
const SERVICE = {
  key: "services", title: "Services", singular: "Service", subtitle: "", pk: "service_id", primaryField: "client_name",
  reviewFilter: "Needs review",
  fields: [fd("client_id"), fd("status"), fd("units", { type: "number", feature: "units" }), fd("unit_type", { type: "lookup", feature: "units" })],
};
const keys = (cfg) => cfg.fields.map((f) => f.key);
const formKeys = (cfg) => cfg.fields.filter((f) => f.inForm).map((f) => f.key);

test("the switches are on only when the organization's settings say true", () => {
  assert.deepEqual(featuresFromSettings(null), FEATURES_OFF);
  /* funder_reports: stream P's "Track funder reports sent" (D15), the third switch. */
  assert.deepEqual(featuresFromSettings({}), { demographics: false, units: false, funder_reports: false });
  assert.deepEqual(featuresFromSettings({ collect_demographics: true }), { demographics: true, units: false, funder_reports: false });
  assert.deepEqual(featuresFromSettings({ collect_demographics: 1, record_service_units: "true" }), FEATURES_OFF,
    "anything but a plain true is off");
  assert.deepEqual(featuresFromSettings({ record_service_units: true }), { demographics: false, units: true, funder_reports: false });
});

test("with both switches OFF the form is exactly as before", () => {
  const seeAll = { seeSensitive: true };
  const client = applyOrgFeatures(CLIENT, FEATURES_OFF, seeAll);
  assert.deepEqual(formKeys(client), ["full_name", "phone", "county"], "no demographic field on the form");
  assert.deepEqual(keys(client), ["full_name", "phone", "county"], "nor on the record, the list or the file");
  const service = applyOrgFeatures(SERVICE, FEATURES_OFF, seeAll);
  assert.deepEqual(formKeys(service), ["client_id", "status"], "no units on the service form");
  // Nothing tagged: the configuration is handed back untouched, not copied.
  const plain = { ...CLIENT, fields: CLIENT.fields.slice(0, 3) };
  assert.equal(applyOrgFeatures(plain, FEATURES_OFF, seeAll), plain);
});

test("Collect demographics ON: staff and administrators get the fields; board and read-only never do", () => {
  const on = { demographics: true, units: false };
  const staff = applyOrgFeatures(CLIENT, on, { seeSensitive: true });
  assert.deepEqual(formKeys(staff), ["full_name", "phone", "county", "date_of_birth", "gender"]);
  assert.ok(keys(staff).includes("age_band"), "the record shows the age band");
  const board = applyOrgFeatures(CLIENT, on, { seeSensitive: false });
  assert.deepEqual(keys(board), ["full_name", "phone", "county"], "no column of blanks for someone the API sends nothing");
  const units = applyOrgFeatures(SERVICE, { demographics: false, units: true }, { seeSensitive: true });
  assert.deepEqual(formKeys(units), ["client_id", "status", "units", "unit_type"]);
});

test("until the release, every field, tab and filter stream V adds is taken out", () => {
  const VOL = {
    key: "volunteers", title: "Volunteers", singular: "Volunteer", subtitle: "", pk: "volunteer_id", primaryField: "name",
    related: [{ entity: "volunteer_hours", foreignKey: "volunteer_id", title: "Hours", release: "people" }],
    fields: [fd("name"), fd("hours_total", { inForm: false, release: "people" })],
  };
  const all = { clients: CLIENT, services: SERVICE, volunteers: VOL };
  const off = releasePeopleFeatures(all, false);
  assert.deepEqual(keys(off.clients), ["full_name", "phone", "county"]);
  assert.deepEqual(keys(off.services), ["client_id", "status"]);
  assert.equal(off.services.reviewFilter, undefined, "no Needs review filter against an API that cannot answer it");
  assert.deepEqual(keys(off.volunteers), ["name"]);
  assert.deepEqual(off.volunteers.related, [], "no Hours tab");
  assert.equal(releasePeopleFeatures(all, true), all, "released: untouched");
});

test("a date of birth is shown as an age band, never the date", () => {
  assert.equal(ageBand("1984-05-20", TODAY), "35-44");
  assert.equal(ageBand("2010-01-01", TODAY), "Under 18");
  assert.equal(ageBand("2008-10-10", TODAY), "18-24", "18 today");
  assert.equal(ageBand("1940-01-01", TODAY), "75 and over");
  assert.equal(ageBand("1961-10-10", TODAY), "65-74");
  for (const nothing of [null, undefined, "", "not a date", "2030-01-01"]) assert.equal(ageBand(nothing, TODAY), "—", String(nothing));
  assert.doesNotMatch(ageBand("1984-05-20", TODAY), /1984|05|20/, "nothing of the date itself");
});

test("an age band turns over on the birthday, not the day after", () => {
  assert.equal(ageBand("1991-10-10", TODAY), "35-44", "35 today");
  assert.equal(ageBand("1991-10-11", TODAY), "25-34", "35 tomorrow");
  assert.equal(ageBand("1981-10-09", TODAY), "45-54", "45 yesterday");
});

test("an outcome's result reads in words, with a tone for good and bad news", () => {
  assert.deepEqual(RESULT_CHOICES.map((c) => c.value), ["achieved", "improved", "maintained", "declined", "not_achieved"]);
  assert.equal(choiceLabel(RESULT_CHOICES, "not_achieved"), "Not achieved");
  assert.equal(choiceLabel(RESULT_CHOICES, "improved"), "Improved");
  assert.equal(choiceLabel(RESULT_CHOICES, ""), "—");
  assert.equal(choiceLabel(RESULT_CHOICES, "something_else"), "something_else", "an unknown value is kept visible");
  assert.equal(resultTone("achieved"), "green");
  assert.equal(resultTone("not_achieved"), "amber");
  assert.equal(resultTone("maintained"), "slate");
});

test("a volunteer's Hours tab says the total and this year's part, in hours", () => {
  assert.equal(hoursSummary([], TODAY), "No hours recorded yet.");
  const rows = [
    { worked_on: "2026-03-01", hours: 2.5 }, { worked_on: "2026-01-01", hours: 1 }, { worked_on: "2025-12-31", hours: 4 },
  ];
  assert.equal(hoursSummary(rows, TODAY), "7.5 hours in total across 3 entries · 3.5 hours this year (2026).");
  assert.equal(hoursSummary([{ worked_on: "2026-02-02", hours: 1 }], TODAY), "1 hour in total across 1 entry · 1 hour this year (2026).");
  assert.equal(formatHours(0.1 + 0.2), "0.3 hours", "never 0.30000000000000004");
  assert.equal(formatHours("x"), "—");
});

test("Needs review asks the list for exactly the flagged rows, and marks them", () => {
  assert.deepEqual(withReview({ page: 1 }, true), { page: 1, needs_review: 1 });
  assert.deepEqual(withReview({ page: 1 }, false), { page: 1 });
  assert.equal(isFlagged({ needs_review: true }), true);
  assert.equal(isFlagged({ needs_review: 1 }), true);
  assert.equal(isFlagged({ needs_review: false }), false);
  assert.equal(isFlagged({}), false);
});

test("the two switches say what they do, and what saving did", () => {
  assert.deepEqual(FORM_SWITCHES.map((s) => s.label), ["Collect demographics", "Record units of service", "Track funder reports sent"]);
  assert.match(FORM_SWITCHES[0].help, /Board members and read-only members never see them/);
  assert.match(switchSavedText("collect_demographics", true), /^Saved\. The client form now asks for demographics/);
  assert.match(switchSavedText("collect_demographics", false), /Anything already recorded is kept/);
  assert.match(switchSavedText("record_service_units", true), /^Saved\. The service form now asks for units of service/);
});

test("a change to a demographic reads as a sentence in the History", () => {
  assert.equal(describeActivity({ action: "updated", field_name: "gender", old_value: "Woman", new_value: "Non-binary" }, "Gender"),
    "changed Gender from Woman to Non-binary");
  assert.equal(describeActivity({ action: "updated", field_name: "household_size", old_value: null, new_value: "4" }),
    "set household size to 4", "with the switch off the field's own words, never its column name");
});

/* ------------------------------------------------ the configuration, from source */

const cfg = read("src/pages/forge/forgeConfig.ts");
/** The source of one record type's block in ALL_ENTITIES. */
const block = (key) => {
  const start = cfg.indexOf(`\n  ${key}: {`);
  assert.ok(start > 0, `${key} is configured`);
  const next = cfg.slice(start + 1).search(/\n  [a-z_]+: \{|\n};/);
  return cfg.slice(start, start + 1 + next);
};
/** Each f('key', ...) call in a block, with the rest of its line. */
const fieldLines = (src) => [...src.matchAll(/f\('([a-z_]+)'([^\n]*(?:\n(?![ \t]*(?:f\(|\]))[^\n]*)*)/g)]
  .map((m) => ({ key: m[1], text: m[2] }));

test("every demographic field is behind the switch, sensitive, and off the list", () => {
  const DEMO = ["age_band", "date_of_birth", "gender", "race_ethnicity", "veteran_status", "household_size",
    "household_income_band", "primary_language"];
  const lines = fieldLines(block("clients"));
  for (const k of DEMO) {
    const l = lines.find((x) => x.key === k);
    assert.ok(l, `${k} is a client field`);
    assert.match(l.text, /feature: 'demographics'/, `${k} is asked only when Collect demographics is on`);
    assert.match(l.text, /sensitive: true/, `${k} is left off for board and read-only`);
    assert.match(l.text, /inList: false/, `${k} is never a list column`);
  }
  assert.match(lines.find((x) => x.key === "date_of_birth").text, /inRecord: false/, "the record shows the age band, not the date");
  // The client fields with no switch are exactly the ones the form had before stream V.
  assert.deepEqual(lines.filter((x) => !/feature:/.test(x.text)).map((x) => x.key),
    ["full_name", "phone", "email", "street", "county", "assigned_user_id", "service_count", "city",
      "state_province", "postal_code", "assistance_count", "total_awarded", "additional_names"]);
  for (const k of ["units", "unit_type"]) {
    assert.match(fieldLines(block("services")).find((x) => x.key === k).text, /feature: 'units'/, `${k} behind Record units of service`);
  }
});

test("the screens are wired to the switches, the release and the review filter", () => {
  assert.match(cfg, /export const FORGE_ENTITIES = releasePeopleFeatures\(\s*releaseAccessFeatures\(ALL_ENTITIES, accessEnabled\), peopleRecordsEnabled,?\s*\)/);
  assert.match(read("src/pages/forge/forgeSoftware.ts"), /export const peopleRecordsEnabled = PHASE2_ON;/);
  const custom = read("src/pages/forge/forgeCustomize.ts");
  assert.match(custom, /applyOrgFeatures\(named\(key\), features, \{ seeSensitive \}\)/);
  assert.match(custom, /export function useEntityConfig[\s\S]*?useForgeConfig\(\)/, "every list, form, picker and import uses the switched configuration");
  const modal = read("src/pages/forge/ForgeRecordModal.tsx");
  assert.match(modal, /const \{ config: cfgOf \} = useForgeConfig\(\);/, "and so does the record");
  assert.match(modal, /f\.inRecord !== false/);
  const page = read("src/pages/forge/ForgeEntityPage.tsx");
  assert.match(page, /withReview\(withMine\(/);
  assert.match(page, /cfg\.reviewFilter && isFlagged\(row\) && <Pill tone="amber">Needs review<\/Pill>/);
  assert.match(block("people"), /reviewFilter: 'Needs review'/);
  assert.doesNotMatch(block("services"), /reviewFilter:/, "Services' review queue was taken out on 27 Sep");
  const setup = read("src/pages/forge/ForgeSetupPage.tsx");
  assert.match(setup, /const \{\s*collect_demographics: _demographics, record_service_units: _units, track_funder_reports: _reports,[\s\S]*?\.\.\.details\s*\} = settings;/,
    "the page's Save never writes back a switch it read when it opened (stream P's funder-reports switch and limit too)");
  const overview = read("src/pages/forge/ForgeOverviewPage.tsx");
  assert.match(overview, /to=\{`\$\{R\('people'\)\}\?needs_review=1`\}/, "People to review opens exactly those rows");
});

test("an outcome's result uses the one 'choice' shape the form and the list read", () => {
  /* Intake (stream I) and outcomes (stream V) each brought a 'choice' field
     type, one reading `options`, the other `choices`. Merged (2026-10-10) they
     share `options`: a field left on `choices` would draw an empty dropdown. */
  assert.match(block("outcomes"), /f\('result', 'Result', 'choice', \{ options: RESULT_CHOICES, required: true \}\)/);
  assert.doesNotMatch(cfg, /\bchoices\??: /, "no field or type still uses the shape nothing reads");
  assert.match(read("src/pages/forge/ForgeEntityPage.tsx"), /const offered = \(field\.options \?\? \[\]\)\.filter\(\(o\) => !o\.formHidden\);/);
});

/* ------------------------------------------------------------------------
   Wave 2 verifier, 10 Oct: volunteer hours and outcomes are features an
   administrator turns on (Customize → Features); a choice field's History
   says its words; Services has no "Needs review" filter; the date-of-birth
   help says who sees the date. */

const VOLS = {
  key: "volunteers", title: "Volunteers", singular: "Volunteer", subtitle: "", pk: "volunteer_id", primaryField: "name",
  related: [{ entity: "volunteer_hours", foreignKey: "volunteer_id", title: "Hours", feature: "volunteer_hours" }],
  fields: [fd("name"), fd("hours_total", { inForm: false, feature: "volunteer_hours" })],
};
const CLIENTS_WITH_TABS = {
  ...CLIENT,
  related: [
    { entity: "assistance", foreignKey: "client_id", title: "Assistance" },
    { entity: "outcomes", foreignKey: "client_id", title: "Outcomes", feature: "outcomes" },
  ],
};

test("volunteer hours and outcomes: their tabs and the Hours column are there only while the feature is on", () => {
  const seeAll = { seeSensitive: true };
  const off = applyOrgFeatures(VOLS, FEATURES_OFF, seeAll);
  assert.deepEqual(off.related, [], "no Hours tab while it is off — and unknown counts as off");
  assert.deepEqual(keys(off), ["name"], "no Hours column");
  const on = applyOrgFeatures(VOLS, { ...FEATURES_OFF, volunteer_hours: true }, seeAll);
  assert.equal(on, VOLS, "on: the configuration as it is");
  const clientsOff = applyOrgFeatures(CLIENTS_WITH_TABS, { ...FEATURES_OFF, volunteer_hours: true }, seeAll);
  assert.deepEqual(clientsOff.related.map((r) => r.title), ["Assistance"], "each tab answers to its own feature");
  const clientsOn = applyOrgFeatures(CLIENTS_WITH_TABS, { ...FEATURES_OFF, outcomes: true }, seeAll);
  assert.deepEqual(clientsOn.related.map((r) => r.title), ["Assistance", "Outcomes"]);
});

test("the real configuration tags the Hours tab, the Hours column and the Outcomes tab, and every screen applies them", () => {
  const cfg = read("src/pages/forge/forgeConfig.ts");
  assert.match(cfg, /title: 'Outcomes', archive: true,\s*newDefaults: \(\) => \(\{ measured_on: todayIso\(\) \}\), release: 'people', feature: 'outcomes' \}/);
  assert.match(cfg, /summarize: \(rows\) => hoursSummary\(rows\), release: 'people',\s*feature: 'volunteer_hours',/);
  assert.match(cfg, /f\('hours_total', 'Hours', 'number', \{ inForm: false, release: 'people', feature: 'volunteer_hours' \}\)/);
  const custom = read("src/pages/forge/forgeCustomize.ts");
  assert.match(custom, /\(\) => \(\{ \.\.\.forms, volunteer_hours: hoursOn, outcomes: outcomesOn, assistance_payments: paymentsOn \}\)/);
  assert.match(custom, /const hoursOn = featureOn\(admin, 'volunteer_hours'\);/);
  assert.match(custom, /const outcomesOn = featureOn\(admin, 'outcomes'\);/);
  const overview = read("src/pages/forge/ForgeOverviewPage.tsx");
  assert.match(overview, /\{pp && hoursOn && \(\s*<StatTile\s*label="Volunteer hours this year"/, "the Overview tile too");
  assert.match(overview, /const hoursOn = featureOn\(features, 'volunteer_hours'\);/);
});

test("Services has no Needs review filter (its queue was taken out on 27 Sep); People keeps it", () => {
  const cfg = read("src/pages/forge/forgeConfig.ts");
  const block = (k) => cfg.slice(cfg.indexOf(`\n  ${k}: {`), cfg.indexOf("\n  },\n", cfg.indexOf(`\n  ${k}: {`)));
  assert.doesNotMatch(block("services"), /reviewFilter:/);
  assert.match(block("people"), /reviewFilter: 'Needs review'/);
});

test("History of a choice field says its words, never the stored value", () => {
  const RESULT = [{ value: "improved", label: "Improved" }, { value: "not_achieved", label: "Not achieved" }];
  const words = (v) => RESULT.find((o) => o.value === v)?.label ?? v;
  const row = (old_value, new_value) => ({ action: "updated", field_name: "result", old_value, new_value });
  assert.equal(describeActivity(row("improved", "not_achieved"), "Result", { words }), "changed Result from Improved to Not achieved");
  assert.equal(describeActivity(row(null, "not_achieved"), "Result", { words }), "set Result to Not achieved");
  assert.equal(describeActivity(row("not_achieved", null), "Result", { words }), "cleared Result (was Not achieved)");
  assert.equal(describeActivity(row("gone_value", "improved"), "Result", { words }), "changed Result from gone_value to Improved",
    "a value no longer offered is shown as stored rather than dropped");
  const modal = read("src/pages/forge/ForgeRecordModal.tsx");
  assert.match(modal, /const words = fdef\?\.type === 'choice' && fdef\.options/);
  assert.match(modal, /describeActivity\(a, fdef\?\.label, \{ hideValues: idValued, words \}\)/);
});

test("the date-of-birth help says staff and administrators see the date itself", () => {
  const help = FORM_SWITCHES.find((s) => s.key === "collect_demographics").help;
  assert.match(help, /Board members and read-only members never see them\./);
  assert.match(help, /staff and administrators see the date itself on the edit form, in History and in exports\./);
});

test("an empty Hours tab says it is empty once, not twice", () => {
  const modal = read("src/pages/forge/ForgeRecordModal.tsx");
  assert.match(modal, /\{def\.summarize && rows\.length > 0 && \(/, "the total line only when there are rows");
});

test("a pre-filled picker says Loading… while it fetches the name, and the number only if it cannot", () => {
  const picker = read("src/pages/forge/ForgeEntityPicker.tsx");
  assert.match(picker, /value && selectedFailed \? `#\$\{String\(value\)\}` : ''/);
  assert.match(picker, /placeholder=\{loading \|\| \(value && !selected && !selectedFailed\) \? 'Loading…'/);
});

test("a chosen award says which one: the client's name and the award's reference", () => {
  const cfg = read("src/pages/forge/forgeConfig.ts");
  assert.match(cfg, /pickerSubtitle: \['award_ref', 'value_amount', 'start_date'\],\s*pickerChosen: \['award_ref'\],/);
  const picker = read("src/pages/forge/ForgeEntityPicker.tsx");
  assert.match(picker, /value=\{open \? query : \(selected \? chosenLabelOf\(selected\)/);
  assert.match(picker, /\.filter\(Boolean\)\.join\(' · '\)/);
});

test("changing an outcome's Client empties its Assistance, which was narrowed to the old client", () => {
  const FIELDS = [
    fd("client_id", { type: "entity" }), fd("result"),
    fd("assistance_id", { type: "entity", pickerFilter: { column: "client_id", from: "client_id" } }),
  ];
  const before = { client_id: 18, result: "improved", assistance_id: 77 };
  assert.deepEqual(withDependentsCleared(FIELDS, { ...before, client_id: 20034 }, "client_id", 18),
    { client_id: 20034, result: "improved", assistance_id: "" }, "a new client: the old client's award is gone");
  assert.deepEqual(withDependentsCleared(FIELDS, { ...before, result: "declined" }, "result", "improved"),
    { ...before, result: "declined" }, "another field: nothing cleared");
  assert.deepEqual(withDependentsCleared(FIELDS, { ...before }, "client_id", "18"), before, "the same client again: kept");
  const page = read("src/pages/forge/ForgeEntityPage.tsx");
  assert.match(page, /setValues\(\(s\) => withDependentsCleared\(formFields, \{ \.\.\.s, \[field\.key\]: v \}, field\.key, s\[field\.key\]\)\)/);
});

test("an opened picker says Loading… until the server answers this search, never No matches first", () => {
  const picker = read("src/pages/forge/ForgeEntityPicker.tsx");
  assert.match(picker, /const askKey = `\$\{entity\}\|\$\{filterKey\}\|\$\{query\.trim\(\)\}`;/);
  assert.match(picker, /setAnswered\(askKey\);/);
  assert.match(picker, /\{loading \|\| answered !== askKey \? 'Loading…' : 'No matches'\}/);
})

test("a picker narrowed to another client drops the old client's records at once", () => {
  const picker = read("src/pages/forge/ForgeEntityPicker.tsx");
  assert.match(picker, /useEffect\(\(\) => \{ setRows\(\[\]\); \}, \[filterKey, entity\]\);/);
});

test("a picker line with nothing else to show gives the record's number, so same-named records can be told apart", () => {
  const picker = read("src/pages/forge/ForgeEntityPicker.tsx");
  assert.match(picker, /\.join\(' · '\)\s*\/\*[\s\S]*?\*\/\s*\|\| \(r\[cfg\.pk\] != null \? `#\$\{String\(r\[cfg\.pk\]\)\}` : ''\);/);
});

/* With no client chosen the Assistance box offered every client's awards (21,
   clicked 31 Oct, Test 28.4). It now waits, saying what to pick first. */
test("a picker narrowed by another field says to fill that field first while it is empty", () => {
  const page = read("src/pages/forge/ForgeEntityPage.tsx");
  assert.match(page, /if \(field\.pickerFilter && \(scope === undefined \|\| scope === null \|\| scope === ''\)\) \{/);
  assert.match(page, /<input className=\{cls\} disabled placeholder=\{`Pick the \$\{first\} first`\} \/>/);
});
