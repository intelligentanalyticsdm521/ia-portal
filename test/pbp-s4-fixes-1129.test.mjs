// pbp-s4-fixes-1129.test.mjs - the 29 Nov 2026 12:32Z pre-walk findings D-PBP-S4-*, D-PBP-S5-*, D-PBP-S6-*
// (MASTER_DEFECT_REGISTER): one check per fix, worded as what the owner sees.
//
// Run: node --import ./scripts/test-ts-loader.mjs --test test/pbp-s4-fixes-1129.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { segmentTotal } from "../src/pages/spark/SparkSegmentsPage.tsx";
import { segmentsWithRules } from "../src/pages/spark/SparkAudienceSyncPage.tsx";
import { pipelineTotals } from "../src/pages/spark/SparkPipelinesPage.tsx";
import { pageEntryFor, thisPageMessage } from "../src/lib/askArgusBubble.ts";
import { tourCardWords } from "../src/lib/tourWords.ts";
import { TOPIC as SPARK_BASICS } from "../src/help/howto/spark-basics.ts";
import { TOPIC as ARGUS_BASICS } from "../src/help/howto/argus-basics.ts";
import { TOPIC as CONTACTS } from "../src/help/howto/contacts-companies.ts";
import { TOPIC as LEADS } from "../src/help/howto/first-lead-run.ts";
import { TOPIC as PHONE } from "../src/help/howto/what-reaches-your-phone.ts";
import { TOPIC as ARION } from "../src/help/howto/arion-basics.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const index = JSON.parse(read("src/help/helpIndex.json"));
const textOf = (topic) => JSON.stringify(topic.sections);
const section = (topic, heading) => topic.sections.find((s) => s.heading === heading);

test("D-PBP-S4-SEGMENTS: Total contacts in segments counts each person once, never the segments added up", () => {
  const six = Array.from({ length: 6 }, () => ({ contact_count: 158 }));
  assert.equal(segmentTotal(158, six), "158", "six segments of everyone are 158 people, not 948");
  assert.equal(segmentTotal(undefined, six), "-", "an API without the count shows a dash, never a sum");
  assert.equal(segmentTotal(null, []), "0");
  const src = read("src/pages/spark/SparkSegmentsPage.tsx");
  assert.ok(!/segments\.reduce\(\(s, x\) => s \+ \(x\.contact_count/.test(src), "the old sum is gone");
});

test("D-PBP-S4-AUDSYNC: a segment with no rules is not a second 'All contacts' row", () => {
  const segs = [
    { id: 6, name: "All contacts", filters: '{"match":"all","rules":[]}' },
    { id: 1, name: "Active customers", filters: '{"match":"all","rules":[{"field":"stage","op":"in","value":["active_customer"]}]}' },
    { id: 9, name: "Hot Leads", filters: { all: [{ tag: "hot" }] } },
    { id: 10, name: "Empty legacy", filters: { all: [], any: [] } },
    { id: 11, name: "Nothing saved", filters: null },
  ];
  assert.deepEqual(segmentsWithRules(segs).map((s) => s.id), [1, 9]);
  assert.match(read("src/pages/spark/SparkAudienceSyncPage.tsx"), /segmentsWithRules\(segments\)\.map/);
});

test("D-PBP-S4-DEALS-WINRATE: Pipelines' Won and Lost are the deals' own status, not the Won stage's open deals", () => {
  const stages = [{ id: 1, is_won: false, is_lost: false }, { id: 2, is_won: false, is_lost: false }, { id: 3, is_won: true, is_lost: false }];
  const funnel = [
    { stage_id: 1, stage_name: "Lead", sort_order: 0, deal_count: 13, total_value: 13206.09 },
    { stage_id: 2, stage_name: "Proposal", sort_order: 1, deal_count: 1, total_value: 554.58 },
    { stage_id: 3, stage_name: "Won", sort_order: 2, deal_count: 0, total_value: 0 },
  ];
  const t = pipelineTotals(funnel, stages, { won_count: 15, lost_count: 1 });
  assert.deepEqual([t.openCount, t.wonCount, t.lostCount], [14, 15, 1], "the DEV Summit pipeline: 14 open, 15 won, 1 lost (Deals: 94%)");
  assert.equal(Math.round(t.openValue), 13761);
  assert.deepEqual([pipelineTotals(funnel, stages, null).wonCount, pipelineTotals(funnel, stages, null).lostCount], [0, 0]);
  // The Strategic Business Plan's SPARK headline is the same number by the same name (LUMEN sheet.js metric "Win rate").
  assert.ok(read("src/lib/reportLayout.ts").includes('{ label: "Win rate", key: "spark.close_rate" }'));
});

test("D-PBP-S5-PAGES-PHONE: Website > Pages on a phone is the base structure's DataTable cards with What to fix and Edit on each card", () => {
  const src = read("src/arion/sites/PlatformPages.tsx");
  assert.match(src, /import \{ DataTable, type Column \} from '..\/..\/components\/oliver\/ui\/DataTable'/);
  assert.match(src, /if \(isPhone\) \{/);
  const phone = src.slice(src.indexOf("if (isPhone) {"), src.indexOf("<div className=\"wpp-scroll\">"));
  // 9 Dec 2026 (pages draft/publish, M4; Brandon: "It should always just have edit | view/publish"): the card's foot is the
  // two actions, Edit and View or Publish, side by side; What to fix moved into the SEO line.
  assert.match(phone, /\{ key: 'actions', header: 'Actions', phone: 'full', render: actions \}/, "both actions sit in the card's full-width foot");
  assert.match(phone, /<span>\{seoBadge\(r\)\}\{fixButton\(r\)\}<\/span>/, "What to fix is on each card");
  assert.match(phone, /data-tour=\{r\.path === rows\[0\]\.path \? 'pages-first-page'/, "the Tour's first-page mark is on the phone card too");
  assert.match(src, /data-testid="platform-page-edit" data-tour=\{r\.path === first \? 'pages-row-edit' : undefined\}/);
});

test("D-PBP-S4-LEADSOURCES-PHONE: the WE HOST THIS pill wraps under a long name instead of being cut off", () => {
  const src = read("src/pages/spark/SparkLeadSourcesPage.tsx");
  const at = src.indexOf("We host this");
  const around = src.slice(at - 700, at);
  assert.match(around, /flex min-w-0 flex-wrap items-center/, "the name row can wrap");
  assert.match(around, /<span className="min-w-0 max-w-full truncate">\{name\}<\/span>/, "only the name shortens");
  assert.match(around, /shrink-0 whitespace-nowrap rounded-full/, "the pill keeps its own width");
  assert.ok(!/<div className="truncate text-sm font-medium text-slate-900">\s*\{name\}/.test(src), "the pill is no longer inside a truncating line");
});

test("D-PBP-S6-ASKIDA-ALLSETTINGS: the tabbed page, its link and Ask IDA all say Full settings; the hub says All settings", () => {
  assert.match(read("src/pages/settings/TenantSettings.tsx"), /<h1 className="text-2xl font-semibold">Full settings<\/h1>/);
  const hub = read("src/pages/settings/SettingsRoutes.tsx");
  assert.match(hub, /<h1 className="text-2xl font-semibold">All settings<\/h1>/);
  assert.match(hub, /Open Full settings/);
  const full = pageEntryFor("/app/settings/all", index);
  assert.equal(full?.name, "Full settings");
  assert.match(thisPageMessage(full, index).text, /^You're on Full settings\./);
  assert.equal(pageEntryFor("/app/settings", index)?.name, "All settings");
  assert.equal(pageEntryFor("/app/settings/edit", index)?.name, "All settings");
  assert.ok(!/Organization Settings/.test(read("src/pages/oliver/InvoiceCreateForm.tsx")), "no message sends owners to a title that is gone");
});

test("D-PBP-S4-SPARKSET: no How To sends an owner to a SPARK settings page that has no menu row", () => {
  const hidden = ["API Keys", "Business Secrets", "Quiet Hours", "Tracking Pixels", "Calendar Sync", "Config Backup"];
  const subnav = read("src/components/SubNav.tsx");
  for (const name of hidden) assert.match(subnav, new RegExp(`label: "${name}"`), `${name} is still in the menu code, hidden by its catalog switch`);
  for (const topic of [SPARK_BASICS, ARGUS_BASICS, PHONE, ARION]) {
    const t = textOf(topic);
    for (const name of hidden) {
      assert.ok(!new RegExp(`Open Settings \\(the gear\\) → SPARK → ${name}`).test(t), `${topic.id}: no "Open ... → ${name}" step`);
      assert.ok(!new RegExp(`(in|is|Set them in) Settings \\(the gear\\) → SPARK → ${name}`).test(t), `${topic.id}: no sentence placing something on ${name}`);
    }
    assert.ok(!/The next steps are for a business whose menu does show it/.test(t), `${topic.id}: no steps for a page nobody can open`);
  }
  const quiet = section(SPARK_BASICS, "Steps: set quiet hours so texts do not go out at night");
  assert.match(quiet.steps[0], /^Open Account menu \(top right\) → All settings → Phone & texting\.$/);
  assert.match(section(ARGUS_BASICS, "Steps: make an API key").steps.join(" "), /not offered[\s\S]*Automations & Integrations → Connections → Webhooks/);
  for (const h of ["Steps: keep a secret for an integration (Business Secrets)", "Steps: put visitor tracking on your website (Tracking Pixels)", "Steps: share your content calendar or bring in an outside calendar (Calendar Sync)", "Steps: back up your SPARK setup, or put one back (Config Backup)"]) {
    assert.match(section(SPARK_BASICS, h).steps[0], /is not offered to businesses today\.$/, h);
  }
});

test("D-PBP-S4-CONTACTS-DOC / LEADINBOX-DOC / LISTS-DOC: the How Tos and Tours name every header button", () => {
  const what = section(CONTACTS, "What they are").text.join(" ");
  for (const b of ["List", "Kanban", "Companies", "Export", "Import", "Tags", "Bulk add", "New contact"]) assert.ok(what.includes(b), `Contacts names ${b}`);
  const lead = section(LEADS, "What it is").text.join(" ");
  for (const b of ["Conversations", "Lead settings", "New B2B Lead Run", "Lead Use Terms", "Export"]) assert.ok(lead.includes(b), `Lead Inbox names ${b}`);
  assert.match(section(CONTACTS, "Steps: make a list of contacts, or delete one").steps.join(" "), /click Send on the list's row/);

  const tours = read("src/journeys/content/sparkPages.ts");
  const pages = {
    "contact-export": "src/pages/spark/SparkContactsPage.tsx",
    "contact-tags": "src/pages/spark/SparkContactsPage.tsx",
    "contact-bulk-add": "src/pages/spark/SparkContactsPage.tsx",
    "lead-conversations": "src/pages/spark/SparkLeadInboxPage.tsx",
    "lead-export": "src/pages/spark/SparkLeadInboxPage.tsx",
    "lead-use-terms": "src/components/spark/LeadGenTermsLink.tsx",
    "list-row-send": "src/pages/spark/SparkListsPage.tsx",
  };
  for (const [hook, file] of Object.entries(pages)) {
    assert.ok(read(file).includes(`data-tour="${hook}"`), `${hook} is on the screen (${file})`);
    if (hook !== "lead-export") assert.ok(new RegExp(`data-tour=["']${hook}["']`).test(tours), `a Tour stop lights ${hook}`);
  }
  assert.match(tours, /title: "Export, Tags and Bulk add"/);
  assert.match(tours, /title: "Conversations and Lead Use Terms"/);
  assert.match(tours, /title: "Send on a list's row"/);
  // The row's Send shows on hover only; the stop that lights it shows every row's buttons (re-click 29 Nov 2026).
  const lists = read("src/pages/spark/SparkListsPage.tsx");
  assert.match(lists, /window\.addEventListener\(TOUR_STOP_EVENT, onStop\)/);
  assert.match(lists, /<div className=\{sendLit \? "spark-row-actions-shown" : undefined\}/);
  assert.match(read("src/styles/index.css"), /\.spark-row-actions-shown \.spark-table-row-actions \{ opacity: 1; \}/);
  assert.match(tours, /Export downloads the leads you see as a spreadsheet\./);
  // Every stop the S4 change wrote or grew fits a Tour card whole (tourCardWords cuts past TOUR_CARD_WORDS).
  for (const title of ["Export, Tags and Bulk add", "Conversations and Lead Use Terms", "Send on a list's row", "Hot, Warm, Cold, and Filters"]) {
    const at = tours.indexOf(`title: "${title}"`);
    const body = /body:\s*"((?:[^"\\]|\\.)*)"/.exec(tours.slice(at))[1];
    assert.equal(tourCardWords(body), body, `${title}: the whole body shows on the card`);
  }
});
