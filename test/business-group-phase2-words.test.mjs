// test/business-group-phase2-words.test.mjs — the words of business groups phase 2 (mockup
// walks/MOCKUP_BUSINESS_GROUP_2026-11-11.html APPROVED 11 Nov 2026, tab 3 "SPARK: overlap and lists",
// and the IDA card of tab 1), from lib/businessGroup.ts, plus the wiring that keeps a business in no
// group from making any extra request.
//
// Mutations (run by hand 11 Nov 2026, each turned this red):
//   W-M1 tileValue drops the "ratio" case ("5 of 7" reads "5")              -> W1 fails
//   W-M2 textWords treats sms_consent NULL as "said yes"                    -> W3 fails
//   W-M3 the contact window calls the overlap without the group gate       -> W6 fails
//   W-M4 the copy window moved back inside the page shell (DEFECT 11 Nov)  -> W7 fails
//   W-M5 emailWords ignores marketing_optin false (copied reads subscribed) -> W3 fails
//   W-M6 the skipped line removed from the copy window                     -> W8 fails
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  tileValue, suggestionSentence, suggestionDismissKey, alsoCustomerWords, seenFromWords, emailWords, textWords,
  copyButtonWords, copyLogWords, crossBusinessListRoute, moneyCell,
} from "../src/lib/businessGroup.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const EM_DASH = String.fromCharCode(8212);

const SUGGESTION = {
  business: { tenant_id: "B2", name: "Maple Ridge Sleep" },
  sister: { tenant_id: "B1", name: "Maple Ridge Dental" },
  new_count: 7, already: 5, tag: { id: 12, name: "Sleep consult" }, list_count: 7,
};

test("W1 the overlap tile reads 'M of N' (the mockup's 'Also Dental patients: 5 of 7')", () => {
  assert.equal(tileValue({ key: "also_customers", label: "Also Maple Ridge Dental customers", format: "ratio", product: "spark", value: 5, of: 7 }), "5 of 7");
  assert.equal(tileValue({ key: "x", label: "x", format: "money", product: "oliver", value: 84210 }), "$84,210");
  assert.equal(tileValue({ key: "x", label: "x", format: "count", product: "spark", value: 41 }), "41");
});

test("W2 IDA's suggestion says what happened and what the list would be, with this platform's words", () => {
  const w = suggestionSentence(SUGGESTION);
  assert.equal(w.lead, "Maple Ridge Sleep added 7 new contacts this month; 5 were already Maple Ridge Dental customers.");
  assert.equal(w.ask, "Want a list of Maple Ridge Dental customers tagged Sleep consult who are not Maple Ridge Sleep contacts yet? It has 7 people.");
  const one = suggestionSentence({ ...SUGGESTION, new_count: 1, already: 1, tag: null, list_count: 1 });
  assert.equal(one.lead, "Maple Ridge Sleep added 1 new contact this month; 1 was already Maple Ridge Dental customers.");
  assert.match(one.ask, /Maple Ridge Dental customers who are not .* It has 1 person\.$/);
  assert.equal(suggestionDismissKey(SUGGESTION, new Date(2026, 10, 11)), "iadm.groupSuggestion.notNow.B2.B1.2026-11");
  assert.equal(crossBusinessListRoute("B1", 12), "/app/services/spark_lists?from_business=B1&tag=12");
});

test("W3 the contact window: only the fact from the other business; consent here in plain words", () => {
  assert.equal(alsoCustomerWords("Maple Ridge Dental"), "Also a Maple Ridge Dental customer");
  assert.equal(seenFromWords({ name: "Maple Ridge Dental", since_year: 2024 }),
    "A Maple Ridge Dental customer since 2024. Only the fact of being a customer shows here; Maple Ridge Dental notes, money and consent stay in Maple Ridge Dental.");
  assert.equal(emailWords({ email: "a@b.co", email_unsubscribed: false }), "subscribed");
  assert.equal(emailWords({ email: "a@b.co", email_unsubscribed: true }), "unsubscribed");
  // A copied person: marketing emails off until they say yes here (Brandon, 11 Nov 2026).
  assert.equal(emailWords({ email: "a@b.co", email_unsubscribed: false, marketing_optin: false }), "marketing emails off");
  assert.equal(emailWords({ email: "a@b.co", marketing_optin: null }), "subscribed");
  assert.equal(textWords({ phone: "5155550100", sms_consent: null }), "not asked yet");
  assert.equal(textWords({ phone: "5155550100", sms_consent: true }), "said yes");
  assert.equal(textWords({ phone: "5155550100", sms_opt_out: true, sms_consent: true }), "asked us to stop");
  assert.equal(textWords({}), "no phone number");
});

test("W4 the copy: the button, the log line and the money cells", () => {
  assert.equal(copyButtonWords(86, "Briarwood Sleep"), "Copy 86 contacts to Briarwood Sleep");
  assert.equal(copyButtonWords(1, "Briarwood Sleep"), "Copy 1 contact to Briarwood Sleep");
  const at = new Date(2026, 10, 11, 9).toISOString();
  assert.equal(copyLogWords({ copy_id: "x", direction: "in", other_name: "Maple Ridge Dental", rule_words: "r", by: "Dana Maple", at, count: 7, list_id: 3 }),
    "7 contacts copied from Maple Ridge Dental by Dana Maple on Nov 11, 2026");
  assert.equal(copyLogWords({ copy_id: "x", direction: "out", other_name: "Maple Ridge Sleep", rule_words: "r", by: null, at, count: 1, list_id: null }),
    "1 contact copied to Maple Ridge Sleep on Nov 11, 2026");
  assert.equal(moneyCell(6240000), "$62,400.00");
  assert.equal(moneyCell(null), "Not available");
});

test("W5 no em dash, no 'tenant', no 'credits' in any phase 2 screen", () => {
  const files = [
    "src/components/businesses/GroupContactOverlap.tsx", "src/components/spark/CrossBusinessListModal.tsx",
    "src/pages/businesses/AllBusinessesPage.tsx", "src/help/howto/group-contacts.ts",
  ];
  for (const f of files) {
    const text = read(f);
    assert.ok(text.length > 1000, `${f} was read`);
    // Strings shown on screen: quoted text and JSX text (comments are not shown).
    const shown = (text.match(/"[^"\n]*"|'[^'\n]*'|`[^`]*`|>[^<>{}\n]+</g) || []).join("\n");
    assert.ok(shown.length > 500, `${f}: the shown strings were read`);
    assert.ok(!shown.includes(EM_DASH), `${f} shows an em dash`);
    assert.doesNotMatch(shown, /\btenant\b|\bcredits?\b/i, `${f} shows 'tenant' or 'credits'`);
  }
  for (const w of [suggestionSentence(SUGGESTION).lead, suggestionSentence(SUGGESTION).ask, seenFromWords({ name: "A", since_year: 2024 })]) {
    assert.ok(!w.includes(EM_DASH));
  }
});

test("W6 a business in no group makes no extra request: the contact window asks only with a group view", () => {
  const overlap = read("src/components/businesses/GroupContactOverlap.tsx");
  assert.match(overlap, /if \(!inGroupView \|\| !contactId\) return;/);
  assert.match(overlap, /\/business-group\/spark\/overlap\//);
  const lists = read("src/pages/spark/SparkListsPage.tsx");
  assert.match(lists, /\{inGroupView && \(/, "From another business only shows with a group view");
});

test("W8 the copy window says how many unsubscribed people were left out, and that copies start with marketing off", () => {
  const modal = read("src/components/spark/CrossBusinessListModal.tsx");
  assert.match(modal, /preview\?\.skipped_words \? <span[^>]*data-copy-skipped>\{preview\.skipped_words\}<\/span>/);
  assert.match(modal, /everyone starts with marketing emails off until they say yes here\./);
  assert.doesNotMatch(modal, /everyone starts as not asked/);
});

test("W7 the copy window lives outside the page shell, so a reload of the lists cannot close it (DEFECT 11 Nov 2026)", () => {
  const lists = read("src/pages/spark/SparkListsPage.tsx");
  const shellEnd = lists.indexOf("</SparkPageShell>");
  const modal = lists.indexOf("<CrossBusinessListModal");
  assert.ok(shellEnd > 0 && modal > 0);
  assert.ok(modal > shellEnd, "CrossBusinessListModal is rendered after </SparkPageShell>");
});

test("picker: after a switch inside the group it shows the last answer at once, never the greeting", async () => {
  const { seedPickerAnswer } = await import("../src/lib/businessGroup.ts");
  const last = { staff: false, active_tenant_id: "B9000001-0000-4000-8000-0000000000B1", businesses: [
    { tenant_id: "B9000001-0000-4000-8000-0000000000B1", name: "Maple Ridge Dental", in_group: true, may_manage: true, plans: [] },
    { tenant_id: "B9000002-0000-4000-8000-0000000000B2", name: "Maple Ridge Sleep", in_group: true, may_manage: true, plans: [] },
  ], group: null };
  const seeded = seedPickerAnswer(last, "b9000002-0000-4000-8000-0000000000b2");
  assert.ok(seeded, "a business in the group is seeded");
  assert.equal(seeded.active_tenant_id, "B9000002-0000-4000-8000-0000000000B2", "pointed at the new business");
  assert.equal(seeded.businesses.length, 2);
  assert.equal(seedPickerAnswer(last, "a0000001-0000-0000-0000-000000000001"), null, "a business outside the group waits for the API");
  assert.equal(seedPickerAnswer({ ...last, staff: true }, last.active_tenant_id), null, "never for staff");
  assert.equal(seedPickerAnswer(null, last.active_tenant_id), null);
  const src = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "components", "BusinessPicker.tsx"), "utf8");
  assert.match(src, /useState<PickerAnswer \| null>\(\(\) => seedPickerAnswer\(readLastAnswer\(\), activeTenantId\)\)/);
  assert.match(src, /keepLastAnswer\(r \|\| null\)/);
});
