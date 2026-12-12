// test/deal-card.test.mjs — Wave 5 of the design decisions of 28 Nov 2026: the deal card (RR-k3), the
// Deals board's line of three buttons and phone stage tabs (RR-k2), the New deal pickers (RR-k4).
// src/lib/dealCard.ts is pure; the page reads exactly these words.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEAL_ACTION_KEYS, DEAL_ACTION_HOOKS, DEAL_MENU_GROUPS, DEAL_WORDS, dealMenuGroups, dealNextStep, dealActionLabel,
  addedDay, personSecondLine, teamFrom, ownerChoices, defaultOwner, ownerName,
  forecastButtonWords, renewalsButtonWords, approvalsButtonWords, panelForSelector, stageTabs,
} from "../src/lib/dealCard.ts";

test("RR-k3.1: the ... menu holds every action but Move to, in four groups, in the mockup's order", () => {
  assert.deepEqual(DEAL_MENU_GROUPS.map((g) => g.label), ["Close it", "Reach out", "Proposal", "About this deal"]);
  assert.deepEqual(DEAL_MENU_GROUPS.flatMap((g) => g.actions), ["won", "lost", "call", "follow_up", "booking_link", "draft_email", "proposal", "measure", "summarize", "history"]);
  const inMenu = new Set(DEAL_MENU_GROUPS.flatMap((g) => g.actions));
  assert.deepEqual(DEAL_ACTION_KEYS.filter((k) => !inMenu.has(k)), ["move"], "Move to is the card's own list");
  assert.equal(new Set(Object.keys(DEAL_ACTION_HOOKS)).size, DEAL_ACTION_KEYS.length, "every action keeps its hook");
});

test("RR-k3.1: plan-gated actions stay gated; an empty group is left out", () => {
  const none = dealMenuGroups({ ai: false, booking: false });
  const all = none.flatMap((g) => g.actions);
  assert.ok(!all.includes("summarize") && !all.includes("draft_email") && !all.includes("booking_link"));
  assert.deepEqual(none.map((g) => g.key), ["close", "reach", "proposal", "about"], "About keeps History");
  const yes = dealMenuGroups({ ai: true, booking: true }).flatMap((g) => g.actions);
  assert.equal(yes.length, 10);
});

test("RR-k3.2: the next step follows the proposal state", () => {
  const no = {}, has = { proposal_id: "p1" };
  assert.equal(dealNextStep(no).label, "Make a proposal");
  assert.equal(dealNextStep(has).label, "Open the proposal");
  assert.equal(dealNextStep(has, "not_sent").label, "Open the proposal");
  assert.equal(dealNextStep(has, "sent").label, "Follow up");
  assert.equal(dealNextStep(has, "opened").label, "Log a call");
  assert.equal(dealNextStep(has, "viewed_again").label, "Log a call");
  assert.equal(dealNextStep(has, "gone_quiet").label, "Follow up");
  assert.equal(dealNextStep(has, "accepted").label, "Mark won");
  assert.equal(dealNextStep(has, "declined").label, "Mark lost");
  assert.equal(dealNextStep(has, "unavailable").label, "Open the proposal", "no tracking on the plan");
  for (const st of ["sent", "opened", "gone_quiet", "accepted", "declined"]) assert.ok(dealNextStep(has, st).why.length > 10, st);
  assert.deepEqual([dealNextStep(has, "accepted").action, dealNextStep(has, "declined").action], ["won", "lost"]);
});

test("the actions keep the card's words of 28 Nov 2026", () => {
  assert.equal(dealActionLabel("proposal", {}), "Make a proposal");
  assert.equal(dealActionLabel("proposal", { proposal_id: "x" }), "Open the proposal");
  assert.equal(dealActionLabel("measure", {}, "Measure: comes with SPARK Pro"), "Measure: comes with SPARK Pro");
  assert.equal(dealActionLabel("draft_email", {}), "Draft my next email");
  assert.equal(dealActionLabel("summarize", {}), "Summarize this deal");
});

test("RR-k4.1: the second line is email or phone, then town, then the day added", () => {
  assert.equal(addedDay("2026-11-20T15:00:00Z"), "11/20");
  assert.equal(addedDay(null), null);
  assert.equal(personSecondLine({ email: "lead.loc@example.com", town: "Urbana", created_at: "2026-11-20T10:00:00Z" }), "lead.loc@example.com · Urbana · added 11/20");
  assert.equal(personSecondLine({ email: "", phone: "(217) 555-0142", town: "Champaign", created_at: "2026-11-14T10:00:00Z" }), "(217) 555-0142 · Champaign · added 11/14");
  assert.equal(personSecondLine({ email: "l.loc@locproperties.example", company: "Loc Properties" }), "l.loc@locproperties.example · Loc Properties");
  assert.equal(personSecondLine({}), "");
});

test("RR-k4.2: the team, you first and marked, a typed owner kept; cards show the name", () => {
  const team = teamFrom({ users: [{ email: "Maya@Summit.example", fullName: "Maya Ortiz" }, { email: "owner@summit.example", full_name: "Brandon S" }, { email: "" }, { email: "maya@summit.example" }] });
  assert.deepEqual(team, [{ email: "maya@summit.example", name: "Maya Ortiz" }, { email: "owner@summit.example", name: "Brandon S" }]);
  assert.deepEqual(teamFrom([{ email: "a@x.example" }]), [{ email: "a@x.example", name: "a@x.example" }], "an array answer, no name: the email");
  assert.deepEqual(teamFrom(null), []);
  assert.deepEqual(ownerChoices(team, "OWNER@summit.example").map((o) => o.label), ["Brandon S (you)", "Maya Ortiz"]);
  assert.deepEqual(ownerChoices(team, "owner@summit.example", "rep@old.example").map((o) => o.value), ["owner@summit.example", "maya@summit.example", "rep@old.example"], "a deal saved with a typed email keeps it");
  assert.equal(defaultOwner(team, "owner@summit.example"), "owner@summit.example");
  assert.equal(defaultOwner(team, "stranger@x.example"), "", "not on the team: nobody, so round robin may pick");
  assert.equal(ownerName("MAYA@summit.example", team), "Maya Ortiz");
  assert.equal(ownerName("rep@old.example", team), "rep@old.example");
  assert.equal(ownerName("", team), null);
  assert.equal(DEAL_WORDS.dealHint, "What are you selling them?", "RR-k4.3");
});

test("RR-k2.1: the three buttons' words, and a Tour stop opens the panel it points into", () => {
  assert.equal(forecastButtonWords({ open: "$48,200", month: "$9,400", winRate: "31%" }), "Open $48,200 · this month $9,400 · win rate 31%");
  assert.equal(forecastButtonWords(null), "Forecast");
  assert.equal(renewalsButtonWords(2, 0), "2 renewals due");
  assert.equal(renewalsButtonWords(1, 1), "1 renewal due · 1 upsell suggested");
  assert.equal(renewalsButtonWords(0, 0), "Renewals and upsells");
  assert.equal(approvalsButtonWords(1), "1 waiting for your approval");
  assert.equal(panelForSelector("[data-forecast], [data-sales-board]"), "forecast");
  assert.equal(panelForSelector('[data-tour="deals-numbers"]'), "forecast");
  assert.equal(panelForSelector("[data-growth-panel], [data-sales-board]"), "renewals");
  assert.equal(panelForSelector("[data-approvals-waiting]"), "approvals");
  assert.equal(panelForSelector("[data-sales-board], [data-forecast]"), null, "only the first choice counts");
  assert.equal(panelForSelector(null), null);
});

test("RR-k2.2: the phone's stage tabs carry each stage's open count", () => {
  const tabs = stageTabs([{ id: 1, name: "Discovery" }, { id: 2, name: "Proposal" }], [{ stage_id: 1, status: "open" }, { stage_id: 1, status: "won" }, { stage_id: 2, status: "open" }, { stage_id: 1, status: "open" }]);
  assert.deepEqual(tabs, [{ key: "1", label: "Discovery", count: 2 }, { key: "2", label: "Proposal", count: 1 }]);
});
