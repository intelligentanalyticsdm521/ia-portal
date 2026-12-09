// Codex money-loop r8 (9 Dec 2026, schedule-a-job): New job's week strip and its location. Each test goes red without its fix.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mainLocationId } from "../src/lib/customerModel.ts";
const src = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const loc = (id, o = {}) => ({ location_id: id, name: id, is_default: false, sort_order: 0, is_archived: false, ...o });

test("1. the main location: the only one, the flagged default, else the first by sort order; never an archived one", () => {
  assert.equal(mainLocationId([loc("only")]), "only");
  assert.equal(mainLocationId([loc("a", { sort_order: 2 }), loc("b", { is_default: true, sort_order: 3 })]), "b");
  assert.equal(mainLocationId([loc("a", { sort_order: 2 }), loc("b", { sort_order: 1 }), loc("c", { sort_order: 3 })]), "b");
  assert.equal(mainLocationId([loc("old", { is_archived: true }), loc("new", { sort_order: 5 })]), "new");
  assert.equal(mainLocationId([]), null);
});

test("2. New job's week is a one-row strip of 7 days (day, open count), one tap to change the date, Create job stays in the sticky footer", () => {
  const p = src("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(p, /data-slot-picker-week-strip/);
  assert.match(p, /grid-cols-7/);
  assert.match(p, /data-slot-picker-strip-day=\{ymd\(d\)\}/);
  assert.match(p, /\{!compact && <SchedulingCalendar/);
  assert.match(p, /function pickStripDay\(d: Date\)/);
  assert.match(p, /onClick=\{\(\) => pickStripDay\(d\)\}/);
  assert.match(p, /aria-label="Previous week"[\s\S]{0,200}cal\.step\(-1\)/);
  const c = src("src/components/oliver/customer/CreatePanels.tsx");
  assert.match(c, /data-new-job-footer style=\{\{ position: "sticky", bottom: 0/);
});

test("3. the customer's location is one line with chips, the main one already chosen; the picker's own choice rides into the form", () => {
  const c = src("src/components/oliver/customer/CreatePanels.tsx");
  assert.match(c, /<JobWhere subject=\{subject\}/);
  assert.match(c, /data-job-where-chip=\{on \? "on" : "off"\}/);
  assert.match(c, /data-job-where-one/);
  assert.match(c, /const main = mainLocationId\(locs\)/);
  assert.match(c, /useState<string\[\]>\(prefillJob\?\.service_address_id \? \[prefillJob\.service_address_id\] : \[\]\)/);
  assert.match(src("src/components/oliver/customer/NewEntityLauncher.tsx"), /scope="oliver"\s+preselectMain/);
  assert.match(src("src/components/customers/CustomerLocationPicker.tsx"), /preselectMain \? mainLocationId\(locations\) : defaultLocationId\(locations\)/);
  assert.match(src("src/pages/oliver/OliverJobBoardPage.tsx"), /service_address_id: pendingNew\.locationId/);
  assert.match(src("src/components/oliver/customer/CalendarModal.tsx"), /service_address_id: prefillLocationId/);
  assert.match(src("src/components/oliver/DaySchedulePanel.tsx"), /service_address_id: r\.locationId/);
});
