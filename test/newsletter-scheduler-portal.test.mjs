// Newsletter Studio's scheduler and settings, as Brandon approved them on
// 28 Oct 2026 (knowledge-base scopes-and-research/SCOPE_NEWSLETTER_SCHEDULER_2026-10-28.md:
// "Otherwise everything is approved"). The words are pure functions
// (src/lib/newsletterSchedule.ts); the screens are checked against the scope's
// lines. LUMEN runs the schedule (its own tests).
// MUTATION-TESTED: scheduleSummary's nth-weekday words reordered -> "the
// header's Schedule summary"; goesOutWords without " · on site" -> "Goes out";
// the newsletter bar's order swapped back -> "the builder's top bar".
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const lib = await import("../src/lib/newsletterSchedule.ts");

const base = { schedule_mode: "none", weekday: 4, monthly_kind: "nth_weekday", month_week: "last", month_day: 1, custom_days: [] };

test("the header's Schedule summary", () => {
  assert.equal(lib.scheduleSummary(null), "none");
  assert.equal(lib.scheduleSummary(base), "none");
  assert.equal(lib.scheduleSummary({ ...base, schedule_mode: "monthly" }), "last Thursday, monthly", "the scope's own example");
  assert.equal(lib.scheduleSummary({ ...base, schedule_mode: "monthly", month_week: "first", weekday: 1 }), "first Monday, monthly");
  assert.equal(lib.scheduleSummary({ ...base, schedule_mode: "monthly", monthly_kind: "day", month_day: 15 }), "day 15, monthly");
  assert.equal(lib.scheduleSummary({ ...base, schedule_mode: "monthly", monthly_kind: "last_day" }), "the last day, monthly");
  assert.equal(lib.scheduleSummary({ ...base, schedule_mode: "weekly" }), "Thursday, weekly");
  assert.equal(lib.scheduleSummary({ ...base, schedule_mode: "biweekly", weekday: 2 }), "Tuesday, every other week");
  assert.equal(lib.scheduleSummary({ ...base, schedule_mode: "custom", custom_days: [15, 1] }), "the 1st and the 15th, monthly");
  assert.equal(lib.scheduleSummary({ ...base, schedule_mode: "custom", custom_days: [1, 22, 13] }), "the 1st, the 13th and the 22nd, monthly");
});

test("Goes out: the slot's website and email times, Not published, or Sent <date> · on site", () => {
  const zone = "America/Chicago";
  assert.equal(lib.goesOutWords({ status: "draft" }, zone), "Not published");
  assert.equal(lib.goesOutWords({ status: "sent", email_sent_at: "2026-10-29T13:31:00Z", published_at: "2026-10-29T13:00:00Z" }, zone), "Sent Oct 29 · on site");
  assert.equal(lib.goesOutWords({ status: "sent", email_sent_at: "2026-10-29T13:31:00Z" }, zone), "Sent Oct 29");
  assert.equal(lib.goesOutWords({ status: "published", goes_out: { web_at: "2026-10-29T13:00:00Z", email_at: "2026-10-29T13:30:00Z" } }, zone), "Thu, Oct 29 · website 8:00 AM · email 8:30 AM");
  assert.equal(lib.goesOutWords({ status: "published", goes_out: { web_at: null, email_at: "2026-11-05T14:30:00Z" } }, zone), "Thu, Nov 5 · email 8:30 AM", "Email only");
  assert.equal(lib.goesOutWords({ status: "published", goes_out: null }, zone), "Send manually", "published, no schedule (an open question)");
});

test("the defaults the windows open on, and the list named Newsletter", () => {
  const d = lib.DEFAULT_NEWSLETTER_SETTINGS;
  assert.equal(d.schedule_mode, "none");
  assert.equal(d.web_category, "Newsletter");
  assert.equal(d.web_tag, "Newsletter");
  assert.deepEqual(d.reminder_hours, [48]);
  assert.equal(lib.MODE_WORDS.none, "None (send manually)");
  assert.deepEqual(Object.values(lib.DELIVERY_WORDS), ["Email only", "Website only", "Both"]);
  assert.equal(lib.isNewsletterList({ name: " Newsletter " }), true);
  assert.equal(lib.isNewsletterList({ name: "Newsletter test" }), false);
  assert.equal(lib.ordinal(11), "11th");
  assert.equal(lib.ordinal(23), "23rd");
});

const page = read("src/pages/spark/SparkNewsletterPage.tsx");
const windows = read("src/design/ui/NewsletterSchedule.tsx");
const builder = read("src/design/ui/DesignBuilder.tsx");

test("the header: one line, Newsletter settings | Schedule: <summary> | + Website post | + New issue", () => {
  const header = page.slice(page.indexOf('data-testid="newsletter-header"'), page.indexOf("stats={"));
  assert.match(page, /<div className="flex flex-nowrap items-center gap-2 whitespace-nowrap" data-testid="newsletter-header">/);
  const order = [">\n            Newsletter settings", "Schedule: {scheduleSummary(settings)}", "<Plus className=\"h-3.5 w-3.5\" /> Website post", "<Plus className=\"h-3.5 w-3.5\" /> New issue"];
  let at = -1;
  for (const label of order) {
    const i = header.indexOf(label.replace(">\n            ", ""));
    assert.ok(i > at, `${label.trim()} is next in the header`);
    at = i;
  }
  for (const gone of ["From a website post", "Automatic sending", "Automatic:"]) assert.ok(!header.includes(gone), `${gone} is gone from the header`);
});

test("the list: #, Title, Status, Goes out, ⋯ — and the removed buttons are gone", () => {
  const headers = [...page.matchAll(/header: "([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(headers, ["#", "Title", "Status", "Goes out"]);
  for (const gone of ["Publish to site", "Mark ready", "Not ready", "Schedule email", "Unschedule", "Create send", "New send", "ReformatForWebModal", "newsletter-cadence", "schedule-send", "schedule-web", '"Saved"', "title=\"Finished and saved, not sent yet"]) {
    assert.ok(!page.includes(gone), `${gone} is gone`);
  }
  assert.match(page, /STATUS_WORDS\[statusOf\(n\)\]/, "Draft / Published / Sent");
});

test("each row's ⋯ menu: Open; Send me a test; (line) Send now; Post to my website now; Back to draft; (line) Delete (red)", () => {
  const menu = page.slice(page.indexOf('role="menu"'), page.indexOf("/* The older builder") > 0 ? page.indexOf("{/* The older builder") : undefined);
  const items = [...menu.matchAll(/<\/?[A-Za-z0-9]+ className="h-3\.5 w-3\.5" \/> ([^<\n]+)/g)].map((m) => m[1].trim());
  assert.deepEqual(items, ["Open", "Send me a test", "Send now", "Post to my website now", "Back to draft", "Delete"]);
  const lines = [...menu.matchAll(/border-t border-slate-100/g)].length;
  assert.equal(lines, 2, "two lines: before Send now and before Delete");
  assert.ok(menu.indexOf("my-1 border-t") < menu.indexOf("Send now") && menu.lastIndexOf("my-1 border-t") < menu.indexOf("Delete") && menu.lastIndexOf("my-1 border-t") > menu.indexOf("Back to draft"));
  assert.match(menu, /text-red-600 hover:bg-red-50" onClick=\{\(\) => askRemove\(n\)\}/, "Delete is red");
  assert.match(page, /post\(`\/api\/v1\/newsletters\/\$\{n\.id\}\/send-now`/);
  assert.match(page, /post\(`\/api\/v1\/newsletters\/\$\{n\.id\}\/status`, \{ status: "draft" \}\)/);
});

test("the builder's top bar: Back · Theme · Undo · Redo … Send me a test · Save as template · Save draft · Publish (accent)", () => {
  assert.match(page, /applyLabel="Publish"/);
  assert.match(page, /onUse=\{publishStudio\}/);
  assert.match(page, /onSaveDraft=\{saveDraft\}/);
  assert.match(builder, /const newsletterBar = props\.studioName === "Newsletter Studio";/);
  assert.match(builder, /\{newsletterBar && themeButton\}\s*<button[^>]*onClick=\{undo\}[^>]*>Undo<\/button>\s*<button[^>]*onClick=\{redo\}[^>]*>Redo<\/button>\s*\{!newsletterBar && themeButton\}/);
  assert.match(builder, /\{newsletterBar \? \(\s*<>\s*\{sendTestButton\}\s*\{saveTemplateButton\}\s*\{saveButton\}\s*<\/>/);
  assert.match(builder, /\{props\.onApply && <button type="button" style=\{gold\} onClick=\{apply\}/, "Publish is the accent, last");
  // Every other builder keeps its bar exactly as it was.
  // (2 Nov 2026: a builder that saves to the account shows where its design is kept first.)
  assert.match(builder, /\) : \(\s*<>\s*\{accountChip\}\s*\{saveButton\}\s*\{saveTemplateButton\}\s*\{isPage && <button[^\n]*Print \/ Save as PDF<\/button>\}\s*\{sendTestButton\}\s*<\/>/);
});

test("Publish approves it into the queue; Save draft keeps it a draft; every save keeps the website draft", () => {
  assert.match(page, /async function publishStudio\(f: FinishedEmail\) \{[\s\S]{0,120}storeStudio\(f, "published"\)/);
  assert.match(page, /async function saveDraft\(f: FinishedEmail\): Promise<string> \{\s*const row = await storeStudio\(f, "draft"\);/);
  const store = page.slice(page.indexOf("async function storeStudio"), page.indexOf("async function publishStudio"));
  assert.match(store, /if \(row\?\.id\) \{\s*try \{\s*const body = webBodyOf\(row, f\);/, "for a draft AND a published save");
  assert.match(store, /\/web-draft`/);
});

test("Newsletter settings: Where it goes, the Email list, Category and Tag, Reminders", () => {
  for (const words of ["Where it goes", "Email list", "On your website", "Category", "Tag", "These go on every newsletter post.", "Reminders when nothing is published before a scheduled send", "hours before", "+ Add a reminder", "Remove"]) {
    assert.ok(windows.includes(words), words);
  }
  assert.match(windows, /String\(settings\.recipient_list_id \?\? lists\.find\(isNewsletterList\)\?\.id \?\? ""\)/, "the list named Newsletter by default");
});

test("Newsletter schedule: None (send manually) | Weekly | Every other week | Monthly | Custom, and the times by Where it goes", () => {
  for (const m of ["none", "weekly", "biweekly", "monthly", "custom"]) assert.ok(windows.includes(`{radio("${m}")}`), m);
  for (const words of ["Every {weekdaySelect}, starting", "Every other {weekdaySelect}, counting from", "(empty: the week it is saved)", "of the month", "The last day of the month", "+ Add a day", "Website post at", "Email at", "Your business's own clock"]) {
    assert.ok(windows.includes(words), words);
  }
  assert.match(windows, /\{postsWeb\(settings\.delivery\) && \(/);
  assert.match(windows, /\{sendsEmail\(settings\.delivery\) && \(/);
  assert.match(windows, /\{MONTH_WEEKS\.map/);
});

test("plain words, American spelling, never \"tenant\" on screen", () => {
  for (const src of [page, windows, read("src/lib/newsletterSchedule.ts")]) {
    const visible = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    for (const m of visible.matchAll(/>([^<>{}]+)</g)) assert.doesNotMatch(m[1], /\btenant\b/i);
    assert.doesNotMatch(visible, /"[^"]*\b(colour|cancelled|organise|behaviour)\b[^"]*"/i);
  }
});
