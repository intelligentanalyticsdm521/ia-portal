// The four missing controls (Brandon 16 Nov 2026: "these are defects, correct so we need a way to get this done
// and get IDA updated"), found by the help coverage pass (knowledge-base projects/HELP_COVERAGE_2026-11-16.md):
//   D-MISSING-REMOVE-TEAM-MEMBER   Team Members: Remove on a person's row, asked first
//   D-MISSING-WORKER-INACTIVE      Workers: the card's Remove from the crew (Make inactive, Make active again, Delete)
//   D-SOCIAL-CHANNELS-NO-ENTRY     Social Hub: Social channels beside + New post; a Settings tile
//   D-MISSING-CLOSE-ACCOUNT        Account menu > Business settings > Close account
// and Gate B: the How Tos no longer send people to a ticket for these, the Tour and Self Guided know them,
// and IDA Basic answers them (the checker's bank, test/ida-basic-checker.test.mjs).
//
// MUTATIONS (each broken on purpose, the catching test named):
//   M1 Remove shown on your own row                 -> "team: Remove is on every row but your own, and asks first"
//   M2 closeNameMatches always true                 -> "close: the name must match"
//   M3 the Social Hub header link removed           -> "social: Social channels sits beside + New post"
//   M4 Delete offered whatever the history          -> "workers: Delete only when the worker has no history"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { closeNameMatches } from "../src/pages/settings/CloseAccountTab.tsx";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const noDash = (s) => !/[–—]/.test(s);

test("team: Remove is on every row but your own, and asks first", () => {
  const src = read("src/pages/settings/PlatformTeamAccess.tsx");
  assert.match(src, /\{u\.isSelf \? null : confirmRemoveId === u\.userId \?/, "never on your own row; the row asks first");
  const btn = src.slice(src.indexOf('data-tour="team-remove"'), src.indexOf("Remove\n", src.indexOf('data-tour="team-remove"')));
  assert.match(btn, /onClick=\{\(\) => \{ setConfirmRemoveId\(u\.userId\); setRemoveMsg\(null\); \}\}/, "Remove only opens the question");
  assert.ok(!/removeUser\(/.test(btn), "Remove never removes by itself");
  assert.match(src, /onClick=\{\(\) => removeUser\(u\)\}[\s\S]{0,300}Yes, remove/);
  assert.match(src, /They lose access to this business right away\. Their work stays, still under their name\./);
  const api = read("src/lib/platformApi.ts");
  const fn = api.slice(api.indexOf("export async function removeTenantUser"), api.indexOf("export async function updateTenantUserProducts"));
  assert.match(fn, /\/tenant-users\/\$\{encodeURIComponent\(params\.userId\)\}`/);
  assert.match(fn, /method: 'DELETE'/);
  assert.match(fn, /b\.message === 'string' \? b\.message/, "the server's own sentence reaches the screen");
});

test("workers: the card ends with Remove from the crew, for a worker already on the list", () => {
  const src = read("src/pages/oliver/OliverWorkersPage.tsx");
  assert.match(src, /\{!isNew && \(\n\s+<WorkerRemovalPanel/);
  assert.match(src, /api=\{\{ get, post, patch, put, del \}\}/);
  const panel = src.slice(src.indexOf("function WorkerRemovalPanel"), src.indexOf("// On-site flow Phase C (G9)"));
  assert.match(panel, /api\.get<WorkerRemoval>\(`\/workers\/\$\{workerId\}\/removal`\)/);
  assert.match(panel, /`\/workers\/\$\{workerId\}\/\$\{kind === "inactive" \? "deactivate" : "reactivate"\}`/);
  assert.match(panel, /api\.del<\{ message\?: string \}>\(`\/workers\/\$\{workerId\}`\)/);
  assert.match(panel, /Yes, make inactive/);
  assert.match(panel, /Yes, delete/);
  assert.match(panel, /This can't be undone\./);
  for (const m of panel.match(/"[^"\n]{20,}"/g) || []) assert.ok(noDash(m) && !/tenant/i.test(m), m);
});

test("workers: Delete only when the worker has no history", () => {
  const panel = read("src/pages/oliver/OliverWorkersPage.tsx");
  assert.match(panel, /\{info\.can_delete && \(\n\s+<Button variant="danger" onClick=\{\(\) => setAsking\("delete"\)\} data-tour="worker-delete">Delete<\/Button>/);
  assert.match(panel, /\{info && !info\.can_delete && !asking && \(/, "otherwise the sentence says why");
});

test("social: Social channels sits beside + New post, and is a Settings tile", () => {
  const src = read("src/pages/myBrand/SocialCalendarPage.tsx");
  // RR-a5.3 (28 Nov 2026): the header's actions are one list, the same on every tab.
  const actions = src.slice(src.indexOf("const headerActions = ("), src.indexOf("const statusFilterRow = ("));
  assert.match(actions, /<Link\s+to="\/app\/services\/my_brand_social_channels"\s+data-tour="social-channels-link"/);
  assert.match(actions, />\s+Social channels\s+<\/Link>/);
  const tiles = read("src/pages/settings/SettingsRoutes.tsx");
  assert.match(tiles, /\{ to: '\/app\/services\/my_brand_social_channels', label: 'Social Channels'/);
});

test("close: Account menu > Business settings > Close account, a route, a tile", () => {
  const menu = read("src/components/AccountMenu.tsx");
  const business = menu.slice(menu.indexOf('<MenuSection label="Business settings">'), menu.indexOf("</MenuSection>", menu.indexOf('<MenuSection label="Business settings">')));
  assert.match(business, /to="\/app\/settings\/close-account"[\s\S]{0,120}label="Close account"/);
  assert.match(read("src/App.tsx"), /<Route path="settings\/close-account" element=\{<CloseAccountSettingsPage \/>\} \/>/);
  assert.match(read("src/pages/settings/SettingsRoutes.tsx"), /\{ to: '\/app\/settings\/close-account', label: 'Close account'/);
});

test("close: the name must match (case, spaces and curly quotes do not matter)", () => {
  assert.ok(closeNameMatches("  green check  LAWN", "Green Check Lawn"));
  assert.ok(closeNameMatches("Joe’s Plumbing", "Joe's Plumbing"));
  assert.ok(!closeNameMatches("Green Check", "Green Check Lawn"));
  assert.ok(!closeNameMatches("", ""));
});

test("close: the page offers the export first, says what happens, and the button waits for the name", () => {
  const src = read("src/pages/settings/CloseAccountTab.tsx");
  const order = ['data-tour="close-account-export"', 'data-tour="close-account-what-happens"', 'data-tour="close-account-confirm"'];
  let last = -1;
  for (const o of order) { const i = src.indexOf(o); assert.ok(i > last, o); last = i; }
  assert.match(src, /post<[^>]+>\("\/data-privacy\/export", \{\}\)/);
  assert.match(src, /post\("\/data-privacy\/close-account", \{ confirm_name: typed \}\)/);
  assert.match(src, /disabled=\{!matches \|\| busy\}/);
  assert.match(src, /\{!state\.can_close \? \(/, "a person who may not close reads why, with no form");
  assert.match(src, /except records the law makes us keep, such as billing records/);
  for (const m of src.match(/>[^<>{}\n]{12,}</g) || []) assert.ok(noDash(m) && !/tenant|stripe/i.test(m), m);
});

test("Gate B: the How Tos say the new buttons, never 'no button' or a ticket for these jobs", () => {
  const team = read("src/help/howto/team-roles-agency.ts");
  assert.match(team, /press Remove at the end of their row/);
  assert.match(team, /heading: "Troubleshooting: team members and access"/);
  const jobs = read("src/help/howto/jobs-scheduling.ts");
  assert.match(jobs, /Remove from the crew, and press Make inactive/);
  assert.ok(!/There is no Delete button for a worker/.test(jobs));
  const plans = read("src/help/howto/choose-your-plans.ts");
  assert.match(plans, /Business settings → Close account/);
  assert.ok(!/There is no single Close my account button/.test(plans));
  const social = read("src/help/howto/creative-studio-posts.ts");
  assert.match(social, /press Social channels at the top, beside \+ New post/);
  for (const f of [team, jobs, plans, social]) assert.ok(!/no button to delete a person|ask IDA \\"remove a worker\\"/.test(f));
});

test("Gate B: Tour and Self Guided know each new control; the help index names Close account", () => {
  const acct = read("src/journeys/content/accountPages.ts");
  assert.match(acct, /targetSelector: '\[data-tour="team-remove"\]', advance: "next"/, "the practice points at Remove, never presses it");
  assert.match(acct, /export const CLOSE_ACCOUNT_STEP/);
  assert.match(acct, /CLOSE_ACCOUNT_STEP,/);
  assert.ok(!/close-account-button"\]', advance: "click"/.test(acct), "the practice never presses Close account");
  assert.match(read("src/journeys/content/arionPages.ts"), /targetSelector: '\[data-tour="social-channels-link"\]'/);
  assert.match(read("src/journeys/content/oliverPages.ts"), /Remove from the crew at the end of their card/);
  const index = read("src/help/helpIndex.json");
  assert.match(index, /"settings_close_account"/);
});

test("IDA Basic: the checker's bank asks about each new control, one 'I'm having problems' each", () => {
  const bank = JSON.parse(read("test/fixtures/ida-basic-questions.json")).questions;
  const want = {
    "team-roles-agency#steps-change-someone-s-role-or-remove-their-access": "trouble:team",
    "jobs-scheduling#steps-remove-a-worker-from-the-crew": "trouble:jobs",
    "choose-your-plans#steps-close-your-account": "trouble:account",
    "creative-studio-posts#steps-disconnect-a-social-channel": "trouble:social",
  };
  for (const [section, trouble] of Object.entries(want)) {
    assert.ok(bank.filter((q) => q.expect === section).length >= 2, section);
    assert.ok(bank.some((q) => q.expect === trouble && /^I'm having problems/.test(q.q)), trouble);
  }
});
