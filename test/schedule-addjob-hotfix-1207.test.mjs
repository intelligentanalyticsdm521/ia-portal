// Hotfix 7 Dec 2026, from Brandon's money-loop walk and the Codex tester:
//
// D-CODEX-SCHEDULE-ADDJOB-CREATES-EARLY: Jobs > Schedule > a day > a free time >
//   Add job > "Continue: open new job form" saved a job titled "Job: <date>" the
//   moment Continue was pressed, before it had a name, and a "New quote" pick
//   still made a job. Continue now opens the customer window at the panel that
//   was picked (New job with the time filled in, or New quote); nothing is saved
//   until Create.
// D-CODEX-NEWJOB-THIS-CUSTOMER: the New job form (and New quote / invoice /
//   subscription) said "This customer" instead of the customer just picked.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const DAY = src("src/components/oliver/DaySchedulePanel.tsx");
const PANELS = src("src/components/oliver/customer/CreatePanels.tsx");
const MODAL = src("src/components/oliver/customer/CustomerModal.tsx");

test("Add job from a free time saves nothing on Continue", () => {
  assert.doesNotMatch(DAY, /post\(\s*["'`]\/jobs/, "the day panel must not create a job itself");
  assert.doesNotMatch(DAY, /Job: \$\{/, "no placeholder 'Job: <date>' title");
  assert.match(DAY, /onResolved=\{\(r\) => openCreate\(booking, r\)\}/, "Continue hands the launcher's answer on, kind included");
});

test("Continue opens the customer window at the panel that was picked", () => {
  assert.match(DAY, /<CustomerModal[\s\S]*initialCreating=\{pending\.kind\}/, "New job or New quote, as picked");
  assert.match(DAY, /initialSection=\{pending\.kind === "quote" \? "quotes" : "jobs"\}/);
  assert.match(DAY, /prefill: r\.kind === "job"/, "only a job takes the time");
  assert.match(DAY, /scheduled_start: localInputValue\(slot\.startUtc\), scheduled_end: localInputValue\(slot\.endUtc\)/,
    "the time picked on the day lands in New job's start and end");
});

test("the time handed to New job is the local wall clock the boxes read", () => {
  const fn = DAY.match(/export function localInputValue\(iso: string\): string \{([\s\S]*?)\n\}/);
  assert.ok(fn, "localInputValue is defined");
  // eslint-disable-next-line no-new-func
  const localInputValue = new Function("iso", fn[1].replace(/: number/g, ""));
  const d = new Date(2026, 11, 9, 9, 30);
  assert.equal(localInputValue(d.toISOString()), "2026-12-09T09:30");
});

test("closing the window with nothing saved leaves the day open; after a save it closes and reloads", () => {
  assert.match(DAY, /onChanged=\{\(\) => \{ madeSomething\.current = true;/);
  assert.match(DAY, /if \(saved\) onDone\(\)/);
});

test("every create panel names the picked customer, never 'This customer' when the name is known", () => {
  const where = PANELS.match(/<WhereFor subject=\{subject\} /g) || [];
  const named = PANELS.match(/<WhereFor subject=\{subject\} customerName=\{customerName\} /g) || [];
  assert.equal(where.length, 4, "four create panels");
  assert.equal(named.length, 4, "each passes the customer's name to the Where card");
  for (const p of ["JobCreatePanel", "QuoteCreatePanel", "InvoiceCreatePanel", "SubscriptionCreatePanel"]) {
    // The quote panel also carries a key first (it remounts when a location is added, review/1117 8 Dec 2026).
    const re = new RegExp(`<${p}\\s+(?:key=\\{\`[^\`]*\`\\}\\s+)?customerName=\\{detail \\? contactName\\(detail, viewAs\\) : undefined\\}`);
    assert.match(MODAL, re, `${p} gets the customer's name from the customer window`);
  }
});

test("a window asked to open at New quote (or any section) opens there, not at the tab remembered for that customer", () => {
  assert.match(MODAL, /const asked = !!\(initialCreating \|\| initialSection\);/);
  assert.match(MODAL, /const stored = !asked && typeof window/, "the remembered tab is read only when nothing was asked for");
});
