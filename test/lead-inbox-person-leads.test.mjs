// Lead Inbox: a person lead by their name, an unscored lead "—" (video series batch 2, 13 Nov 2026).
//
// On Prairie Edge every homeowner lead was titled by its email address on the
// row and in the lead window ("Business —"), and every lead's chip read "0":
// the screens read business_name || domain || email (a person has neither a
// business nor a domain) and showed composite_score ?? 0 for a lead nobody
// scored. (Why they were unscored: the demo generator writes lumen.lead
// directly and skips the intake score; LUMEN's intake scores every lead.)
//
// MUTATION CHECK (13 Nov 2026): leadTitle back to business_name || domain ||
// email -> "a homeowner is titled by name" RED; leadScoreText back to
// `String(score ?? 0)` -> "an unscored lead says —" RED. Both restored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { leadTitle, leadSubLine, leadScoreText, isPersonLead } from "../src/lib/leadDisplay.ts";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

const homeowner = { kind: "person", first_name: "Dana", last_name: "Reyes", business_name: null, domain: null, email: "dana.reyes.l12@leads.prairie.example.com" };
const business = { kind: "business", business_name: "Cedar Lane Roofing", domain: "cedarlaneroofing.com", email: "office@cedarlaneroofing.com" };

test("a homeowner is titled by name, a business by its name; the address is the line under", () => {
  assert.equal(leadTitle(homeowner), "Dana Reyes");
  assert.equal(leadSubLine(homeowner), homeowner.email);
  assert.equal(leadTitle(business), "Cedar Lane Roofing");
  assert.equal(leadSubLine(business), "cedarlaneroofing.com");
  assert.equal(leadTitle({ kind: "person", email: "x@y.com" }), "x@y.com", "only an address known: the address");
  assert.equal(leadTitle({ kind: "person", business_name: "Dana Reyes" }), "Dana Reyes", "LUMEN intake's own person rows still read");
  assert.equal(isPersonLead(homeowner), true);
});

test("an unscored lead says —, never a score of 0 it never got", () => {
  assert.equal(leadScoreText(null), "—");
  assert.equal(leadScoreText(undefined), "—");
  assert.equal(leadScoreText(0), "0", "a real 0 is still 0");
  assert.equal(leadScoreText(71), "71");
});

test("the row, the phone card and the lead window read the helpers", () => {
  const inbox = src("pages/spark/SparkLeadInboxPage.tsx");
  assert.doesNotMatch(inbox, /l\.business_name \|\| l\.domain \|\| l\.email/, "no row titled business || domain || email");
  assert.doesNotMatch(inbox, /composite_score \?\? 0/, "no unscored lead shown as 0");
  assert.match(inbox, /<div className="font-semibold text-slate-900">\{leadTitle\(l\)\}<\/div>/);
  assert.match(inbox, /const name = leadTitle\(l\);/);
  const modal = src("components/spark/SparkLeadModal.tsx");
  assert.match(modal, /const name = lead \? leadTitle\(lead, "Lead"\) : "Lead";/);
  assert.match(modal, /label="Person">\{personName\(lead\)/);
});
