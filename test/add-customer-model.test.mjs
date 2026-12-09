// The shared "add" drawer's pure rules (scope SCOPE_ADD_CONTACT_SHARED_2026-11-17.md,
// approved 17 Nov 2026): what is needed to save, paste a list of addresses, the
// body the ONE writer is sent per product, and the duplicate check's answers.
//
// MUTATION CHECK (18 Nov 2026; each broken on purpose, restored after):
//   · duplicateModel.defaultAnswer returns "same_person" for a phone-only match
//       -> "a phone-only match starts on Keep both people and never joins by itself" RED
//   · holdReason drops the `shown` check
//       -> "Save is held until every match has been shown" RED
//   · toSaveBody sends body.oliver from the SPARK door
//       -> "SPARK never sends OLIVER's box, OLIVER never sends SPARK's" RED
//   · saveProblems asks a business for a main contact
//       -> "a business needs only its name" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ADD_DOORS, initialAddState, saveProblems, canSave, parseAddressList, addPastedLocations,
  toSaveBody, sentLocations, mainContactUnknown, businessPointKind, matchKey, savedLines, savedSentence,
  emptyLocation,
} from "../src/lib/customers/addCustomerModel.ts";
import {
  cardFor, defaultAnswer, holdReason, decisionFrom, matchId, JOINING, keepAnswers, liveMatches,
} from "../src/lib/customers/duplicateModel.ts";

const spark = ADD_DOORS["spark-contacts"];
const oliver = ADD_DOORS["oliver-customers"];

function northgate(door = oliver) {
  const s = initialAddState(door);
  s.type = "business";
  s.businessName = "Northgate Property Management";
  s.main = { first: "Jordan", last: "Lee", title: "Property manager", emails: [{ label: "Work", value: "jordan@northgatepm.example" }], phones: [{ label: "Mobile", value: "(515) 555-0142" }] };
  s.businessPoints = [{ label: "Office phone", value: "(515) 555-0100" }, { label: "Billing email", value: "ap@northgatepm.example" }];
  s.billing = { street: "1200 NW 86th St, Suite 200", city: "Clive", state: "IA", zip: "50325" };
  s.mode = "multi";
  s.locations = parseAddressList("Northgate Plaza: 1200 NW 86th St, Clive, IA 50325\nBeaver Creek Offices: 5900 NW Beaver Dr, Johnston, IA 50131\nMerle Hay Retail: 3800 Merle Hay Rd, Des Moines, IA 50310\nAnkeny Storage: 702 SE Oralabor Rd, Ankeny, IA 50021");
  s.locations[2].own = true;
  s.locations[2].contact = { first: "Sam", last: "Ortiz", email: "sam.ortiz@northgatepm.example", phone: "(515) 555-0163", title: "Site manager" };
  return s;
}

test("every door keeps its page's words and opens on the card the mockup shows", () => {
  assert.equal(ADD_DOORS["spark-contacts"].title, "New contact");
  assert.equal(ADD_DOORS["spark-contacts"].save, "Save contact");
  assert.equal(ADD_DOORS["spark-contacts"].type, "individual");
  assert.equal(ADD_DOORS["spark-companies"].type, "business");
  assert.equal(ADD_DOORS["spark-companies"].save, "Save contact");
  assert.equal(ADD_DOORS["oliver-customers"].title, "New customer");
  assert.equal(ADD_DOORS["oliver-customers"].save, "Create customer");
  assert.equal(ADD_DOORS["oliver-customers"].type, "individual"); // 8 Dec 2026 Q8: was business; Brandon asked for Individual first
  assert.equal(ADD_DOORS["proposal-start"].save, "Create customer and continue");
  assert.equal(ADD_DOORS["oliver-new-job"].save, "Create customer and continue");
  for (const d of Object.values(ADD_DOORS)) assert.ok(d.path.includes(" > "), `${d.key} names its full path`);
});

test("an individual needs one name or an email (the looser rule), nothing more", () => {
  const s = initialAddState(spark);
  assert.equal(canSave(s), false);
  assert.match(saveProblems(s)[0], /first name, a last name or an email/);
  s.person.first = "Dana";
  assert.equal(canSave(s), true, "first name alone saves");
  s.person.first = ""; s.person.last = "Whitfield";
  assert.equal(canSave(s), true, "last name alone saves (OLIVER asked for both)");
  s.person.last = ""; s.person.emails[0].value = "dana@example.com";
  assert.equal(canSave(s), true, "an email alone saves");
  s.person.emails[0].value = "not-an-email";
  assert.equal(canSave(s), false);
});

test("a business needs only its name", () => {
  const s = initialAddState(oliver);
  assert.equal(s.type, "individual", "8 Dec 2026 Q8: the OLIVER Contacts door opens on Individual, so the test switches to Business as an owner does");
  s.type = "business";
  assert.deepEqual(saveProblems(s), ["Type the business name."]);
  s.businessName = "Customer 1";
  assert.deepEqual(saveProblems(s), [], "no main contact, no address, no location asked for");
  assert.equal(mainContactUnknown(s), true);
  assert.equal(toSaveBody(s, oliver).main_contact, null, "an empty main contact is sent as not known yet");
});

test("the placeholder tick sends no main contact even when one was typed, and only OLIVER has it", () => {
  const s = northgate();
  s.placeholder = true;
  const body = toSaveBody(s, oliver);
  assert.equal(body.main_contact, null);
  assert.equal(body.oliver.is_placeholder, true);
  const sp = toSaveBody(northgate(spark), ADD_DOORS["spark-companies"]);
  assert.equal(sp.oliver, undefined);
});

test("someone else at a location must be named, or the card says so", () => {
  const s = northgate();
  s.locations[0].own = true;
  assert.match(saveProblems(s).join(" "), /Location 1: type who the contact is/);
  s.locations[0].own = false;
  assert.equal(canSave(s), true);
});

test("paste a list: one address per line, the name defaults to the street", () => {
  const got = parseAddressList("1200 NW 86th St, Clive, IA 50325\n\nNorth lot | 5900 NW Beaver Dr, Johnston, IA, 50131\n3800 Merle Hay Rd, Suite 4, Des Moines, IA 50310\n702 SE Oralabor Rd\tAnkeny\tIA\t50021");
  assert.equal(got.length, 4, "the empty line is skipped");
  assert.deepEqual([got[0].name, got[0].street, got[0].city, got[0].state, got[0].zip], ["1200 NW 86th St", "1200 NW 86th St", "Clive", "IA", "50325"]);
  assert.deepEqual([got[1].name, got[1].street, got[1].city, got[1].state, got[1].zip], ["North lot", "5900 NW Beaver Dr", "Johnston", "IA", "50131"]);
  assert.deepEqual([got[2].street, got[2].city], ["3800 Merle Hay Rd, Suite 4", "Des Moines"]);
  assert.deepEqual([got[3].street, got[3].city, got[3].state, got[3].zip], ["702 SE Oralabor Rd", "Ankeny", "IA", "50021"]);
  assert.equal(got.every((l) => l.own === false), true, "a pasted location's contact starts as the main contact");
});

test("pasted cards replace an untouched first card and keep typed ones", () => {
  const pasted = parseAddressList("1 A St, Clive, IA 50325\n2 B St, Clive, IA 50325");
  assert.equal(addPastedLocations([emptyLocation("Main")], pasted).length, 2);
  const typed = { ...emptyLocation("HQ"), street: "9 Main St" };
  assert.equal(addPastedLocations([typed], pasted).length, 3);
  assert.equal(addPastedLocations([typed], []).length, 1, "pasting nothing changes nothing");
});

test("the property manager with 4 sites: one body, 4 locations, one location contact", () => {
  const body = toSaveBody(northgate(), oliver);
  assert.equal(body.type, "business");
  assert.equal(body.product, "oliver");
  assert.equal(body.oliver_customer, true);
  assert.equal(body.business.name, "Northgate Property Management");
  assert.deepEqual(body.business.points, [
    { kind: "phone", label: "Office phone", value: "(515) 555-0100" },
    { kind: "email", label: "Billing email", value: "ap@northgatepm.example" },
  ]);
  assert.equal(body.main_contact.first_name, "Jordan");
  assert.deepEqual(body.main_contact.emails, [{ label: "Work", value: "jordan@northgatepm.example" }]);
  assert.equal(body.location_mode, "multi");
  assert.equal(body.locations.length, 4);
  assert.deepEqual(body.locations.map((l) => l.name), ["Northgate Plaza", "Beaver Creek Offices", "Merle Hay Retail", "Ankeny Storage"]);
  assert.deepEqual(body.locations.map((l) => (l.contact ? l.contact.first_name : null)), [null, null, "Sam", null]);
  assert.equal(body.billing_address.zip, "50325");
  assert.equal(body.decision, undefined, "no decision is sent when nothing was asked");
});

test("one location, same as the billing address: one location carrying the billing address", () => {
  const s = initialAddState(oliver);
  s.type = "business"; // 8 Dec 2026 Q8: the door opens on Individual now
  s.businessName = "Lakeside Dental";
  s.billing = { street: "40 Lake Rd", city: "Clive", state: "IA", zip: "50325" };
  const locs = sentLocations(s);
  assert.equal(locs.length, 1);
  assert.deepEqual([locs[0].name, locs[0].street, locs[0].zip], ["Main", "40 Lake Rd", "50325"]);
  s.sameAsBilling = false;
  s.locations[0].street = "7 Shop St";
  assert.equal(sentLocations(s)[0].street, "7 Shop St");
});

test("SPARK never sends OLIVER's box, OLIVER never sends SPARK's", () => {
  const s = northgate(spark);
  s.locations[0].gateCode = "4411"; s.locations[0].accessNotes = "East drive";
  s.paymentTerms = "net_30"; s.poNumber = "PO-9"; s.taxExempt = true;
  s.lifecycleStage = "prospect"; s.listIds = [3]; s.tags = ["snow", " "]; s.marketing = false;
  const sp = toSaveBody(s, ADD_DOORS["spark-companies"]);
  assert.equal(sp.oliver, undefined);
  assert.equal(sp.oliver_customer, false, "saving from SPARK makes a contact, not a customer");
  assert.deepEqual(sp.spark, { lifecycle_stage: "prospect", list_ids: [3], tags: ["snow"], marketing_optin: false });
  assert.equal(sp.locations[0].gate_code, null, "the gate code is OLIVER's box");
  assert.equal(sp.locations[0].access_notes, null);
  const ol = toSaveBody(s, oliver);
  assert.equal(ol.spark, undefined);
  assert.deepEqual(ol.oliver, { payment_terms: "net_30", po_number: "PO-9", tax_exempt: true, tax_exempt_certificate: null, is_placeholder: false });
  assert.equal(ol.locations[0].gate_code, "4411");
});

test("an individual: the person, the one address, and the business they work at only when ticked", () => {
  const s = initialAddState(spark);
  s.person = { first: "Dana", last: "Whitfield", title: "", emails: [{ label: "Work", value: "dana.whitfield@example.com" }, { label: "Personal", value: "" }], phones: [{ label: "Mobile", value: "(515) 555-0177" }, { label: "Home", value: "(515) 555-0111" }] };
  s.address = { street: "412 Maple St", city: "Waukee", state: "IA", zip: "50263" };
  let body = toSaveBody(s, spark);
  assert.deepEqual(body.person.emails, [{ label: "Work", value: "dana.whitfield@example.com" }], "an empty row is not sent");
  assert.equal(body.person.phones.length, 2);
  assert.equal(body.address.street, "412 Maple St");
  assert.equal(body.works_at, undefined);
  s.works = true;
  assert.match(saveProblems(s).join(" "), /Pick the business/);
  s.worksAccountId = 12; s.worksRole = "billing"; s.worksTitle = "Office manager";
  body = toSaveBody(s, spark);
  assert.deepEqual(body.works_at, { account_id: 12, role: "billing", title: "Office manager" });
});

test("a row on the business is an email or a phone by its label, then by what was typed", () => {
  assert.equal(businessPointKind({ label: "Billing email", value: "x" }), "email");
  assert.equal(businessPointKind({ label: "After-hours phone", value: "a@b.co" }), "phone");
  assert.equal(businessPointKind({ label: "Other", value: "info@northgate.example" }), "email");
  assert.equal(businessPointKind({ label: "Other", value: "515-555-0100" }), "phone");
});

test("the look-up runs again only when an email, phone, name or address changed", () => {
  const a = northgate(), b = northgate();
  assert.equal(matchKey(a), matchKey(b));
  b.main.title = "Owner";
  assert.equal(matchKey(a), matchKey(b), "a title is not a reason to ask again");
  b.businessName = "Northgate PM";
  assert.notEqual(matchKey(a), matchKey(b));
});

test("the saved box says what was made", () => {
  const s = northgate();
  const lines = savedLines(s, { kind: "company", summary: { businesses: 1, people: 2, locations: 4, site_contacts: 1 } });
  assert.deepEqual(lines, ["1 business", "Jordan Lee, Primary contact", "4 locations", "1 location contact, role Site"]);
  assert.equal(savedSentence(s, oliver, { kind: "company" }), "Northgate Property Management is a customer (and a SPARK contact).");
  assert.equal(savedSentence(s, spark, { kind: "company" }), "Northgate Property Management is a contact.");
  s.placeholder = true;
  assert.equal(savedLines(s, { kind: "company", summary: { locations: 4, site_contacts: 0 } })[1], "Main contact not known yet");
});

test("no location contact made: the saved box names no Site role (found clicking on review/1117, 19 Nov 2026)", () => {
  const s = northgate();
  const lines = savedLines(s, { kind: "company", summary: { businesses: 1, people: 1, locations: 1, site_contacts: 0 } });
  assert.deepEqual(lines, ["1 business", "Jordan Lee, Primary contact", "1 location"]);
  assert.ok(!lines.some((l) => /location contacts?, role Site/.test(l)), "no \"0 location contacts, role Site\" line");
});

// ── the duplicate check (scope 3.3) ─────────────────────────────────────────
const M = {
  dana: { case: "spark_contact", slot: "person", kind: "person", id: 7, name: "Dana Whitfield", email: "dana.whitfield@example.com", detail: "SPARK contact · Lead · not yet a customer", matched_on: "email" },
  cust: { case: "already_customer", slot: "person", kind: "person", id: 8, name: "Lee Park", email: "lee@example.com", matched_on: "email" },
  biz: { case: "business_alike", slot: "business", kind: "company", id: 30, name: "Northgate Property Mgmt", detail: "2 locations · 3 people", matched_on: "name" },
  jordan: { case: "person_elsewhere", slot: "main", kind: "person", id: 45, name: "Jordan Lee", email: "jordan@northgatepm.example", detail: "Primary contact at Lakeside Dental", matched_on: "email" },
  priya: { case: "same_phone", slot: "main", kind: "person", id: 46, name: "Priya Shah", phone: "(515) 555-0100", detail: "Working contact at Northgate Property Mgmt", matched_on: "phone" },
  dom: { case: "domain_company", slot: "person", kind: "company", id: 30, name: "Northgate", matched_on: "domain" },
};

test("each match draws the mockup's box: who, the sentence, the buttons", () => {
  const a = cardFor(M.dana, { product: "oliver" });
  assert.deepEqual(a.buttons.map((b) => b.label), ["Make Dana a customer", "Open their record"]);
  assert.equal(a.sentence, "Same email. This is the same person.");
  const b = cardFor(M.biz, { product: "oliver", typedName: "Northgate Property Management" });
  assert.deepEqual(b.buttons.map((x) => x.label), ["Add these locations to it", "Open it", "It is a different business"]);
  assert.equal(b.sentence, 'You typed "Northgate Property Management".');
  assert.equal(b.whoDetail, "2 locations · 3 people");
  const c = cardFor(M.jordan, { product: "oliver" });
  assert.equal(c.sentence, "Is this the same Jordan?");
  assert.deepEqual(c.buttons.map((x) => x.label), ["Yes: add Jordan here too", "No, a different person"]);
  const d = cardFor(M.priya, { product: "spark" });
  assert.deepEqual(d.buttons.map((x) => x.label), ["Keep both people", "It is the same person"]);
  assert.match(d.sentence, /Shared office lines are normal/);
  assert.equal(d.who, "Priya Shah · (515) 555-0100");
  const e = cardFor(M.cust, { product: "oliver" });
  assert.deepEqual(e.buttons.map((x) => x.label), ["Use Lee Park (existing)", "Open it"]);
  assert.equal(cardFor(M.dom, { product: "spark" }).sentence, "File under Northgate (same email domain)?");
});

test("a same-email match on the person being added has no way to make a second one", () => {
  for (const m of [M.dana, M.cust]) {
    const ids = cardFor(m, { product: "oliver" }).buttons.map((b) => b.id);
    assert.deepEqual(ids, ["use", "open"]);
  }
});

test("a phone-only match starts on Keep both people and never joins by itself", () => {
  assert.equal(defaultAnswer(M.priya), "keep_both");
  const d = decisionFrom([M.priya], {});
  assert.deepEqual(d, { create_anyway: true });
  assert.equal(d.same_person, undefined, "nothing is joined without the button");
  const joined = decisionFrom([M.priya], { [matchId(M.priya)]: "same_person" });
  assert.deepEqual(joined, { same_person: [{ slot: "main", person_id: 46 }] });
});

test("no joining answer is ever a starting answer", () => {
  for (const m of Object.values(M)) {
    const a = defaultAnswer(m);
    assert.equal(a != null && JOINING.has(a), false, `${m.case} must not start on a join`);
  }
  assert.equal(defaultAnswer(M.dana), null);
  assert.equal(defaultAnswer(M.biz), null);
  assert.equal(defaultAnswer(M.jordan), null);
});

test("Save is held until every match has been shown, and every asking one answered", () => {
  assert.equal(holdReason([], {}, new Set()), null, "no match, no hold");
  assert.match(holdReason([M.priya], {}, new Set()), /Check the box above/, "a starting answer is never applied unseen");
  assert.equal(holdReason([M.priya], {}, new Set([matchId(M.priya)])), null, "seen, and it starts on Keep both people");
  const shown = new Set([matchId(M.biz), matchId(M.jordan)]);
  assert.match(holdReason([M.biz, M.jordan], {}, shown), /Choose an answer/);
  assert.match(holdReason([M.biz, M.jordan], { [matchId(M.biz)]: "different" }, shown), /Choose an answer/, "one answered, one not");
  assert.equal(holdReason([M.biz, M.jordan], { [matchId(M.biz)]: "different", [matchId(M.jordan)]: "yes_same" }, shown), null);
});

test("the decision carries exactly what was pressed", () => {
  assert.deepEqual(decisionFrom([M.biz], { [matchId(M.biz)]: "use" }), { use_existing: { kind: "company", id: 30 } });
  assert.deepEqual(decisionFrom([M.biz], { [matchId(M.biz)]: "different" }), { create_anyway: true });
  assert.deepEqual(decisionFrom([M.jordan], { [matchId(M.jordan)]: "yes_same" }), { add_role_for: [{ slot: "main", person_id: 45 }] });
  assert.deepEqual(decisionFrom([M.jordan], { [matchId(M.jordan)]: "no_different" }), { create_anyway: true });
  assert.deepEqual(decisionFrom([M.dana], { [matchId(M.dana)]: "use" }), { use_existing: { kind: "person", id: 7 } });
  assert.deepEqual(decisionFrom([M.dana], {}), {}, "not pressed = nothing decided");
  assert.deepEqual(decisionFrom([M.dom], {}), { file_under_account_id: 30 });
  assert.deepEqual(decisionFrom([M.dom], { [matchId(M.dom)]: "no_file" }), {});
});

test("the body carries the decision; filing under a domain's business is sent as works_at", () => {
  const s = northgate();
  const body = toSaveBody(s, oliver, decisionFrom([M.jordan, M.biz], { [matchId(M.jordan)]: "yes_same", [matchId(M.biz)]: "different" }));
  assert.deepEqual(body.decision, { add_role_for: [{ slot: "main", person_id: 45 }], create_anyway: true });
  const p = initialAddState(spark);
  p.person.first = "Ana"; p.person.emails[0].value = "ana@northgate.example";
  const filed = toSaveBody(p, spark, decisionFrom([M.dom], {}));
  assert.deepEqual(filed.works_at, { account_id: 30, role: null, title: null });
  assert.equal(filed.decision, undefined);
});

test("answers are kept only for matches that are still there", () => {
  const kept = keepAnswers([M.biz], { [matchId(M.biz)]: "different", [matchId(M.jordan)]: "yes_same" });
  assert.deepEqual(kept, { [matchId(M.biz)]: "different" });
});

// N-SPARK-DOMAIN-BOX-WITH-LINKED-BUSINESS (found re-clicking WALK_ADD_CONTACT_SHARED on :5173, 19 Nov 2026):
// SPARK New contact with Brightpath Church LINKED still offered "Yes, file under Example" (pre-ticked) for an
// @example.com email; the save kept Brightpath. A linked business is the answer: no file-under suggestion.
test("a linked business: the same-email-domain 'file under' box is not offered, nor sent", () => {
  const all = [M.dom, M.priya];
  assert.deepEqual(liveMatches(all, null).map((m) => m.case), ["domain_company", "same_phone"], "nothing linked: the suggestion shows");
  assert.deepEqual(liveMatches(all, 41).map((m) => m.case), ["same_phone"], "linked: only the suggestion goes");
  assert.deepEqual(decisionFrom(liveMatches([M.dom], 41), {}), {}, "no file_under_account_id beside a linked business");
  assert.deepEqual(liveMatches(undefined, 41), []);
});

test("the drawer shows and saves only the live matches, and asks again when the link changes", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/components/customers/AddCustomerDrawer.tsx", import.meta.url), "utf8");
  assert.match(src, /const linkedAccountId = s\.type === "individual" && s\.works \? s\.worksAccountId : null;/);
  assert.match(src, /<DuplicateCheck matches=\{(shownMatches|footerMatches\(shownMatches, [^)]*\))\}/, "the box draws the live matches (CRM r8: minus the ones the inline card already shows)");
  assert.match(src, /found = liveMatches\(found, linkedAccountId\);/, "the save decides on the live matches");
  assert.match(src, /\}, \[s\.works, s\.worksAccountId\]\);/, "a link change asks the look-up again");
});
