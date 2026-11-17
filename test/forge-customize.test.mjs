// HESTIA Phase 3 — making HESTIA fit the organization: record names (D4), your
// own fields (D3) and person merge (D5), on the Portal side.
//
// The rules live in src/pages/forge/forgeCustomizeCore.ts (pure) and are pinned
// here with small hand-made configurations — the real forgeConfig imports the
// Vite environment, which `node --test` does not have. The wiring (which
// screens use the rules, the one default name for applications, plain words)
// is pinned by reading the sources.
//
// MUTATION-TESTED (each broken on purpose, the catching assertion named):
//   · overridesFromServer keeps every entry, renamed or not   -> "only renamed record types replace the Portal's own words"
//   · relabelField renames every entity field                 -> "a field named for another record type follows it; a different word does not"
//   · customPayload drops emptied fields                      -> "an emptied field is sent as empty, so the API removes it"
//   · the SubNav relabel removed                              -> "the nav follows a renamed record type"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { stripComments, screenWords } from "./helpers/screenWords.mjs";
import {
  overridesFromServer, namesFor, relabelConfig, relabelField, relabelTitle, navLabelFor,
  readCustomValues, customPayload, missingRequired, showCustomValue, mergeSummary, mergedNotice,
  reviewCandidates, refusalText, usedOnWords, moveItem, suggestPlural,
} from "../src/pages/forge/forgeCustomizeCore.ts";
import { describeError } from "../src/pages/forge/forgeErrors.ts";
import { ForgeApiError } from "../src/lib/forgeApi.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

/* A miniature of forgeConfig's shape: three record types that point at each other. */
const f = (key, label, type = "text", extra = {}) => ({ key, label, type, inList: true, inForm: true, ...extra });
const CONFIGS = {
  clients: { key: "clients", title: "Clients", singular: "Client", subtitle: "", pk: "client_id", primaryField: "full_name",
    related: [{ entity: "services", foreignKey: "client_id", title: "Services" }], fields: [f("full_name", "Name")] },
  services: { key: "services", title: "Services", singular: "Service", subtitle: "", pk: "service_id", primaryField: "client_name",
    fields: [f("client_id", "Client", "entity", { entity: "clients" }), f("service_type", "Type", "lookup")] },
  providers: { key: "providers", title: "Providers", singular: "Provider", subtitle: "", pk: "provider_id", primaryField: "name",
    related: [{ entity: "services", foreignKey: "provider_id", title: "Services delivered" }], fields: [f("name", "Name")] },
  people: { key: "people", title: "People", singular: "Person", subtitle: "", pk: "person_id", primaryField: "full_name", fields: [] },
  donations: { key: "donations", title: "Donations", singular: "Donation", subtitle: "", pk: "donation_id", primaryField: "donor_name",
    fields: [f("person_id", "Donor", "entity", { entity: "people" }), f("payment_method", "Method", "lookup")] },
};

const server = (overrides) => Object.fromEntries(Object.entries(CONFIGS).map(([k, c]) => {
  const o = overrides[k];
  return [k, { singular: o?.[0] ?? c.singular, plural: o?.[1] ?? c.title,
               default_singular: c.singular, default_plural: c.title, renamed: Boolean(o) }];
}));

/* ------------------------------------------------------------ record names */

test("only renamed record types replace the Portal's own words", () => {
  const o = overridesFromServer(server({ clients: ["Participant", "Participants"] }));
  assert.deepEqual(o, { clients: { singular: "Participant", plural: "Participants" } });
  assert.deepEqual(overridesFromServer(null), {});
  assert.deepEqual(overridesFromServer({ clients: { singular: " ", plural: "X", renamed: true } }), {},
    "a blank name from anywhere never reaches a screen");
});

test("a renamed record type's screen uses the new names; the rest keep theirs", () => {
  const o = overridesFromServer(server({ clients: ["Participant", "Participants"] }));
  assert.deepEqual(namesFor(CONFIGS, o, "clients"), { singular: "Participant", plural: "Participants" });
  assert.deepEqual(namesFor(CONFIGS, o, "providers"), { singular: "Provider", plural: "Providers" });
  const cfg = relabelConfig(CONFIGS.clients, CONFIGS, o);
  assert.equal(cfg.title, "Participants");
  assert.equal(cfg.singular, "Participant");
  assert.equal(relabelConfig(CONFIGS.providers, CONFIGS, o), CONFIGS.providers, "untouched configs are returned as they are");
});

test("a field named for another record type follows it; a different word does not", () => {
  const o = overridesFromServer(server({ clients: ["Participant", "Participants"], people: ["Supporter", "Supporters"] }));
  const services = relabelConfig(CONFIGS.services, CONFIGS, o);
  assert.equal(services.fields[0].label, "Participant", "a service's Client field");
  assert.equal(services.fields[1].label, "Type");
  const donations = relabelConfig(CONFIGS.donations, CONFIGS, o);
  assert.equal(donations.fields[0].label, "Donor", "Donor is a different word on purpose");
  assert.equal(relabelField(CONFIGS.donations.fields[1], CONFIGS, o).label, "Method");
});

test("tabs that name another record type follow it, including 'Services delivered'", () => {
  const o = overridesFromServer(server({ services: ["Support", "Supports"] }));
  assert.equal(relabelConfig(CONFIGS.clients, CONFIGS, o).related[0].title, "Supports");
  assert.equal(relabelConfig(CONFIGS.providers, CONFIGS, o).related[0].title, "Supports delivered");
  assert.equal(relabelTitle("Funding applications", "services", CONFIGS, o), "Funding applications", "other words untouched");
});

test("the nav follows a renamed record type, and only its own item", () => {
  const byKey = { forge_hestia_clients: "clients", forge_hestia_providers: "providers" };
  const o = overridesFromServer(server({ clients: ["Participant", "Participants"] }));
  assert.equal(navLabelFor("forge_hestia_clients", "Clients", byKey, o), "Participants");
  assert.equal(navLabelFor("forge_hestia_providers", "Providers", byKey, o), "Providers");
  assert.equal(navLabelFor("forge_hestia_overview", "Overview", byKey, o), "Overview");

  const subnav = stripComments(read("src/components/SubNav.tsx"));
  assert.match(subnav, /forgeNames\.navLabel\(it\.key, it\.label\)/, "SubNav relabels FORGE items through navLabel");
  assert.match(subnav, /productKey === "forge" \? \{ \.\.\.it, label: forgeNames\.navLabel/, "and only on the FORGE nav");
});

test("the screens take their names through the relabelled config", () => {
  for (const rel of ["src/pages/forge/ForgeEntityPage.tsx", "src/pages/forge/ForgeEntityPicker.tsx",
                     "src/pages/forge/ForgeImportModal.tsx", "src/pages/forge/ForgeBulkAddModal.tsx"]) {
    assert.match(stripComments(read(rel)), /const cfg = useEntityConfig\(entity\);/, rel);
  }
  const modal = stripComments(read("src/pages/forge/ForgeRecordModal.tsx"));
  assert.match(modal, /const cfg = useMemo\(\(\) => cfgOf\(entity\), \[cfgOf, entity\]\);/);
  assert.doesNotMatch(modal, /cfg=\{FORGE_ENTITIES\[/, "every form in the record modal gets the relabelled config");
  assert.match(stripComments(read("src/pages/forge/ForgeOverviewPage.tsx")), /label=\{names\('clients'\)\.plural\}/);
});

test("applications have ONE default name everywhere: Funding Applications", () => {
  assert.match(read("src/pages/forge/forgeSoftware.ts"), /path: 'applications', label: 'Funding Applications'/);
  assert.match(read("src/pages/forge/forgeConfig.ts"), /key: 'applications',[\s\S]{0,200}title: 'Funding Applications',[\s\S]{0,40}singular: 'Funding Application',/);
  assert.match(read("src/config/serviceCatalog.ts"), /key: 'forge_applications', displayName: 'Funding Applications'/);
  for (const rel of ["src/pages/forge/forgeSoftware.ts", "src/pages/forge/forgeConfig.ts", "src/config/serviceCatalog.ts",
                     "src/pages/forge/ForgeOverviewPage.tsx"]) {
    assert.doesNotMatch(stripComments(read(rel)), /Grant Applications/, rel);
  }
});

test("nothing is asked of the API until the Phase 3 release switch is on", () => {
  const store = stripComments(read("src/pages/forge/forgeCustomize.ts"));
  assert.equal((store.match(/if \(!configurationEnabled \|\|/g) ?? []).length, 2, "both reads are gated");
  assert.match(read("src/pages/forge/forgeSoftware.ts"), /export const configurationEnabled = PHASE2_ON;/);
  assert.match(read("src/pages/forge/forgeSoftware.ts"), /path: 'customize', label: 'Customize', kind: 'customize', unreleased: true/);
});

/* --------------------------------------------------------- your own fields */

const DEFS = [
  { id: 1, entity: "clients", key: "language", label: "Preferred language", type: "lookup", list: "custom_languages", list_name: "Languages", required: true, archived: false, order: 1 },
  { id: 2, entity: "clients", key: "veteran", label: "Veteran", type: "bool", list: null, list_name: null, required: false, archived: false, order: 2 },
  { id: 3, entity: "clients", key: "intake", label: "Intake date", type: "date", list: null, list_name: null, required: false, archived: false, order: 3 },
  { id: 4, entity: "clients", key: "household", label: "Household size", type: "number", list: null, list_name: null, required: false, archived: false, order: 4 },
];

test("a record's own values are read from custom_json, and anything unreadable reads as empty", () => {
  const json = JSON.stringify({ legacy: 1, fields: { language: "Spanish", veteran: true, household: 3 } });
  assert.deepEqual(readCustomValues(json, DEFS), { language: "Spanish", veteran: "yes", intake: "", household: "3" });
  assert.deepEqual(readCustomValues("not json", DEFS), { language: "", veteran: "", intake: "", household: "" });
  assert.deepEqual(readCustomValues(null, DEFS).language, "");
});

test("an emptied field is sent as empty, so the API removes it; yes/no goes as a real yes or no", () => {
  assert.deepEqual(customPayload(DEFS, { language: " Spanish ", veteran: "no", intake: "", household: "" }),
    { language: "Spanish", veteran: false, intake: "", household: "" });
  assert.deepEqual(customPayload(DEFS, { language: "x", veteran: "" }).veteran, null);
});

test("a required field of your own is checked before the save, by its label", () => {
  assert.equal(missingRequired(DEFS, { language: "  " }), "Preferred language");
  assert.equal(missingRequired(DEFS, { language: "Spanish" }), null);
  assert.equal(missingRequired([{ ...DEFS[0], archived: true }], {}), null, "an archived field is never required");
});

test("a stored value reads like the rest of the record", () => {
  assert.equal(showCustomValue(DEFS[1], "yes"), "Yes");
  assert.equal(showCustomValue(DEFS[2], "2026-03-14"), "Mar 14, 2026");
  assert.equal(showCustomValue(DEFS[3], ""), "—");
});

test("where a list is used is said in the screens' words, renamed ones included", () => {
  const o = overridesFromServer(server({ services: ["Support", "Supports"] }));
  assert.equal(usedOnWords([{ entity: "services", column: "service_type" }, { entity: "donations", column: "payment_method" }], CONFIGS, o),
    "Supports: Type, Donations: Method");
});

test("reordering moves one step and never off the end", () => {
  assert.deepEqual(moveItem([1, 2, 3], 2, -1), [1, 3, 2]);
  assert.deepEqual(moveItem([1, 2, 3], 0, -1), [1, 2, 3]);
  assert.deepEqual(moveItem([1, 2, 3], 2, 1), [1, 2, 3]);
  assert.deepEqual(suggestPlural("Participant"), "Participants");
  assert.deepEqual(suggestPlural("Family"), "Families");
  assert.deepEqual(suggestPlural("Business"), "Businesses");
});

/* ------------------------------------------------------------ person merge */

const PLAN = {
  keep: { id: 41, name: "Jane Doe" },
  merge: { id: 42, name: "Jane Doe", already_archived: false },
  groups: [
    { key: "hestia.donation.person_id", label: "Donations", moving: 2, staying: 0, rows: [], staying_rows: [], staying_reason: null },
    { key: "hestia.person_role.person_id", label: "Roles", moving: 1, staying: 1, rows: [], staying_rows: [],
      staying_reason: "Jane Doe's record already has the same, so this stays with the archived record." },
  ],
  fills: [{ field: "email", label: "Email", value: "jane@example.test" }],
  total_moving: 3, total_staying: 1, token: "abc",
};

test("the merge preview reads as sentences, ids beside names that are the same", () => {
  const s = mergeSummary(PLAN);
  assert.equal(s.headline, "3 items move from Jane Doe (#42) to Jane Doe (#41), and Jane Doe (#42) is archived.");
  assert.deepEqual(s.moves, ["Donations: 2 will move to Jane Doe.", "Roles: 1 will move to Jane Doe."]);
  assert.deepEqual(s.stays, ["Roles: 1, Jane Doe's record already has the same, so this stays with the archived record."]);
  assert.deepEqual(s.fills, ["Email will be filled in: jane@example.test."]);
  const none = mergeSummary({ ...PLAN, groups: [], fills: [], total_moving: 0 });
  assert.match(none.headline, /^Nothing on Jane Doe \(#42\) needs to move\. Merging will archive it\.$/);
});

test("after a merge the kept record says it is done (found clicking 11 Oct: it only refreshed)", () => {
  assert.equal(mergedNotice(PLAN),
    "Merged. Jane Doe (#42) is archived, and what was on it is now on this record; its History lists what moved.");
  assert.equal(mergedNotice({ ...PLAN, groups: [], fills: [], total_moving: 0 }),
    "Merged. Jane Doe (#42) is archived; nothing on it needed to move.");
  const modal = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgeRecordModal.tsx"), "utf8");
  assert.match(modal, /else \{ setSaved\(said\); setRefreshKey\(\(k\) => k \+ 1\); \}/);
  const merge = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgePersonMerge.tsx"), "utf8");
  assert.match(merge, /onMerged\(r\.keep\.id, mergedNotice\(plan\)\)/);
  /* Keeping the OTHER record opens it with the same sentence (found clicking 31 Oct, Test 27.8). */
  assert.match(modal, /if \(keptId !== Number\(recordId\)\) onOpenRecord\?\.\(keptId, said\);/);
  const list = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgeEntityPage.tsx"), "utf8");
  assert.match(list, /if \(text\) setPersonNote\(\{ id: String\(rid\), text \}\);/);
});

test("a flagged person's 'who this might be' becomes merge buttons — never itself, never twice", () => {
  const json = JSON.stringify([
    { person_id: 42, full_name: "Jane Doe", matched_on: "name" },
    { person_id: 41, full_name: "Jane Doe (me)" },
    { person_id: 42, full_name: "Jane Doe" },
    { person_id: "x", full_name: "Bad" },
  ]);
  assert.deepEqual(reviewCandidates(json, 41), [{ id: 42, name: "Jane Doe" }]);
  assert.deepEqual(reviewCandidates("garbage", 1), []);
});

test("a refusal's own sentence is what the person sees; anything else gets the fallback", () => {
  /* The integration of streams A, C and R gave ForgeApiError one shape: the
     API's sentence is `userMessage`; `message` stays the machine code. */
  const said = "“Active” is locked. …";
  assert.equal(refusalText(new ForgeApiError(409, "locked", { userMessage: said, code: "locked" }), "x"), said);
  assert.equal(refusalText(new ForgeApiError(500, "internal_error", { userMessage: "boom" }), "Unable to save."), "Unable to save.");
  assert.equal(refusalText(new ForgeApiError(400, "missing_required_field"), "Unable to save."), "Unable to save.",
    "a bare code is never shown");
  assert.equal(refusalText(null, "fallback"), "fallback");
  // describeError is what every HESTIA screen shows: the refusal's sentence, never its code.
  assert.equal(describeError(new ForgeApiError(409, "locked", { userMessage: said, code: "locked" }), "this value"), said,
    "describeError shows a refusal's sentence everywhere");
  assert.equal(describeError(new ForgeApiError(400, "missing_required_field"), "this value"), "Unable to load this value (400).");
  const useForge = stripComments(read("src/pages/forge/useForge.ts"));
  // 17 Nov 2026: isInformation (a switched-off feature is not an error) is exported beside it, from the same file.
  assert.match(useForge, /export \{ describeError, isInformation \} from '\.\/forgeErrors';/,
    "every screen's describeError is that one rule");
});

/* ------------------------------------------------------------- plain words */

test("the new screens use plain words — no codes, columns or 'tenant'", () => {
  // "null" is not in the list: the word scanner reads `useState<T | null>(null)` as screen text.
  const banned = /\btenant\b|custom_json|type_key|entity_key|person_id|lookup_type|lookup_value|_id\b|undefined|\(4\d\d\)/i;
  for (const rel of ["src/pages/forge/ForgeCustomizePage.tsx", "src/pages/forge/ForgePersonMerge.tsx"]) {
    const src = stripComments(read(rel));
    /* screenWords reads text that sits whole between two tags; text that runs
       into an expression ("Keep the other record{…}") needs these two as well,
       or a banned word beside a {value} slips through (mutation-tested). */
    const beside = [
      ...[...src.matchAll(/>([^<>{}]*[A-Za-z][^<>{}]*)\{/g)].map((m) => m[1].trim()),
      ...[...src.matchAll(/\}([^<>{}]*[A-Za-z][^<>{}]*)</g)].map((m) => m[1].trim()),
    ];
    const bad = [...screenWords(read(rel)), ...beside]
      // The scanner also catches code that sits between an arrow's '>' and the next tag; that is not screen text.
      .filter((w) => !/[;=]|\?\?/.test(w))
      .filter((w) => banned.test(w));
    assert.deepEqual(bad, [], `${rel} shows: ${bad.join(" | ")}`);
  }
});

test("every refusal on the Customize and merge screens is shown beside the control that was pressed", () => {
  const page = read("src/pages/forge/ForgeCustomizePage.tsx");
  // Errors are kept per value / per field / per record type, not in one banner at the top.
  assert.match(page, /const \[said, setSaid\] = useState<Record<number, \{ text: string; bad: boolean \}>>/);
  assert.match(page, /\{said\[v\.id\] && <p className=/, "a value's refusal sits under that value");
  assert.match(page, /\{said\[0\] && <span/, "the add box's refusal sits beside Add");
  const merge = read("src/pages/forge/ForgePersonMerge.tsx");
  assert.match(merge, /<span className="text-sm text-red-600" role="alert">\{err\}<\/span>/, "beside Preview / Merge");
});

test('"My clients" follows a renamed record type', () => {
  const withMine = { ...CONFIGS, clients: { ...CONFIGS.clients, mineFilter: "My clients" } };
  const o = overridesFromServer(server({ clients: ["Participant", "Participants"] }));
  assert.equal(relabelConfig(withMine.clients, withMine, o).mineFilter, "My participants");
  const acronym = overridesFromServer(server({ clients: ["TANF family", "TANF families"] }));
  assert.equal(relabelConfig(withMine.clients, withMine, acronym).mineFilter, "My TANF families", "an acronym keeps its capitals");
  assert.equal(relabelConfig(withMine.clients, withMine, {}).mineFilter, "My clients", "no rename, no change");
});

test("the merge picker tells look-alikes apart and never offers the record you are on", () => {
  const cfg = read("src/pages/forge/forgeConfig.ts");
  assert.match(cfg, /pickerSubtitle: \['email', 'phone', 'city', 'person_id'\]/, "people show email, phone, town and the record number");
  const picker = read("src/pages/forge/ForgeEntityPicker.tsx");
  assert.match(picker, /k === cfg\.pk \? `#\$\{String\(v\)\}`/, "the record number reads #20613");
  assert.match(picker, /rows\.filter\(\(r\) => String\(r\[cfg\.pk\]\) !== String\(excludeId\)\)/);
  assert.match(read("src/pages/forge/ForgePersonMerge.tsx"), /excludeId=\{personId\}/);
});

/* ── your own fields in Import, Bulk add and the CSV export (10 Oct 2026) ── */
{
  const { ownFieldTargets, ownFieldGridColumns, ownFieldCells, OWN_FIELD_PREFIX } = await import("../src/pages/forge/forgeCustomizeCore.ts");
  const def = (key, label, type, extra = {}) => ({ id: 1, entity: "clients", key, label, type, list: null, list_name: null, required: false, archived: false, order: 0, ...extra });
  const DEFS = [
    def("pref_lang", "Preferred language", "text", { required: true }),
    def("visits", "Visits", "number"),
    def("met_on", "Met on", "date"),
    def("veteran", "Served", "bool"),
    def("source", "Heard about us", "lookup", { list: "heard_about_us" }),
    def("old", "Old field", "text", { archived: true }),
  ];

  test("own fields are offered to Import as custom:<key>, archived ones never", () => {
    assert.equal(OWN_FIELD_PREFIX, "custom:");
    assert.deepEqual(ownFieldTargets(DEFS).map((t) => [t.key, t.label]), [
      ["custom:pref_lang", "Preferred language"], ["custom:visits", "Visits"], ["custom:met_on", "Met on"],
      ["custom:veteran", "Served"], ["custom:source", "Heard about us"],
    ]);
  });

  test("Bulk add gets a typed column per own field; yes/no is typed as words", () => {
    const cols = ownFieldGridColumns(DEFS);
    assert.deepEqual(cols.map((c) => [c.key, c.type, c.lookup ?? null, Boolean(c.required)]), [
      ["custom:pref_lang", "text", null, true], ["custom:visits", "number", null, false], ["custom:met_on", "date", null, false],
      ["custom:veteran", "text", null, false], ["custom:source", "lookup", "heard_about_us", false],
    ]);
  });

  test("the CSV export carries own fields in the form's words, blank when unset", () => {
    const json = JSON.stringify({ fields: { pref_lang: "Spanish", visits: 3, veteran: true } });
    assert.deepEqual(ownFieldCells(json, DEFS), [
      { label: "Preferred language", value: "Spanish" }, { label: "Visits", value: "3" }, { label: "Met on", value: "" },
      { label: "Served", value: "yes" }, { label: "Heard about us", value: "" },
    ]);
    assert.deepEqual(ownFieldCells(null, DEFS).map((c) => c.value), ["", "", "", "", ""]);
  });
}
