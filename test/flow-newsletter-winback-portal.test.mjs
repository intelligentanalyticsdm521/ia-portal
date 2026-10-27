// The newsletter and win-back steps, the Portal's part (SCOPE_NEWSLETTER_AND_WINBACK_2026-10-27):
//   R  the On a schedule start's Repeat (Weekly / Daily / Monthly on the
//      [first..last] [weekday] / Monthly on day [1-28]) shows the fields each
//      Repeat needs, reads "Weekly" when nothing was picked (the catalog's
//      default), and the Trigger card says it in words;
//   S  a card line for Send the latest newsletter, In a lifecycle status for at
//      least, Give a coupon, in the catalog's own words ("Customer");
//   C  signup: the server's sentence about the promo code (expired / used /
//      not valid) is shown under the promo code field.
//
// MUTATIONS RUN (edit -> node --test this file -> restore; each RED):
//   M1 parseForm: drop the default copy                         -> R "Weekly when nothing was picked" RED
//   M2 scheduleWords: monthly_weekday read as weekly            -> R "the Trigger card" RED
//   M3 signupCheckout j: drop the field on the error            -> C "the field it is about" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseForm, visibleFields, missingRequired, fieldProblems, scheduleWords, triggerWords, stepSummary, optionLabel, valueWords } from "../src/lib/flowDefinition.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

// The rows as platform-api's catalog sends them (lib/flows/catalogSeed.js SCHEDULE_FIELDS, catalogNewsletter.js).
const day = (repeat) => ({ key: "weekday", label: "Day", type: "weekday", when: { repeat }, required_when_shown: true });
const SCHEDULE_FORM = JSON.stringify([
  { key: "repeat", label: "Repeat", type: "select", default: "weekly", options: [{ value: "weekly", label: "Weekly" }, { value: "daily", label: "Daily" }, { value: "monthly_weekday", label: "Monthly on a weekday (for example the last Thursday)" }, { value: "monthly_day", label: "Monthly on a day of the month" }] },
  day(""), day("weekly"),
  { key: "nth", label: "On the", type: "select", when: { repeat: "monthly_weekday" }, required_when_shown: true, options: [{ value: "1", label: "First" }, { value: "2", label: "Second" }, { value: "3", label: "Third" }, { value: "4", label: "Fourth" }, { value: "last", label: "Last" }] },
  day("monthly_weekday"),
  { key: "day_of_month", label: "Day of the month (1 to 28)", type: "number", min: 1, max: 28, when: { repeat: "monthly_day" }, required_when_shown: true },
  { key: "time", label: "Time", type: "time", required: true },
  { key: "rule", label: "Who enters", type: "select", required: true, options: [{ value: "on_list", label: "People on a list" }, { value: "stage_for_days", label: "People in a lifecycle status for at least a number of days" }, { value: "just_business", label: "Just your business, once each time (for steps like Send the latest newsletter)" }] },
  { key: "stage", label: "Lifecycle status", type: "select", when: { rule: "stage_for_days" }, required_when_shown: true, options: [{ value: "active_customer", label: "Customer" }, { value: "past_customer", label: "Past customer" }] },
  { key: "days", label: "For at least how many days", type: "days", min: 1, max: 3650, when: { rule: "stage_for_days" }, required_when_shown: true },
  { key: "not_list_id", label: "Not on this list (leave empty for anyone)", type: "list", when: { rule: "stage_for_days" } },
]);
const form = parseForm(SCHEDULE_FORM);
const keysShown = (cfg) => visibleFields(form, cfg).map((f) => f.key);
const SCHEDULE = { step_key: "spark.start_schedule", connector_key: "spark", kind: "start", display_name: "On a schedule", description: "", form, outcomes: [], feature_key: null, allowed: true, needs: null, category: "trigger" };

/* ── R ─────────────────────────────────────────────────────────────────── */

test("R: Repeat reads Weekly when nothing was picked (the catalog's default), and each Repeat shows its own fields", () => {
  assert.equal(form.find((f) => f.key === "repeat").default, "weekly");
  assert.deepEqual(keysShown({ rule: "on_list" }), ["repeat", "weekday", "time", "rule"], "an old start (no Repeat): the day and the time");
  assert.deepEqual(keysShown({ repeat: "weekly", rule: "on_list" }), ["repeat", "weekday", "time", "rule"]);
  assert.deepEqual(keysShown({ repeat: "daily", rule: "on_list" }), ["repeat", "time", "rule"]);
  assert.deepEqual(keysShown({ repeat: "monthly_weekday", rule: "on_list" }), ["repeat", "nth", "weekday", "time", "rule"], "Monthly on the [first] [Thursday]");
  assert.deepEqual(keysShown({ repeat: "monthly_day", rule: "on_list" }), ["repeat", "day_of_month", "time", "rule"]);
  assert.deepEqual(keysShown({ repeat: "daily", rule: "stage_for_days" }), ["repeat", "time", "rule", "stage", "days", "not_list_id"]);
  assert.deepEqual(missingRequired(form, { repeat: "monthly_weekday", weekday: 4, time: "10:00", rule: "on_list" }), ["On the"]);
  assert.deepEqual(missingRequired(form, { repeat: "daily", time: "10:00", rule: "stage_for_days" }), ["Lifecycle status", "For at least how many days"]);
  assert.deepEqual(fieldProblems(form, { repeat: "monthly_day", day_of_month: 30, time: "10:00", rule: "on_list" }), ["Day of the month (1 to 28): pick a number from 1 to 28."]);
});

test("R: the Trigger card says the Repeat in words", () => {
  assert.equal(scheduleWords({ weekday: 2, time: "09:00" }), "Every Tuesday at 9:00 AM");
  assert.equal(scheduleWords({ repeat: "daily", time: "09:00" }), "Every day at 9:00 AM");
  assert.equal(scheduleWords({ repeat: "monthly_weekday", nth: "last", weekday: 4, time: "10:00" }), "Monthly on the last Thursday at 10:00 AM");
  assert.equal(scheduleWords({ repeat: "monthly_weekday", nth: "1", weekday: 2, time: "10:00" }), "Monthly on the first Tuesday at 10:00 AM");
  assert.equal(scheduleWords({ repeat: "monthly_day", day_of_month: 15, time: "10:00" }), "Monthly on day 15 at 10:00 AM");
  assert.equal(scheduleWords({ repeat: "monthly_weekday", weekday: 4, time: "10:00" }), "Monthly on the (pick which) Thursday at 10:00 AM");
  assert.equal(triggerWords(SCHEDULE, { repeat: "monthly_weekday", nth: "last", weekday: 4, time: "10:00", rule: "just_business" }), "When this runs: monthly on the last Thursday at 10:00 AM");
  assert.equal(stepSummary(SCHEDULE, { weekday: 1, time: "09:00" }), "Every Monday at 9:00 AM", "a start saved before Repeat reads as it did");
  assert.equal(valueWords("just_business"), "Just your business, once each time");
  assert.equal(valueWords("stage_for_days"), "People in a lifecycle status for at least a number of days");
});

test("R: the builder's select shows the default choice picked, with no empty choice beside it", () => {
  const src = read("src/components/flows/FlowBuilderModal.tsx");
  assert.match(src, /const hasDefault = !!field\.default && \(field\.options \|\| \[\]\)\.some\(\(o\) => o\.value === field\.default\);/);
  assert.match(src, /value=\{value \|\| \(hasDefault \? field\.default : ""\)\}/);
  assert.match(src, /\{!hasDefault && <option value="">Pick one<\/option>\}/);
});

/* ── S ─────────────────────────────────────────────────────────────────── */

test("S: a card line for each new step, in the catalog's own words", () => {
  const nl = { step_key: "spark.send_newsletter", kind: "action", display_name: "Send the latest newsletter", form: parseForm(JSON.stringify([{ key: "list_id", label: "Send it to", type: "list", required: true }])) };
  assert.equal(stepSummary(nl, { list_id: 4 }, { list: (id) => (Number(id) === 4 ? "Newsletter" : null) }), "Sends your newest newsletter to Newsletter, once per issue");
  assert.equal(stepSummary(nl, {}), "Pick the list");
  const sd = { step_key: "spark.split_stage_days", kind: "split", display_name: "In a lifecycle status for at least", form: parseForm(JSON.stringify([{ key: "stage", label: "Lifecycle status", type: "select", options: [{ value: "active_customer", label: "Customer" }] }, { key: "days", label: "Days", type: "days" }])) };
  assert.equal(stepSummary(sd, { stage: "active_customer", days: 30 }), "In Customer for at least 30 days?");
  assert.equal(optionLabel(sd, "stage", "past_customer"), "Past customer", "a value the row does not list: its words");
  const gc = { step_key: "oliver.give_coupon", kind: "action", display_name: "Give a coupon", form: [] };
  assert.equal(stepSummary(gc, { percent_off: 20, days: 14 }), "20% off the first month, one use, good for 14 days");
});

/* ── C ─────────────────────────────────────────────────────────────────── */

test("C: signup shows the server's sentence about the promo code under the field it is about", async () => {
  // The client (import.meta.env is Vite's, so its source is read here): the error carries the field and the code.
  const client = read("src/lib/signupCheckout.ts");
  assert.match(client, /if \(!res\.ok\) throw Object\.assign\(new Error\(body\?\.message \|\| body\?\.error \|\| `HTTP \$\{res\.status\}`\), \{ code: body\?\.error \?\? null, field: body\?\.failed_field \?\? null \}\);/);
  const page = read("src/pages/signup/SignupPage.tsx");
  assert.match(page, /if \(err\.field === 'coupon_code'\) \{ setCouponError\(err\.message\); setShowCoupon\(true\); \}/);
  assert.match(page, /\{showCoupon && couponError && <p className="text-sm text-red-600" data-signup-coupon-error role="alert">\{couponError\}<\/p>\}/);
  assert.match(page, /onChange=\{\(e\) => \{ setCouponCode\(e\.target\.value\); setCouponError\(null\); \}\}/, "typing again clears it");
});
