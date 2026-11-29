// Inbound prospects stay in the Lead Inbox (Brandon, 20 Oct 2026):
//
//   "Is there a way to call them a prospect but don't add them to the actual
//    SPARK Contact list? ... the promote would be promote to contact or
//    promote lifecycle ... Then if a lead gets moved to the contact list we'd
//    do something like would you like to promote this person to a prospect?"
//
//   - a Lead Inbox lead's stage reads as the lifecycle's (an old Lead Inbox word as the stage it means)
//   - the Lead Inbox shows each lead's stage (a column and a filter)
//   - two actions everywhere: Move to contacts (stage carried) and Set the stage (lifecycle only)
//   - moving a Lead asks "Make them a Prospect too?" (Yes, Prospect / Keep as Lead; both move)
//   - the Customer lifecycle page counts each stage's Lead Inbox people
//   - "When they become an OLIVER customer" starts on "When they move to your contacts"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { leadStageOf, OLD_LEAD_WORDS, stageCountWords, stageRules, readSettings } from "../src/lib/lifecycleStages.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

test("a Lead Inbox lead's stage: nothing or an unknown word is Lead; the old Lead Inbox words read as the stage they mean (LUMEN's leadStageOf is the same rule)", (t) => {
  assert.deepEqual(["", null, "new", "contacted", "qualified", "customer", "lost", "prospect", "garbage"].map(leadStageOf),
    ["lead", "lead", "lead", "lead", "qualified_prospect", "active_customer", "disqualified", "prospect", "lead"]);
  const lumen = path.resolve(ROOT, "..", "LUMEN-API-septa", "src", "lib", "lifecycleTransitions.js");
  if (!existsSync(lumen)) { t.skip("LUMEN-API-septa is not beside this checkout"); return; }
  const text = readFileSync(lumen, "utf8");
  for (const [k, v] of Object.entries(OLD_LEAD_WORDS)) assert.match(text, new RegExp(`${k}: "${v}"`), `LUMEN maps ${k} to ${v} too`);
});

test("MUTATION guard: the Customer lifecycle page says each stage's people in contacts and in the Lead Inbox", () => {
  const s = readSettings({ data: { counts: { prospect: 16, lead: 3 }, inbox_counts: { prospect: 12 }, contact_counts: { prospect: 4, lead: 3 } } });
  assert.equal(stageCountWords("prospect", s), "16 people now (12 in your Lead Inbox, 4 in contacts)");
  assert.equal(stageCountWords("lead", s), "3 people now", "nobody in the inbox: the plain count");
  assert.equal(stageCountWords("active_customer", s), "0 people now");
  assert.equal(stageCountWords("prospect", readSettings({ data: { counts: { prospect: 1 }, inbox_counts: { prospect: 1 } } })), "1 person now (1 in your Lead Inbox, 0 in contacts)");
  const page = read("src/pages/spark/SparkCustomerLifecyclePage.tsx");
  assert.match(page, /\{stageCountWords\(s\.stage, draft\)\}/, "the page shows the split, not the bare count");
});

test("MUTATION guard: the inquiry rule's words: Prospect, in your Lead Inbox (no contact is made)", () => {
  const prospect = stageRules("basic").find((s) => s.stage === "prospect").lines[0];
  assert.equal(prospect.rule, "inquiry_prospect");
  assert.match(prospect.text, /^A website form, inquiry, website chat or intake comes in: Prospect, in your Lead Inbox\./);
  assert.doesNotMatch(prospect.text, /straight into your contacts/);
  assert.match(stageRules("basic").find((s) => s.stage === "lead").lines[0].text, /wait in your Lead Inbox until you move them to your contacts/);
});

test("MUTATION guard: When they become an OLIVER customer starts on When they move to your contacts (eager) on the settings page and in the onboarding wizard", () => {
  const page = read("src/pages/spark/SparkCustomerLifecyclePage.tsx");
  const opts = /function oliverCreateOptions[\s\S]*?return \[([\s\S]*?)\];/.exec(page)[1];
  assert.deepEqual([...opts.matchAll(/id: "(\w+)"/g)].map((m) => m[1]), ["eager", "on_prospect", "manual"], "the default first");
  assert.match(opts, /id: "eager", label: "When they move to your contacts \(recommended\)"/);
  assert.doesNotMatch(page, /Right away, when they are a Lead/);
  const wizard = read("src/components/consulting/OnboardingWizardModal.tsx");
  assert.match(wizard, /oliver_create_trigger: "eager",/);
  assert.match(wizard, /id: "eager",\s+label: "When they move to your contacts/);
});

test("MUTATION guard: the Lead Inbox shows each lead's stage (a column and a filter that asks the server) and offers Move to contacts and Set the stage on a row and on the picked rows", () => {
  const src = read("src/pages/spark/SparkLeadInboxPage.tsx");
  assert.match(src, /\{ key: "stage", header: "Lifecycle status", render: \(l\) => <StageChip lead=\{asStageLead\(l\)\} \/> \}/);
  assert.match(src, /<StageChip lead=\{asStageLead\(l\)\} \/>/);
  assert.match(src, /if \(stageFilter !== "all"\) qs\.set\("stage", stageFilter\);/, "the stage chips filter the whole inbox, on the server");
  assert.match(src, /meta\.stage_counts\[st\]/, "each chip says how many");
  assert.match(src, /"Move to contacts"/);
  assert.match(src, /Modify lifecycle/);
  assert.doesNotMatch(src, /Promote to contact/, "the old button is gone");
  assert.match(src, /<BulkBar count=\{picked\.size\}/, "the one bulk bar (BASE-16)");
  assert.match(src, /onClick=\{\(\) => void startMove\(pickedLeads\)\}/, "bulk Move to contacts");
  assert.match(src, /onClick=\{\(\) => startSetStage\(pickedLeads\)\}/, "bulk Set the stage");
  assert.match(src, /if \(asksProspectFirst\(targets\)\) \{ setMoveFor\(targets\); return; \}/, "a Lead is asked first");
  assert.match(src, /<MoveToContactsDialog open=\{!!moveFor\}/);
  assert.match(src, /<SetStageDialog open=\{!!stageFor\}/);
});

test("MUTATION guard: Make them a Prospect too? has two buttons, Yes, Prospect and Keep as Lead, and both move; only a Lead is asked", async () => {
  const src = read("src/components/spark/LeadStageActions.tsx");
  assert.match(src, /title="Make them a Prospect too\?"/);
  assert.match(src, /onClick=\{\(\) => void move\("prospect"\)\}[\s\S]*?"Yes, Prospect"/);
  assert.match(src, /onClick=\{\(\) => void move\("keep"\)\}[\s\S]*?"Keep as Lead"/);
  assert.match(src, /`\/api\/v1\/leads\/\$\{leads\[0\]\.id\}\/move-to-contacts`, \{\s*stage,/, "one lead: its own door, with the choice");
  assert.match(src, /"\/api\/v1\/leads\/bulk", \{ action: "move_to_contacts", lead_ids: leads\.map\(\(l\) => l\.id\), stage \}/);
  assert.match(src, /\/api\/v1\/leads\/\$\{leads\[0\]\.id\}\/lifecycle`, \{ stage \}/, "Set the stage is the lifecycle only");
  assert.match(src, /return leads\.some\(\(l\) => !l\.in_contacts && !l\.contact_id && stageOfLead\(l\) === "lead"\);/, "asked only for a Lead still in the inbox");
  const modal = read("src/components/spark/SparkLeadModal.tsx");
  assert.match(modal, /title="Move to contacts"/);
  assert.match(modal, /<ActionRow title="Modify lifecycle"/);
  assert.doesNotMatch(modal, /title="Promote business"|title="Change lifecycle"/, "the lead's window says the same two actions");
  assert.match(modal, /`\/api\/v1\/leads\/\$\{leadId\}\/move-to-contacts`/);
  assert.match(modal, /<MoveToContactsDialog/);
});
