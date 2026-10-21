// The SPARK usage strip's leads meters (Brandon, 20-21 Oct 2026):
//   LEAD INBOX used / capacity (25% of the contact cap + the monthly Leads
//   allowance: 1,000 contacts and 300 a month = 299 / 550).
//   LEAD GEN used / total, the hover one line per bucket:
//     "300/300 monthly leads · resets November 1"
//     "0/1,000 extra leads · expires October 1, 2027"
// Every meter and "View plan" on ONE line at desktop width, wrapping into an
// even grid only on a narrow screen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LEAD_GEN_LABEL, LEAD_INBOX_LABEL, leadGenHover, leadInboxHover, showLeadGen } from "../src/lib/leadsMeter.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

const IA = {
  used: 300, allowance: 1300, remaining: 1000, plan_monthly: 300, plan_name: null, plan_source: "override", one_time: 1000,
  month: "2026-10", resets_on: "2026-11-01T00:00:00.000Z",
  lines: ["300/300 monthly leads · resets November 1", "0/1,000 extra leads · expires October 1, 2027"],
};

test("the two meters have different names, exactly Lead Inbox and Lead Gen", () => {
  assert.equal(LEAD_INBOX_LABEL, "Lead Inbox");
  assert.equal(LEAD_GEN_LABEL, "Lead Gen");
});

test("the Lead Gen hover is a multi-line list, one line per bucket, in Brandon's words; the old sentence is gone", () => {
  assert.equal(leadGenHover(IA), "300/300 monthly leads · resets November 1\n0/1,000 extra leads · expires October 1, 2027");
  assert.doesNotMatch(leadGenHover(IA), /a month from|one-time for|Refills/);
  const src = read("src/lib/leadsMeter.ts");
  assert.doesNotMatch(src, /a month from \$\{|one-time for \$\{/, "the one-sentence hover is deleted");
});

test("Lead Gen is on the strip only with a Leads package or one-time leads", () => {
  assert.equal(showLeadGen(IA), true);
  assert.equal(showLeadGen(null), false);
  assert.equal(showLeadGen({ ...IA, plan_monthly: 0, one_time: 0, allowance: 0 }), false);
});

test("Lead Inbox shows used / capacity; its hover never says a Leads package makes it unlimited", () => {
  assert.match(leadInboxHover({ count: 299, cap: 550, unlimited: false }), /^299 people in your Lead Inbox of 550 it holds\./);
  assert.doesNotMatch(leadInboxHover({ count: 1, cap: null, unlimited: true }), /Leads package/);
});

test("the strip renders both meters from /api/v1/usage with used / total and the hover", () => {
  const chip = read("src/components/spark/UsageChip.tsx");
  assert.match(chip, /label=\{LEAD_INBOX_LABEL\}/);
  assert.match(chip, /limit=\{usage\.lead_inbox\.unlimited \? null : usage\.lead_inbox\.cap\}/);
  assert.match(chip, /\{showLeadGen\(usage\.lead_gen\) && \(/);
  assert.match(chip, /label=\{LEAD_GEN_LABEL\}[\s\S]*?used=\{usage\.lead_gen\.used\}[\s\S]*?limit=\{usage\.lead_gen\.allowance\}/);
  assert.match(chip, /title=\{hover\}/);
  assert.doesNotMatch(chip, /\btenant\b/i);
});

test("ONE group: every meter and View plan on one line at desktop width, an even grid on a phone", () => {
  const chip = read("src/components/spark/UsageChip.tsx");
  assert.match(chip, /className="spark-usage-strip hover:opacity-90 transition"/);
  assert.match(chip, /spark-usage-pill [^"]*whitespace-nowrap/, "a pill never breaks inside itself");
  assert.match(chip, /<span className="spark-usage-strip__plan [^"]*">View plan →<\/span>\n\s*<\/Link>/, "View plan is the last thing in the group");
  assert.doesNotMatch(chip, /View plan →<\/span>[\s\S]*<MetricPill/);
  assert.doesNotMatch(chip, /ml-1 hover:underline">View plan/, "no extra gap before View plan");
  const css = read("src/styles/index.css");
  assert.match(css, /\.spark-usage-strip \{\n\s*display: inline-flex;\n\s*flex-wrap: wrap;\n\s*align-items: center;\n\s*gap: 6px;/);
  assert.match(css, /\.spark-usage-strip > \.spark-usage-pill \{ height: 26px; align-items: center; \}/, "the same height, so baselines line up");
  assert.match(css, /\.spark-page-header > :last-child:not\(\.min-w-0\) \{ flex: 0 0 auto; \}/, "the group keeps its one-line width; the header wraps it under the title instead");
  const phone = css.slice(css.indexOf(".spark-page-header { flex-direction: column; align-items: stretch; }"));
  assert.match(phone.slice(0, 400), /\.spark-usage-strip \{ display: grid; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); width: 100%; \}/);
});
