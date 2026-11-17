// HESTIA Organization Setup without the long scroll (mockup D5, tab 1,
// passed by Brandon 13 Nov 2026). The nine stacked cards (about 3,200 px)
// became a list of eight sections in three groups on the left, each with a
// status, and only the chosen section shows on the right. ?section= keeps the
// choice. src/pages/forge/forgeSetupSections.ts (pure) + ForgeSetupPage.tsx.
//
// Unsaved typing: every section stays MOUNTED and only the chosen one is
// shown (hidden={id !== active}), so a section's draft, a just-made website
// key and a Saved line survive switching; the row of a section holding
// unsaved typing says "Unsaved changes" in place of its status.
//
// ---------------------------------------------------------------------------
// GATE D: everything the page did before the change (read from the code at
// 778c73a1), and where it is now. Every row is KEPT; the last test below
// asserts each one is still in the source.
//
//  Page
//   1  Title "Organization setup", subtitle "The details every report and
//      every receipt depends on."                                   kept
//   2  Loading label "Loading setup…"                                kept
//   3  Load failure said in words (describeError 'your organization
//      settings') in the page's error line                          kept
//   4  The one Save button (top right, "Saving…", disabled while saving or
//      loading)                                       kept, now one per typed
//      section: "Save legal identity", "Save fiscal year and time zone",
//      "Save receipt wording", each "Saving…" and disabled the same way
//   5  "This organization has not been set up yet. Until the legal name and
//      EIN are entered, acknowledgements cannot be issued…" banner  kept (above both panes)
//   6  Green "Saved." line                       kept (shown with the section saved)
//   7  Save never writes back the form switches or the limit fields   kept
//      (the same destructuring; now also only the section's own fields)
//  Legal identity
//   8  Legal name + hint "Exactly as it appears on your IRS determination
//      letter."                                                       kept
//   9  EIN + hint "Employer Identification Number, e.g. 47-0000000." + the
//      refusal under the field as typed                               kept
//  10  Website, Street, City, State, ZIP, Phone, Email fields          kept
//  11  "Both the legal name and the EIN are required before an
//      acknowledgement can be issued."                                kept
//  12  Save refuses a bad EIN: "An EIN is nine digits, written like
//      12-3456789…"                                kept (on Save legal identity)
//  What your forms ask (only when people records are released)
//  13  Admin-only note "Only an administrator can change these…"       kept
//  14  Three switches (Collect demographics, Record units of service, Track
//      funder reports sent) with help, each saved on click, " — saving…",
//      its saved/refused line beside it, menus told (publishOrgFeatures) kept
//  Yearly assistance limit (only when program reports are released)
//  15  Admin-only note "Only an administrator can change this…"        kept
//  16  "Warn when assistance goes past a yearly limit" + its help       kept
//  17  Limit per client (hint "Dollars, like 2500.00."), Over each
//      (Calendar year (Jan to Dec) / Fiscal year (set below)), Counting
//      (Assistance awarded / Payments made)                           kept
//  18  "Every award counts, whatever its status…" note                 kept
//  19  "Save the limit" (disabled until changed), saved/refused line     kept
//  Fiscal year and time zone (card title was "Fiscal year")
//  20  Fiscal year starts in (12 months) + the sentence it makes        kept
//  21  "Every fundraising and financial report groups by this…"        kept
//  22  Time zone select, an unfamiliar saved zone kept as an option    kept
//  23  "Scheduled report emails go out at their hour on this clock."    kept
//  Receipt wording
//  24  Signed by, Title, Receipt number prefix (hint "Numbers run as
//      PREFIX-YEAR-00001.") with the refusal as typed                 kept
//  25  Standard statement + "Appears on every acknowledgement…"        kept
//  26  Save refuses a bad prefix: "Use only letters and numbers in the
//      receipt prefix…", "Receipt numbers need a prefix…", "Keep the
//      receipt prefix to 12 letters or numbers…"   kept (on Save receipt wording)
//  Intake requests (only when intake is released) — ForgeIntakeSetup.tsx,
//  unchanged: the switch (Turn intake on/off, saved/refused lines, admin-only
//  note), Website form key (purpose, status line, Make a key, the key shown
//  once with Copy, Replace the key… with its warning, Replace the key /
//  Cancel, refusals, admin-only note)                                 kept
//  Taking donations
//  27  Connected / Not connected (no processor name since 13 Nov), Charity rate: …, Test mode pills kept
//  28  You pay per gift, Charity rate, Our fee ($0.05 per gift since 13 Nov, + its note)  kept
//  29  The payment warning, "How to get the charity rate" box           kept
//  30  Mark not applied / applied / approved / declined, refusal said
//      ('the payment account')                                        kept
//  Financial statements
//  31  Export button (disabled with no imports, refusal to the page)    kept
//  32  "Contribution income comes from this system…" paragraph         kept
//  33  "No financial data imported yet." or the Period / Label / Source /
//      Lines table                                                    kept
//  Links: the page had none.
//
// MUTATION-TESTED (broken on purpose, saw red, restored):
//   · SetupPanel drawn with hidden={false} (every section shows)
//       -> "only the chosen section shows, all stay mounted"
//   · the Fiscal row named "Fiscal year" again (its old card title)
//       -> "three groups and eight rows, in the mockup's order"
// ---------------------------------------------------------------------------
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  SETUP_GROUPS, SETUP_SECTION_IDS, UNSAVED_STATUS, offeredGroups, pickSection, sectionBody, sectionDirty,
  sectionLabel, sectionStatus,
} from "../src/pages/forge/forgeSetupSections.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const PAGE = "src/pages/forge/ForgeSetupPage.tsx";

test("three groups and eight rows, in the mockup's order", () => {
  assert.deepEqual(
    SETUP_GROUPS.map((g) => [g.label, g.sections.map((s) => s.label)]),
    [
      ["Your organization", ["Legal identity", "Fiscal year and time zone", "Receipt wording"]],
      ["Clients and intake", ["What your forms ask", "Intake requests", "Yearly assistance limit"]],
      ["Money", ["Taking donations", "Financial statements"]],
    ],
  );
  assert.deepEqual(SETUP_SECTION_IDS, ["legal", "fiscal", "receipt", "forms", "intake", "limit", "donate", "fin"]);
  assert.equal(sectionLabel("fiscal"), "Fiscal year and time zone");
});

test("a section whose feature is not released is not listed", () => {
  const g = offeredGroups({ forms: false, intake: false, limit: false });
  assert.deepEqual(g.map((x) => x.sections.map((s) => s.id)), [["legal", "fiscal", "receipt"], ["donate", "fin"]]);
  assert.equal(offeredGroups({ forms: true, intake: true, limit: true }).flatMap((x) => x.sections).length, 8);
});

test("?section= picks the row; none, unknown or unlisted is the first", () => {
  assert.equal(pickSection(null), "legal");
  assert.equal(pickSection("receipt"), "receipt");
  assert.equal(pickSection("fin"), "fin");
  assert.equal(pickSection("nope"), "legal");
  assert.equal(pickSection("intake", offeredGroups({ forms: true, intake: false, limit: true })), "legal");
});

test("each row's status comes from the real settings", () => {
  const base = { intakeOn: true, stripeConnected: true, periods: 1 };
  const st = (id, saved, over = {}) => sectionStatus(id, { ...base, saved, ...over });
  assert.deepEqual(st("legal", { legal_name: "Harbor Hope", ein: "47-0000000" }), { text: "Set", tone: "green" });
  assert.deepEqual(st("legal", { legal_name: "Harbor Hope" }), { text: "Not set yet", tone: "amber" });
  assert.equal(st("fiscal", { fiscal_year_start_month: 7, time_zone: "America/Chicago" }).text, "July · Central");
  assert.equal(st("fiscal", {}).text, "January · Central", "nothing set is a calendar year on Central time");
  assert.equal(st("fiscal", { fiscal_year_start_month: 1, time_zone: "America/Phoenix" }).text, "January · Arizona");
  assert.equal(st("receipt", { receipt_signer_name: "Jordan", receipt_statement: "Thank you" }).text, "Set");
  assert.equal(st("receipt", { receipt_prefix: "R" }).text, "Not set yet");
  assert.equal(st("forms", { collect_demographics: true, record_service_units: true }).text, "2 of 3 on");
  assert.equal(st("forms", {}).text, "0 of 3 on");
  assert.equal(st("intake", {}).text, "On");
  assert.equal(st("intake", {}, { intakeOn: false }).text, "Off");
  assert.equal(st("intake", {}, { intakeOn: null }), null, "nothing said until it is read");
  assert.equal(st("limit", { assistance_cap_on: true, assistance_cap_amount: 2500 }).text, "$2,500");
  assert.equal(st("limit", { assistance_cap_on: true, assistance_cap_amount: 1250.5 }).text, "$1,250.50");
  assert.equal(st("limit", { assistance_cap_on: false, assistance_cap_amount: 2500 }).text, "Off");
  assert.deepEqual(st("donate", {}), { text: "Connected", tone: "green" });
  assert.deepEqual(st("donate", {}, { stripeConnected: false }), { text: "Not connected", tone: "amber" });
  assert.equal(st("fin", {}).text, "1 period");
  assert.equal(st("fin", {}, { periods: 3 }).text, "3 periods");
  assert.equal(st("fin", {}, { periods: 0 }).text, "None yet");
});

test("a section's Save sends only its own fields; unsaved typing is noticed", () => {
  const typed = { legal_name: "A", ein: "12-3456789", receipt_prefix: "HHF", time_zone: "America/Denver", fiscal_year_start_month: 7 };
  assert.deepEqual(sectionBody("legal", typed), { legal_name: "A", ein: "12-3456789" });
  assert.deepEqual(sectionBody("fiscal", typed), { time_zone: "America/Denver", fiscal_year_start_month: 7 });
  assert.deepEqual(sectionBody("receipt", typed), { receipt_prefix: "HHF" });
  assert.equal(sectionDirty("legal", { legal_name: "A" }, { legal_name: "A" }), false);
  assert.equal(sectionDirty("legal", { legal_name: "" }, { legal_name: null }), false, "blank and nothing are the same");
  assert.equal(sectionDirty("legal", { legal_name: "B" }, { legal_name: "A" }), true);
  assert.equal(sectionDirty("receipt", { legal_name: "B" }, { legal_name: "A" }), false, "another section's typing is not this one's");
  assert.equal(UNSAVED_STATUS.text, "Unsaved changes");
});

test("the page keeps the choice in the address and draws the list from it", () => {
  const src = read(PAGE);
  assert.match(src, /const \[params, setParams\] = useSearchParams\(\);/);
  assert.match(src, /const section = pickSection\(params\.get\('section'\), groups\);/);
  assert.match(src, /next\.set\('section', id\)/);
  assert.match(src, /<nav aria-label="Setup sections"/);
  assert.match(src, /aria-current=\{on \? 'page' : undefined\}/);
  assert.match(src, /\{status && <span className="whitespace-nowrap text-\[11px\]"><Pill tone=\{status\.tone\}>\{status\.text\}<\/Pill><\/span>\}/);
  assert.match(src, /grid-cols-\[minmax\(0,1fr\)_7\.5rem\]/, "the status sits in its own lined-up column (13 Nov)");
  assert.match(src, /<h3 className="mx-2 mb-1 border-b border-slate-200 pb-1\.5 pt-3 text-sm font-bold text-slate-900">\{g\.label\}<\/h3>/, "group names read as headers, not rows (13 Nov)");
  assert.match(src, /lg:grid-cols-\[20rem_minmax\(0,1fr\)\]/, "two panes on a wide screen; the list above on a phone");
  assert.match(src, /forms: peopleRecordsEnabled, intake: intakeReleased, limit: programReportsEnabled/);
});

test("only the chosen section shows, all stay mounted", () => {
  const src = read(PAGE);
  assert.match(src, /return <div data-setup-section=\{id\} hidden=\{id !== active\}>\{children\}<\/div>;/);
  for (const id of SETUP_SECTION_IDS) {
    const n = (src.match(new RegExp(`<SetupPanel id="${id}" active=\\{section\\}>`, "g")) || []).length;
    assert.equal(n, 1, `section ${id} is one panel`);
  }
  assert.equal((src.match(/<SetupPanel /g) || []).length, 8, "nothing is drawn outside a panel twice");
  assert.doesNotMatch(src, /actions=\{<Button/, "no page-wide Save left at the top");
  assert.match(src, /if \(id === 'limit' && limitDirty\) return UNSAVED_STATUS;/);
  assert.match(src, /useEffect\(\(\) => \{ onDirty\?\.\(changed\); \}, \[changed, onDirty\]\);/);
});

test("Gate D: everything the page did before is still in it", () => {
  const src = read(PAGE);
  const intake = read("src/pages/forge/ForgeIntakeSetup.tsx");
  const rules = read("src/pages/forge/forgeOrgRules.ts");
  const has = (s, needle, what) => assert.ok(s.includes(needle), `missing: ${what ?? needle}`);
  // Page
  for (const n of [
    'title="Organization setup"', 'subtitle="The details every report and every receipt depends on."',
    'loadingLabel="Loading setup…"', "describeError(err, 'your organization settings')",
    "This organization has not been set up yet. Until the legal name and EIN are entered,",
    "setSaved({ section: which, text: 'Saved.' })", "{saving === which ? 'Saving…' : `Save ${sectionLabel(which).toLowerCase()}`}",
    "disabled={saving !== null || loading}",
    "action={saveButton('legal')}", "action={saveButton('fiscal')}", "action={saveButton('receipt')}",
  ]) has(src, n);
  assert.match(src, /const \{\s*collect_demographics: _demographics, record_service_units: _units, track_funder_reports: _reports,[\s\S]*?\.\.\.details\s*\} = settings;/);
  // Legal identity
  for (const label of ["Legal name", "EIN", "Website", "Street", "City", "State", "ZIP", "Phone", "Email"]) has(src, `label="${label}"`);
  has(src, "Exactly as it appears on your IRS determination letter.");
  has(src, "Employer Identification Number, e.g. 47-0000000.");
  has(src, "problem={einCheck.ok ? undefined : einCheck.message}");
  has(src, "Both the legal name and the EIN are required before an acknowledgement can be issued.");
  has(src, "which === 'legal' ? [checkEin(settings.ein)]", "Save legal identity refuses a bad EIN");
  has(rules, "An EIN is nine digits, written like 12-3456789. Check the number on your IRS letter, then save again.");
  // What your forms ask
  has(src, '<Card title="What your forms ask">');
  has(src, "Only an administrator can change these. If one needs changing, ask an administrator in your organization.");
  has(src, "{sw.label}{busy === sw.key ? ': saving…' : ''}");
  has(src, "publishOrgFeatures(tenantId, r.data as unknown as Record<string, unknown>)");
  has(src, "describeError(err, 'this setting')");
  // Yearly assistance limit
  for (const n of [
    '<Card title="Yearly assistance limit">',
    "Only an administrator can change this. If it needs changing, ask an administrator in your organization.",
    "Warn when assistance goes past a yearly limit", 'label="Limit per client"', 'hint="Dollars, like 2500.00."',
    "Calendar year (Jan to Dec)", "Fiscal year (set below)", "Assistance awarded", "Payments made",
    "Every award counts, whatever its status.", "{busy ? 'Saving…' : 'Save the limit'}", "disabled={!canChange || busy || !changed}",
    "describeError(err, 'the yearly limit')",
  ]) has(src, n);
  // Fiscal year and time zone
  for (const n of [
    "Fiscal year starts in", "{fyLabel(Number(settings.fiscal_year_start_month ?? 1))}",
    "Every fundraising and financial report groups by this.", "Time zone",
    "settings.time_zone && !TIME_ZONES.some((z) => z.value === settings.time_zone)",
    "Scheduled report emails go out at their hour on this clock.",
  ]) has(src, n);
  // Receipt wording
  for (const n of [
    'label="Signed by"', 'label="Title"', 'label="Receipt number prefix"', 'hint="Numbers run as PREFIX-YEAR-00001."',
    "problem={prefixCheck.ok ? undefined : prefixCheck.message}", "Standard statement", "Appears on every acknowledgement.",
    "which === 'receipt' ? [checkReceiptPrefix(settings.receipt_prefix)]",
  ]) has(src, n);
  has(rules, "Use only letters and numbers in the receipt prefix (for example HHF), then save again.");
  has(rules, "Receipt numbers need a prefix.");
  has(rules, "Keep the receipt prefix to 12 letters or numbers, then save again.");
  // Intake requests and the website form key (its own file, drawn in its panel)
  /* 17 Nov 2026 (the plan ladder): the same panel and the same component; on a plan without Intake the
     section shows the "Not in your plan" card over it (test/forge-plan-ladder.test.mjs). */
  has(src, '{intakeReleased && (\n        <SetupPanel id="intake" active={section}>');
  has(src, ': <ForgeIntakeSetup />}\n        </SetupPanel>');
  for (const n of [
    '<Card title="Intake requests">', "'Turn intake off' : 'Turn intake on'", "Website form key", "{KEY_PURPOSE}",
    "{KEY_SHOWN_ONCE}", "{KEY_REPLACE_WARNING}", "'Replace the key…' : 'Make a key'", ">Copy</Button>",
    "Only an administrator can turn intake on or off.", "Only an administrator can make the key or see whether one exists.",
  ]) has(intake, n);
  // Taking donations
  for (const n of [
    '<Card title="Taking donations">', "'Connected' : 'Not connected'", "Charity rate: {", "<Pill>Test mode</Pill>",
    "You pay per gift", "Our fee", "per gift", "{payment.warning}", "How to get the charity rate",
    "(['not_applied', 'applied', 'approved', 'declined'] as const)", "Mark {s.replace(/_/g, ' ')}",
    "describeError(err, 'the payment account')",
  ]) has(src, n);
  // Financial statements
  for (const n of [
    'title="Financial statements"', 'subject="the financial imports"', "disabled={imports.length === 0}",
    "Contribution income comes from this system.", "No financial data imported yet.",
    ">Period</th>", ">Label</th>", ">Source</th>", ">Lines</th>",
  ]) has(src, n);
});
