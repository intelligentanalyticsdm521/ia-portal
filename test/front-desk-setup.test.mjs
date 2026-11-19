// test/front-desk-setup.test.mjs - Settings > OLIVER > Your apps > Front Desk setup (OLIVER app versions
// PHASE 2, approved by Brandon 19 Nov 2026; MOCKUP_OLIVER_APP_VERSIONS_2026-11-19 screens 2c and 5).
//
// What is pinned: the panel shows only when Front Desk is the picked crew app and the plan has the crew app;
// it calls the office routes (oliver-api routes/frontDesk.js) and nothing else; the pairing code is shown
// once with its time and never kept; a PIN is typed as a password and checked 4 to 6 digits, never one
// digit repeated; the lines the panel writes; the Front Desk How To (six sections, a troubleshooting
// section ending at the ticket) is in the help topics and IDA Basic knows its trouble area; the tour has a
// step for each block; and no "tenant" or em dash on the panel.
//
// MUTATION-TESTED 19 Nov 2026 (each break made on purpose, the case named went red, restored):
//   the page shows the panel for every crew version          "the panel shows only when Front Desk is picked"
//   pinLooksRight accepts 3 digits                           "a PIN is typed as a password"
//   resourceLine drops the clean-up minutes                  "the lines the panel writes"
//   the frontdesk trouble area removed from IDA Basic         "the How To and IDA Basic know the front desk"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resourceLine, pinCountLine, pinLooksRight, nextQuestionKey, optionsFromText, tabletLine, FD_WORDS } from "../src/lib/frontDeskSetup.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";
import { AREAS } from "../src/lib/idaBasic/areas.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

test("the panel shows only when Front Desk is picked and the plan has the crew app", () => {
  const page = read("src/pages/oliver/OliverAppVersionsPage.tsx");
  assert.match(page, /\{crewPicked === "front_desk" && crew\.allowed && <FrontDeskSetup \/>\}/);
  assert.match(page, /t\.key === "front_desk" \? "app-versions-front-desk"/);
});

test("the panel calls the office routes and nothing else; the code is shown once", () => {
  const p = read("src/components/oliver/FrontDeskSetup.tsx");
  const paths = [...p.matchAll(/(?:get|post|put|patch|del)<FdSetup>\(\s*[`"]([^`"]+)[`"]/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(paths)].sort(), [
    "/front-desk/form", "/front-desk/resources", "/front-desk/resources/${r.resource_id}", "/front-desk/setup",
    "/front-desk/staff/${s.worker_id}/pin", "/front-desk/tablets", "/front-desk/tablets/${t.device_id}",
  ].sort());
  assert.match(p, /It is not shown again\./);
  assert.doesNotMatch(p, /localStorage|sessionStorage/, "the code is never kept");
  assert.match(p, /type="password" inputMode="numeric"/, "a PIN is typed as a password");
});

test("a PIN is typed as a password and checked 4 to 6 digits, never one digit repeated", () => {
  assert.equal(pinLooksRight("4829"), true);
  assert.equal(pinLooksRight("482915"), true);
  for (const bad of ["482", "4829153", "48a9", "1111", ""]) assert.equal(pinLooksRight(bad), false, bad);
});

test("the lines the panel writes", () => {
  assert.equal(resourceLine({ kind: "room", name: "Suite B", cleanup_minutes: 15 }), "Suite B · 15 min clean-up");
  assert.equal(resourceLine({ kind: "room", name: "Room 1", cleanup_minutes: 0 }), "Room 1");
  assert.equal(resourceLine({ kind: "equipment", name: "Hot stone set", cleanup_minutes: 0 }), "Hot stone set");
  assert.equal(pinCountLine([{ has_pin: true }, { has_pin: false }, { has_pin: true }]), "2 of 3 team members have a PIN");
  assert.equal(pinCountLine([{ has_pin: true }]), "1 of 1 team member has a PIN");
  assert.equal(nextQuestionKey([{ key: "q1" }, { key: "q3" }]), "q2");
  assert.deepEqual(optionsFromText(" Light, Medium ,Firm,, "), ["Light", "Medium", "Firm"]);
  const fmt = () => "10:20 AM";
  assert.equal(tabletLine({ state: "waiting", pair_code_expires_at: "x" }, fmt), "Waiting for the code until 10:20 AM");
  assert.equal(tabletLine({ state: "paired", last_seen_at: "x" }, fmt), "Paired · last seen 10:20 AM");
});

test("the How To and IDA Basic know the front desk", () => {
  const t = HELP_TOPICS.find((x) => x.id === "front-desk");
  assert.ok(t, "the Front Desk How To is a help topic");
  assert.equal(t.sections.length, 6, "six sections (see the note in howto/front-desk.ts)");
  const trouble = t.sections.find((s) => s.heading.startsWith("Troubleshooting"));
  assert.match(trouble.steps.at(-1), /support ticket/);
  assert.equal(AREAS.frontdesk.section, "front-desk#troubleshooting-i-m-having-problems-with-the-front-desk-tablet");
  assert.deepEqual(t.path, ["Settings (the gear)", "OLIVER", "Your apps"]);
  const app = HELP_TOPICS.find((x) => x.id === "oliver-app-versions");
  assert.doesNotMatch(JSON.stringify(app), /Front Desk is coming next|Front Desk shows Coming next/);
});

test("the tour has a step for each block of the setup", () => {
  const c = read("src/journeys/content/oliverPages.ts");
  for (const k of ["app-versions-front-desk", "front-desk-rooms", "front-desk-pins", "front-desk-form", "front-desk-tablets"]) {
    assert.match(c, new RegExp(`data-tour="${k}"`), k);
  }
  const p = read("src/components/oliver/FrontDeskSetup.tsx");
  for (const k of ["front-desk-rooms", "front-desk-pins", "front-desk-form", "front-desk-tablets"]) assert.match(p, new RegExp(`data-tour="${k}"`), k);
});

test('no "tenant" or em dash on the panel', () => {
  const text = [read("src/components/oliver/FrontDeskSetup.tsx"), JSON.stringify(FD_WORDS)].join("\n")
    .split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
  assert.doesNotMatch(text, /—/);
  assert.doesNotMatch(text, /['"`>][^'"`<>{}\n]*\btenants?\b[^'"`<>{}\n]*['"`<]/i);
});

test("the code box goes once its tablet is paired, removed or the code ran out (found clicking 19 Nov)", async () => {
  const { codeIsDone } = await import("../src/lib/frontDeskSetup.ts");
  const until = "2026-11-19T22:32:00Z";
  const now = new Date("2026-11-19T22:20:00Z");
  assert.equal(codeIsDone({ state: "waiting" }, until, now), false);
  assert.equal(codeIsDone({ state: "paired" }, until, now), true);
  assert.equal(codeIsDone(undefined, until, now), true, "removed");
  assert.equal(codeIsDone({ state: "waiting" }, until, new Date("2026-11-19T22:33:00Z")), true);
  assert.match(read("src/components/oliver/FrontDeskSetup.tsx"), /window\.setInterval\(load, 5000\)/);
});
