// HESTIA - Add hours > One day | Several days (13 Nov 2026).
//
// Brandon's F1 question: "should we allow for multiple days to be worked so
// they can do multiple entries at 1 time". Approved mockup (passed 13 Nov):
// knowledge-base/walks/MOCKUP_HESTIA_FIXES_2026-11-13.html, tab 3.
//
// WHAT IS PINNED
//   rules     From/To + the ticked weekdays fill one row per day (Mon-Fri by
//             default); each row is held to one entry's rules (more than 0, at
//             most 24, not in the future) and a refusal names the day; at most
//             31 days; the line and the button say N days / N entries
//   wiring    the volunteer's Hours tab marks Add hours severalDays; the record
//             modal opens ForgeAddHours for it and EntityForm for every other
//             tab; One day IS EntityForm with the same cfg, initial and save
//             (Gate D: nothing it did is dropped); Several days posts once to
//             /forge/volunteer_hours/batch
//
// MUTATION-TESTED: the "more than 24" check removed from checkDays -> red
//   ("every row is held to one entry's rules").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  DEFAULT_WEEKDAYS, HOURS_BATCH_MAX_DAYS, checkDays, createLabel, dayLabel, daysLine, defaultRange, fillDays, savedLine,
} from "../src/pages/forge/forgeHoursDays.ts";

const read = (p) => readFileSync(path.resolve(p), "utf8");

test("From and To with Mon-Fri ticked fill one row per weekday, each with the hours each day", () => {
  assert.deepEqual(DEFAULT_WEEKDAYS, [true, true, true, true, true, false, false]);
  // Sat Nov 14 2026 .. Sun Nov 22 2026: the weekdays are Mon 16 .. Fri 20.
  const r = fillDays("2026-11-14", "2026-11-22", DEFAULT_WEEKDAYS, "3");
  assert.equal(r.ok, true);
  assert.deepEqual(r.rows.map((x) => x.worked_on), ["2026-11-16", "2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20"]);
  assert.ok(r.rows.every((x) => x.hours === "3"));
  assert.equal(dayLabel("2026-11-16"), "Mon, Nov 16");
  const sat = fillDays("2026-11-14", "2026-11-15", [false, false, false, false, false, true, false], "2");
  assert.deepEqual(sat.rows.map((x) => x.worked_on), ["2026-11-14"]);
});

test("filling refuses in words: no dates, From after To, no day ticked, no day matching, more than 31 days", () => {
  assert.equal(fillDays("", "2026-11-20", DEFAULT_WEEKDAYS, "3").message, "Pick a From and a To date, then fill the days.");
  assert.equal(fillDays("2026-11-20", "2026-11-16", DEFAULT_WEEKDAYS, "3").message, "From is after To. Swap the two dates, then fill the days again.");
  assert.equal(fillDays("2026-11-16", "2026-11-20", Array(7).fill(false), "3").message, "Tick at least one day of the week, then fill the days again.");
  assert.match(fillDays("2026-11-14", "2026-11-15", DEFAULT_WEEKDAYS, "3").message, /^None of the days from Sat, Nov 14 to Sun, Nov 15 falls on a day ticked\./);
  assert.equal(HOURS_BATCH_MAX_DAYS, 31);
  const all = Array(7).fill(true);
  assert.equal(fillDays("2026-01-01", "2026-01-31", all, "1").rows.length, 31, "31 days is allowed");
  assert.match(fillDays("2026-01-01", "2026-02-01", all, "1").message, /^That is more than 31 days\. One save can hold at most 31 days/);
});

test("every row is held to one entry's rules, and the refusal names the day", () => {
  const today = "2026-11-20";
  const rows = (h, d = "2026-11-18") => [{ worked_on: "2026-11-16", hours: "3" }, { worked_on: d, hours: h }];
  assert.equal(checkDays(rows("2.5"), today), null);
  assert.deepEqual(checkDays(rows("24.5"), today), {
    index: 1,
    message: "Wed, Nov 18: One entry can hold at most 24 hours, the hours in a day. Split longer work into one entry per day, then save again.",
  });
  assert.equal(checkDays(rows("24"), today), null, "24 is one day's hours");
  assert.equal(checkDays(rows("0"), today).message, "Wed, Nov 18: Hours must be more than 0. Type how long the volunteer worked, then save again.");
  assert.equal(checkDays(rows(""), today).message, "Wed, Nov 18: Type the hours, or remove the day, then save again.");
  assert.equal(checkDays(rows("3", "2026-11-21"), today).message,
    "Sat, Nov 21: The date worked is in the future. Record hours once they have been given, then save again.");
  assert.equal(checkDays([], today).index, -1);
  const many = Array.from({ length: 32 }, (_, i) => ({ worked_on: `2026-10-${String(i % 28 + 1).padStart(2, "0")}`, hours: "1" }));
  assert.match(checkDays(many, today).message, /^That is 32 days\. One save can hold at most 31 days/);
});

test("the line and the button say how many days and entries, as the mockup does", () => {
  const rows = [["2026-11-16", "3"], ["2026-11-17", "3"], ["2026-11-18", "2.5"], ["2026-11-19", "3"], ["2026-11-20", "3"]]
    .map(([worked_on, hours]) => ({ worked_on, hours }));
  assert.equal(daysLine(rows, "Ada Fernsby"),
    "5 days, 14.5 hours. Each day is its own entry (at most 24 hours a day), so Ada's total, the Overview tile and the reports work as today.");
  assert.equal(createLabel(5), "Create 5 Hours entries");
  assert.equal(createLabel(1), "Create 1 Hours entry");
  assert.equal(savedLine(5), "5 Hours entries saved.");
  assert.deepEqual(defaultRange("2026-11-13"), { from: "2026-11-07", to: "2026-11-13" });
});

test("wiring: Add hours offers One day | Several days; One day is the unchanged form; Several days posts once", () => {
  const cfg = read("src/pages/forge/forgeConfig.ts");
  assert.match(cfg, /addLabel: 'Add hours',\s*newDefaults: \(\) => \(\{ worked_on: todayIso\(\) \}\), summarize: \(rows\) => hoursSummary\(rows\), release: 'people',\s*feature: 'volunteer_hours', severalDays: true,/);
  const modal = read("src/pages/forge/ForgeRecordModal.tsx");
  assert.match(modal, /creating && relatedDefs\.find\(\(d\) => d\.entity === creating\.entity\)\?\.severalDays && \(\s*<ForgeAddHours/);
  assert.match(modal, /creating && !relatedDefs\.find\(\(d\) => d\.entity === creating\.entity\)\?\.severalDays && \(\s*<EntityForm/,
    "every other tab's add button still opens the record's own form");
  assert.match(modal, /onSaveOne=\{createChild\}/, "One day saves exactly as Add hours did");
  const add = read("src/pages/forge/ForgeAddHours.tsx");
  assert.match(add, /\{btn\('one', 'One day'\)\}/);
  assert.match(add, /\{btn\('several', 'Several days'\)\}/);
  assert.match(add, /if \(mode === 'one'\) \{\s*return \(\s*<EntityForm\s+key="new-volunteer_hours"\s+cfg=\{cfg\}\s+row=\{null\}\s+initial=\{initial\}\s+lookups=\{lookups\}/);
  for (const words of ["From", "To", "Hours each day", "Kind of activity", "Fill the days", "Remove", ">Day<", ">Hours<"]) {
    assert.ok(add.includes(words), `Several days shows ${words}`);
  }
  assert.match(add, /createVolunteerHoursBatch\(p, \{/);
  const api = read("src/lib/forgeApi.ts");
  assert.match(api, /'\/forge\/volunteer_hours\/batch', \{ method: 'POST', body \}/);
  const form = read("src/pages/forge/ForgeEntityPage.tsx");
  assert.match(form, /title=\{title \?\? \(row \? `Edit \$\{cfg\.singular\}` : `New \$\{cfg\.singular\}`\)\}/, "every other form keeps its heading");
});
