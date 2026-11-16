// test/email-sending-limits.test.mjs - the email sending limits screens, built to
// knowledge-base/walks/MOCKUP_EMAIL_SENDING_LIMITS_2026-11-10.html (item 5.6) on 16 Nov 2026
// for the AWS switch (PLAN_IDA_WORK row 11.1), with the mockup's Recommended answers:
//   screen 1  the Sending limits card at the top of Deliverability
//   screen 2  the paused line under the header of every SPARK page, and Send now off
//   screen 3  the send-limit sentence with Schedule for tomorrow and Pick a smaller list
//   screens 4 and 5  Platform admin > Email senders (founder only): the list and one business
// The words and numbers are lib/emailSending.ts (pure, read here directly); the wiring is read
// from the sources.
//
// MUTATION-CHECKED (each broken on purpose, seen red, restored):
//   P1 isPaused without the enforce check                 -> "paused only when the guard enforces"
//   P2 pausedWords shows a staff note                     -> "the paused sentence ..."
//   P3 the banner taken out of SparkPageShell             -> "every SPARK page carries the paused line"
//   P4 Send now not disabled while paused                 -> "Send now is off while paused ..."
//   P5 the Email senders route without RequireFounderRoute -> "Email senders is founder only ..."
//   P6 isSendCapError matching any 429                    -> "the send-limit refusal is LUMEN's send_cap only"
//   P7 senderWhyWords without the limit                   -> "the staff list names the rate and its limit"
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const L = await import("../src/lib/emailSending.ts");

const HEALTH = {
  tenant_id: "a1a1a1a1-0000-4000-8000-000000000001", mode: "enforce", status: "active",
  paused_at: null, paused_reason: null, pause_metric: null, resumed_at: null,
  plan: { known: true, tier: "standard", free: false, emails_a_month: 10000 },
  caps: { daily: 10000, hourly: 10000, left_today: 6880, left_this_hour: 9160, source: "plan", daily_override: null, hourly_override: null },
  sent: { today: 3120, this_hour: 840 },
  window: { days: 7, since: "2026-11-09T00:00:00Z", sends: 5000, bounces: 105, complaints: 1, bounce_rate: 0.021, complaint_rate: 0.0002 },
  judgement: "warn",
  thresholds: { bounce_warn: 0.02, bounce_pause: 0.03, complaint_warn: 0.0005, complaint_pause: 0.0008 },
};

test("the card's numbers read as the mockup writes them", () => {
  assert.equal(L.pctWords(0.021), "2.1%");
  assert.equal(L.pctWords(0.03), "3%");
  assert.equal(L.pctWords(0.0008), "0.08%");
  assert.equal(L.pctWords(0.0002), "0.02%");
  assert.equal(L.pctWords(0.034), "3.4%");
  assert.equal(L.pctWords(0), "0%");
  assert.equal(L.num(3120), "3,120");
  assert.equal(L.planWords(HEALTH.plan), "SPARK Standard, 10,000 emails a month");
  assert.equal(L.planWords({ known: true, tier: "lite", free: true, emails_a_month: 1000 }), "SPARK Free, 1,000 emails a month");
  assert.equal(L.planShort({ known: true, tier: null, free: true, emails_a_month: null }), "SPARK Free");
  assert.match(L.NEVER_PAUSED, /^Invoices, receipts, booking and sign-in emails are not counted against these limits and are never paused\.$/);
});

test("the near-limit note: bounces close to the line say what to clean; nothing when fine or paused", () => {
  assert.match(L.nearLimitWords(HEALTH), /^Your bounce rate is close to the limit\. Remove addresses that bounce/);
  assert.equal(L.nearLimitWords({ ...HEALTH, window: { ...HEALTH.window, bounces: 10, bounce_rate: 0.002 } }), null);
  assert.equal(L.nearLimitWords({ ...HEALTH, status: "paused" }), null);
  assert.match(L.nearLimitWords({ ...HEALTH, window: { ...HEALTH.window, complaints: 3, complaint_rate: 0.0006 } }), /spam complaint rate is close/);
});

test("paused only when the guard enforces (the business's email is on Amazon)", () => {
  assert.equal(L.isPaused({ status: "paused", mode: "enforce" }), true);
  assert.equal(L.isPaused({ status: "paused", mode: "observe" }), false, "on ACS nothing is held, so nothing is said");
  assert.equal(L.isPaused({ status: "active", mode: "enforce" }), false);
  assert.equal(L.isPaused(null), false);
});

test("the paused sentence: the guard's numbers for an automatic pause; never IDA staff's note", () => {
  const auto = L.pausedWords({ paused_reason: "Paused automatically: 3.4% of the 1,280 emails sent recently came back as bounced emails (the limit is 3%).", pause_metric: "bounce" });
  assert.equal(auto, "Your marketing email is paused. 3.4% of the 1,280 emails sent recently came back as bounced emails (the limit is 3%). Campaigns and journeys are on hold. Invoices, receipts, booking emails and sign-in emails still go out. Clean your list; IDA reviews your account and turns sending back on.");
  const staff = L.pausedWords({ paused_reason: "Paused by IDA: Bought list suspected", pause_metric: "staff" });
  assert.doesNotMatch(staff, /Bought list/);
  assert.match(staff, /^Your marketing email is paused by IDA\. Campaigns and journeys are on hold\./);
});

test("the send-limit refusal is LUMEN's send_cap only, and tomorrow keeps the clock time", () => {
  assert.equal(L.isSendCapError('SPARK API 429: {"error":"send_cap","message":"This send is 12,000 emails and 6,880 can still go out today (the daily limit is 10,000)."}'), true);
  assert.equal(L.isSendCapError('SPARK API 429: {"error":"rate_limited"}'), false);
  assert.equal(L.isSendCapError('SPARK API 409: {"error":"sending_paused"}'), false);
  assert.equal(L.tomorrowSameTime(new Date(2026, 10, 30, 9, 5)), "2026-12-01T09:05");
});

test("the staff list names the status, the rate and its limit", () => {
  const t = HEALTH.thresholds;
  assert.equal(L.senderStatusWords({ status: "paused", pause_metric: "bounce" }), "Paused");
  assert.equal(L.senderStatusWords({ status: "paused", pause_metric: "staff" }), "Paused by IDA");
  assert.equal(L.senderStatusWords({ status: "active", pause_metric: null }), "Near the limit");
  assert.equal(L.senderWhyWords({ status: "paused", pause_metric: "bounce", pause_rate: 0.034, thresholds: t }), "Bounced 3.4% (limit 3%)");
  assert.equal(L.senderWhyWords({ status: "paused", pause_metric: "staff", paused_reason: "Paused by IDA: Bought list suspected" }), "Bought list suspected");
  assert.equal(L.senderWhyWords({ status: "active", window: { days: 7, sends: 5020, bounces: 0, complaints: 3, bounce_rate: 0, complaint_rate: 0.0006 }, thresholds: t }), "Complaints 0.06% (pause at 0.08%)");
});

test("History rows: an automatic pause says who was told; a resume names the person", () => {
  const pause = L.auditWords({ audit_id: 1, action: "auto_pause", actor: "automatic", actor_name: null, reason: "Paused automatically: 3.4% of 1,280 emails bounced (limit 3%).", details_json: JSON.stringify({ owner: "sent", ida: "queued" }), created_at: "2026-11-10T20:14:00Z" });
  assert.deepEqual(pause, { what: "Paused", who: "Automatic", why: "3.4% of 1,280 emails bounced (limit 3%). Owner told: yes. IDA told: yes." });
  const resume = L.auditWords({ audit_id: 2, action: "resume", actor: "u1", actor_name: "Brandon Sheriff", reason: "Owner removed 61 addresses.", details_json: JSON.stringify({ owner: "sent" }), created_at: "2026-11-11T15:00:00Z" });
  assert.equal(resume.what, "Turned back on");
  assert.equal(resume.who, "Brandon Sheriff");
  const warn = L.auditWords({ audit_id: 3, action: "warning", actor: "automatic", actor_name: null, reason: "bounce", details_json: JSON.stringify({ metric: "bounce", rate: 0.022, threshold: 0.02 }), created_at: "2026-11-08T16:40:00Z" });
  assert.deepEqual(warn, { what: "Near the limit", who: "Automatic", why: "Bounced 2.2% (warning at 2%)" });
});

test("screen 1: the Sending limits card sits at the top of Deliverability with the mockup's rows", () => {
  const page = read("src/pages/spark/SparkDeliverabilityPage.tsx");
  assert.ok(page.indexOf("<SendingLimitsCard />") > 0 && page.indexOf("<SendingLimitsCard />") < page.indexOf("<ReportBar"), "above everything else in the page body");
  const card = read("src/components/spark/SendingLimitsCard.tsx");
  for (const words of ["Sending limits", "Marketing emails today", "Resets at midnight (UTC)", "This hour", "Your plan: ", "Bounced (last ", "Spam complaints (last ", "Marketing pauses at ", "NEVER_PAUSED", "nearLimitWords(h)"]) {
    assert.ok(card.includes(words), words);
  }
  assert.match(card, /useSendingHealth\(\{ fresh: true \}\)/, "the card always reads the latest numbers");
});

test("screen 2: every SPARK page carries the paused line; What to clean opens Deliverability", () => {
  const shell = read("src/components/spark/SparkPageShell.tsx");
  const full = shell.slice(shell.indexOf('<div className="spark-page">\n      <NewLeadsBanner />'));
  assert.ok(full.includes("<SendingPausedBanner />"), "mounted once, in the shell every SPARK page uses");
  const banner = read("src/components/spark/SendingPausedBanner.tsx");
  assert.match(banner, /if \(!isPaused\(health\)\) return null;/);
  assert.match(banner, /What to clean/);
  assert.match(banner, /\/app\/services\/spark_deliverability/);
});

test("Send now is off while paused (email only), and the refusal offers its two ways on", () => {
  const c = read("src/components/spark/SparkCampaignComposerModal.tsx");
  assert.match(c, /const marketingPaused = channel === "email" && isPaused\(sendingHealth\);/);
  assert.match(c, /disabled=\{sending \|\| saving \|\| scheduling \|\| !canSave\(\) \|\| marketingPaused\}/);
  assert.match(c, /Sending is paused for this business\./);
  assert.match(c, /if \(isSendCapError\(raw\)\) \{/);
  assert.match(c, />Schedule for tomorrow</);
  assert.match(c, />Pick a smaller list</);
  assert.match(c, /setScheduleAt\(tomorrowSameTime\(\)\);/);
  assert.match(c, /ref=\{listRef\}/);
});

test("screens 4 and 5: Email senders is founder only, with a Platform admin tile and the mockup's columns", () => {
  const app = read("src/App.tsx");
  const block = app.slice(app.indexOf('<Route path="admin/email-senders"'), app.indexOf('<Route path="admin/spam-monitor"'));
  assert.match(block, /element=\{<RequireFounderRoute \/>\}/);
  assert.match(block, /path=":tenantId"/);
  const admin = read("src/pages/PlatformAdminPage.tsx");
  assert.match(admin, /to="\/app\/admin\/email-senders"/);
  const page = read("src/pages/admin/EmailSendersPage.tsx");
  for (const words of [">Business<", ">Status<", ">Why<", ">Sends (7 days)<", ">Since<", ">Review<", "Paused ({paused.length})", "Watch list ({watch.length})",
    "Why sending is turned back on (goes on the record)", ">Turn sending back on<", ">Keep paused<", "Set different limits", "From the plan.", ">History<",
    "The bounce and complaint count starts again from the moment sending is turned back on."]) {
    assert.ok(page.includes(words), words);
  }
  assert.match(page, /\/api\/v1\/email\/admin\/senders\?status=watch/);
  assert.match(page, /\/resume`|\/\$\{path\}`/);
});

test("Gate B: How To, Tour and Self Guided for the sending limits; Email campaigns teaches the refusal", () => {
  const topics = read("src/help/topics.ts");
  assert.match(topics, /import \{ TOPIC as emailSendingLimits \} from "\.\/howto\/email-sending-limits";/);
  assert.match(topics, /emailCampaign, emailSendingLimits,/);
  const j = read("src/journeys/sparkJourney.ts");
  assert.match(j, /\.\.\.SENDING_LIMITS_STEPS\]/);
  const howto = read("src/help/howto/email-campaign.ts");
  assert.match(howto, /Schedule for tomorrow, or Pick a smaller list/);
  const index = JSON.parse(read("src/help/helpIndex.json"));
  assert.ok(index.entries.some((e) => e.id === "topic:email-sending-limits"), "the help index was rebuilt");
  for (const f of ["src/help/howto/email-sending-limits.ts", "src/journeys/content/emailSendingLimits.ts", "src/lib/emailSending.ts", "src/components/spark/SendingLimitsCard.tsx", "src/components/spark/SendingPausedBanner.tsx", "src/pages/admin/EmailSendersPage.tsx"]) {
    const s = read(f);
    assert.doesNotMatch(s.replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, ""), /[–—]|\btenant\b(?!_id|Id|[A-Z])|\bcredits\b|Amazon SES|\bAWS\b/, `${f}: screen words (no dashes, never tenant or credits, no vendor names)`);
  }
});
