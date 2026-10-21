// The SPARK usage strip's two leads meters (Brandon, 20 Oct 2026): "Lead
// Inbox" (people now in the inbox against its capacity, the count alone when
// a Leads package makes it unlimited) and "Lead Gen" (leads found this month
// against the month's allowance, refilling on the 1st; only with a Leads
// package or one-time leads). Hover: "50 a month from SPARK Leads Essentials
// + 250 one-time for October".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  LEAD_GEN_LABEL, LEAD_INBOX_LABEL, leadGenHover, leadInboxHover, monthName, showLeadGen,
} from "../src/lib/leadsMeter.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

const RII_OCT = { used: 0, allowance: 300, remaining: 300, plan_monthly: 50, plan_name: "SPARK Leads Essentials", plan_source: "stripe", one_time: 250, month: "2026-10", resets_on: "2026-11-01T00:00:00.000Z" };

test("the two meters have different names, exactly Lead Inbox and Lead Gen", () => {
  assert.equal(LEAD_INBOX_LABEL, "Lead Inbox");
  assert.equal(LEAD_GEN_LABEL, "Lead Gen");
});

test("Lead Gen hover says where the month's leads come from and when they refill", () => {
  assert.equal(leadGenHover(RII_OCT), "50 a month from SPARK Leads Essentials + 250 one-time for October. Refills November 1.");
  assert.equal(leadGenHover({ ...RII_OCT, one_time: 0, allowance: 50 }), "50 a month from SPARK Leads Essentials. Refills November 1.");
  // an allowance IA set by hand has no package name
  assert.match(leadGenHover({ ...RII_OCT, plan_name: null }), /^50 a month from your SPARK Leads plan \+ 250 one-time for October/);
  assert.equal(leadGenHover({ ...RII_OCT, plan_monthly: 0 }), "250 one-time for October. Refills November 1.");
  assert.equal(monthName("2026-12"), "December");
});

test("Lead Gen is on the strip only with a Leads package or one-time leads", () => {
  assert.equal(showLeadGen(RII_OCT), true);
  assert.equal(showLeadGen(null), false);
  assert.equal(showLeadGen(undefined), false);
  assert.equal(showLeadGen({ ...RII_OCT, plan_monthly: 0, one_time: 0, allowance: 0 }), false);
});

test("Lead Inbox hover: capacity, or unlimited with a Leads package", () => {
  assert.match(leadInboxHover({ count: 169, cap: 250, unlimited: false }), /^169 people in your Lead Inbox of 250 it holds\./);
  assert.match(leadInboxHover({ count: 1, cap: null, unlimited: true }), /^1 person in your Lead Inbox\. Your Leads package makes the inbox unlimited\./);
});

test("the strip renders both meters from /api/v1/usage, the inbox count alone when unlimited, and Lead Gen only when shown", () => {
  const chip = read("src/components/spark/UsageChip.tsx");
  assert.match(chip, /label=\{LEAD_INBOX_LABEL\}/);
  assert.match(chip, /limit=\{usage\.lead_inbox\.unlimited \? null : usage\.lead_inbox\.cap\}/);
  assert.match(chip, /\{showLeadGen\(usage\.lead_gen\) && \(/);
  assert.match(chip, /label=\{LEAD_GEN_LABEL\}[\s\S]*?used=\{usage\.lead_gen\.used\}[\s\S]*?limit=\{usage\.lead_gen\.allowance\}/);
  assert.match(chip, /\{limit != null && <span/, "no '/ cap' without a cap");
  assert.match(chip, /title=\{hover\}/);
  assert.doesNotMatch(chip, /\btenant\b/i);
});

test("five meters wrap onto a second line on a narrow window instead of being cut off (seen on dev, 20 Oct 2026)", () => {
  const shell = read("src/components/spark/SparkPageShell.tsx");
  assert.match(shell, /<div className="flex flex-wrap items-center gap-3 min-w-0 max-w-full">\n\s*<UsageChip \/>/);
  assert.match(read("src/components/spark/UsageChip.tsx"), /className="inline-flex flex-wrap items-center gap-1\.5/);
});
