// Home's weekly briefing and file library (lib/homeWeek.ts + OverviewBriefing.tsx / FilesTab.tsx, HOME_TEAM), wired to
// platform-api GET /businesses/:id/home/briefing and GET /businesses/:id/files. Written by Claude 13 Dec 2026.
// Run: node --import ./scripts/test-ts-loader.mjs --test test/home-week.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const W = await import("../src/lib/homeWeek.ts");
const OVERVIEW = readFileSync(new URL("../src/components/home/OverviewBriefing.tsx", import.meta.url), "utf8");
const FILES = readFileSync(new URL("../src/components/home/FilesTab.tsx", import.meta.url), "utf8");
const API = readFileSync(new URL("../src/lib/platformApi.ts", import.meta.url), "utf8");

const week = (over = {}) => ({ runs: 0, drafts: 17, sent: 0, approved: 1, ...over });
const manager = (over = {}) => ({
  agent: "arion", name: "ARION", roles_total: 4, roles_on: 2, problem: null, next_run_at: null, next_run_zone: null,
  week: week(), previous_week: week({ drafts: 0, approved: 0 }),
  waiting: { drafts: 25, send_days: 0, total: 25, oldest_at: null, confirmed: 25, confirmed_oldest_at: null, partial: false }, ...over,
});
const money = { on_plan: true, invoiced: null, paid: { count: 7, amount: 2833.94 }, owed: null, overdue: null };
const leads = { on_plan: true, new_leads: { count: 3, previous: 0, by_channel: [] }, found_prospects: null, new_contacts: null, waiting: { count: 4 } };

test("a manager's week: what it wrote, approved and sent, plus SPARK's leads and OLIVER's paid; a null is never a zero", () => {
  assert.equal(W.managerWeekLine(manager(), { money, leads }), "This week: 17 drafts written · 1 approved · 0 sent");
  assert.equal(W.managerWeekLine(manager({ agent: "spark" }), { money, leads }), "This week: 17 drafts written · 1 approved · 0 sent · 3 new leads");
  assert.equal(W.managerWeekLine(manager({ agent: "oliver" }), { money, leads }), "This week: 17 drafts written · 1 approved · 0 sent · $2,834 paid");
  assert.equal(W.managerWeekLine(manager({ week: week({ drafts: 1, sent: null }) }), { money, leads }), "This week: 1 draft written · 1 approved (sends could not be read)");
  assert.equal(W.managerWeekLine(manager({ week: { runs: null, drafts: null, sent: null, approved: null } }), { money, leads }), "This week's drafts, approvals and sends could not be read.");
  // r3: with every number unread, SPARK's leads are still named.
  assert.equal(W.managerWeekLine(manager({ agent: "spark", week: { runs: null, drafts: null, sent: null, approved: null } }), { money, leads: { ...leads, new_leads: null } }), "This week's drafts, approvals, sends and leads could not be read.");
  // r1: an unread number is named, and leads/paid (read on their own) stay when the activity could not be read.
  assert.equal(W.managerWeekLine(manager({ week: week({ sent: null }) }), { money, leads }), "This week: 17 drafts written · 1 approved (sends could not be read)");
  assert.equal(W.managerWeekLine(manager({ agent: "oliver", week: { runs: null, drafts: null, sent: null, approved: null } }), { money, leads }), "This week: $2,834 paid (drafts, approvals and sends could not be read)");
  // A product not on the plan adds nothing (its numbers are null).
  assert.equal(W.managerWeekLine(manager({ agent: "spark" }), { money, leads: { ...leads, on_plan: false, new_leads: null } }), "This week: 17 drafts written · 1 approved · 0 sent");
});

test("files: the mockup's line (Updated day month · size), its project tag, and who uses it", () => {
  assert.equal(W.sizeWords(1258291), "1.2 MB");
  assert.equal(W.sizeWords(655360), "640 KB");
  assert.equal(W.sizeWords(null), "");
  assert.equal(W.fileKindBadge("MARKDOWN"), "MD");
  assert.equal(W.fileKindBadge("PDF"), "PDF");
  assert.equal(W.fileKindBadge("SPREADSHEET"), "SPRE");
  assert.equal(W.fileDetail({ uploaded_at: "2026-12-02T15:00:00Z", size_bytes: 1258291 }), "Updated 2 Dec · 1.2 MB");
  assert.equal(W.fileDetail({ uploaded_at: null, size_bytes: null }), "");
  assert.equal(W.fileTag({ projects: [{ id: "p", name: "Pricing", archived: false }], sources: ["project"] }), "Pricing");
  assert.equal(W.fileTag({ projects: [{ id: "a", name: "A", archived: false }, { id: "b", name: "B", archived: false }], sources: ["project"] }), "2 projects");
  assert.equal(W.fileTag({ projects: [], sources: ["agent"] }), "Given to managers");
  assert.deepEqual(W.fileManagers({ used_by: [], used_by_known: false }), { names: "Not recorded for project files", count: "" });
  assert.deepEqual(W.fileManagers({ used_by: [{ agent: "arion", name: "ARION" }], used_by_known: true }), { names: "ARION", count: "1 manager" });
  assert.deepEqual(W.fileManagers({ used_by: [{ agent: "arion", name: "ARION" }, { agent: "spark", name: "SPARK" }], used_by_known: true }), { names: "ARION · SPARK", count: "2 managers" });
});

test("GUARD the screens read the real routes and never show a placeholder or sample", () => {
  assert.match(API, /\/businesses\/\$\{encodeURIComponent\(params\.tenantId\)\}\/home\/briefing/);
  assert.match(API, /\/businesses\/\$\{encodeURIComponent\(params\.tenantId\)\}\/files/);
  // IDA recommends: the first recommendation with its why, Review (its route) and Ask IDA why; [] says so plainly.
  assert.match(OVERVIEW, /<Link to=\{first\.route\}[\s\S]{0,200}Review recommendation<\/Link>/);
  assert.match(OVERVIEW, /Ask IDA why/);
  assert.match(OVERVIEW, /week\.unread\.map/);
  assert.doesNotMatch(OVERVIEW, /once the weekly briefing is connected/);
  // Files: the library, its managers card and the API's note; the first build's links stay (Gate D).
  assert.match(FILES, /useHomeFiles\(\)/);
  assert.match(FILES, /data-home-files-library/);
  assert.match(FILES, /Managers using each file/);
  assert.match(FILES, /data\.used_by_note/);
  assert.match(FILES, /Add a file in a project/);
  assert.match(FILES, /data-home-files-open-done/);
  assert.match(FILES, /data-home-files-storage/);
  // r1: Show more adds a bounded step; incomplete reads never say "No files yet"; an answer missing fields is refused.
  // r2: pages of 8 (both cards), reset on a business switch; rows switch whole between one row and one column.
  assert.match(FILES, /files\.slice\(at \* FILES_PER_PAGE, \(at \+ 1\) \* FILES_PER_PAGE\)/);
  assert.match(FILES, /useEffect\(\(\) => \{ setPage\(0\); \}, \[data\?\.business_id\]\)/);
  assert.match(FILES, /flex-col items-start gap-2[^"]*\[@container\(min-width:420px\)\]:flex-row/);
  assert.match(OVERVIEW, /rec\.partial && /);
  assert.match(OVERVIEW, /week\.managers/);
  assert.match(FILES, /filesPartial\s*\? "No files in what could be read\."/);
  assert.match(OVERVIEW, /week\.unread\.length \? RECOMMENDATIONS_NONE_PARTIAL : RECOMMENDATIONS_NONE/);
  assert.match(OVERVIEW, /first\.partial && /);
  const B = "a0000001-0000-0000-0000-000000000001";
  assert.equal(W.isBriefing({ recommendations: [], managers: [] }, B), false);
  assert.equal(W.isFileLibrary({ files: [] }, B), false);
  assert.equal(W.isFileLibrary({ business_id: B, files: [], unread: [], counts: { total: 0 }, used_by_note: "" }, B), true);
  assert.equal(W.isFileLibrary({ business_id: "someone-else", files: [], unread: [], counts: {} }, B), false, "another business's answer is refused");
  const file = { id: "f", name: "a.pdf", kind: "PDF", size_bytes: 1, uploaded_at: null, used_by_known: false, sources: ["project"], projects: [{ id: "p", name: null, archived: false }], used_by: [] };
  assert.equal(W.isFileLibrary({ business_id: B, files: [file], unread: [], counts: { total: 1 } }, B), true);
  assert.equal(W.isFileLibrary({ business_id: B, files: [{ ...file, kind: 3 }], unread: [], counts: {} }, B), false);
  assert.equal(W.isFileLibrary({ business_id: B, files: [{ ...file, projects: [null] }], unread: [], counts: {} }, B), false);
  assert.equal(W.isFileLibrary({ business_id: B, files: [], unread: [], counts: {}, storage: { warning: {} } }, B), false, "r3: a malformed storage line is refused");
  assert.equal(W.isFileLibrary({ business_id: B, files: [], unread: [], counts: { total: "3" } }, B), false);
  assert.match(FILES, /\{pages > 1 && pagesNav\(\)\}[\s\S]{0,40}data\.used_by_note/);
  assert.match(FILES, /aria-disabled=\{at >= pages - 1\} onClick=\{\(\) => \{ if \(at < pages - 1\) setPage\(at \+ 1\); \}\}/);
  assert.doesNotMatch(FILES, / disabled=\{at/);
  // r4: one live region for the page range; a partial file read says "of N read"; contract types enforced.
  assert.equal((FILES.match(/aria-live="polite"/g) || []).length, 1);
  // UAT click 13 Dec: a manager its plan holds says so on Team briefing and under its standing work, never "Working".
  assert.match(OVERVIEW, /held \? \{ \.\.\.m, status: "Check" as ManagerStatus, line: held \} : m/);
  const HELD = readFileSync(new URL("../src/hooks/useAgentPlanHeld.ts", import.meta.url), "utf8");
  assert.match(HELD, /st === "needs_plan" \? needsPlanWords\(a, s\?\.needs\)/);
  assert.match(OVERVIEW, /const planHeld = useAgentPlanHeld\(\)/);
  // UAT click 13 Dec: Needs your OK says Loading (no count) until its first read, never "Nothing" before it has read.
  assert.match(OVERVIEW, /badge=\{loaded \? <span/);
  assert.match(OVERVIEW, /\{!loaded && failures\.length === 0 \? \(/);
  assert.match(OVERVIEW, /failures\.length \? null : <p className=\{QUIET\}>\{NEEDS_OK_EMPTY\}<\/p>/);
  const WORK = readFileSync(new URL("../src/components/home/WorkTab.tsx", import.meta.url), "utf8");
  assert.match(WORK, /held \? "Waiting" : "On"/);
  assert.match(OVERVIEW, /data-home-doing-held=\{agent\}/);
  // r8: a payment under a dollar never reads as $0.
  assert.equal(W.moneyWords(0.4), "$0.40");
  assert.equal(W.moneyWords(0), "$0");
  assert.equal(W.moneyWords(2834), "$2,834");
  // r7: the empty library blames only a file source; manager and Team rows switch whole to one column when narrow.
  assert.doesNotMatch(FILES, /unreadFiles/);
  assert.match(FILES, /flex-col items-start gap-1 \[@container\(min-width:320px\)\]:flex-row/);
  assert.match(OVERVIEW, /flex flex-col items-start gap-1 rounded-md hover:bg-gray-50 \[@container\(min-width:320px\)\]:flex-row/);
  assert.match(FILES, /filesPartial \? " read" : ""/);
  assert.equal(W.isFileLibrary({ business_id: B, files: [], unread: [], counts: { total: -1 } }, B), false);
  assert.equal(W.isFileLibrary({ business_id: B, files: [], unread: [], counts: {} }, B), false, "a missing total is refused");
  assert.equal(W.isFileLibrary({ business_id: B, files: [{ ...file, projects: [{ id: "p", name: null }] }], unread: [], counts: { total: 1 } }, B), false, "a project without archived is refused");
  const brief = { business_id: B, week: { label: "Mon 7 Dec to Sun 13 Dec" }, recommendations: [], managers: [manager()], unread: [], money, leads };
  assert.equal(W.isBriefing({ ...brief, recommendations: [{ id: "x", title: "t", why: "w", route: "/r", product: "ida", partial: null }] }, B), false);
  assert.equal(W.isBriefing(brief, B), true);
  assert.equal(W.isBriefing({ ...brief, managers: [manager({ week: {} })] }, B), false, "a manager's week without its numbers is refused");
  // r5: counts are whole and not negative; a paid amount is finite.
  assert.equal(W.isBriefing({ ...brief, managers: [manager({ week: week({ drafts: -1 }) })] }, B), false);
  assert.equal(W.isBriefing({ ...brief, managers: [manager({ week: week({ sent: 1.5 }) })] }, B), false);
  assert.equal(W.isBriefing({ ...brief, managers: [manager({ roles_on: 5 })] }, B), false);
  assert.equal(W.isBriefing({ ...brief, money: { ...money, paid: { count: 1, amount: Infinity } } }, B), false);
  assert.equal(W.isBriefing({ ...brief, leads: { ...leads, new_leads: { count: -2, previous: 0, by_channel: [] } } }, B), false);
  // r6: a recommendation's count must be there (a whole count or null); a file size is a whole count or null; the
  // Files heading and pages count the same rows.
  assert.equal(W.isBriefing({ ...brief, recommendations: [{ id: "x", title: "t", why: "w", route: "/r", product: "ida" }] }, B), false);
  assert.equal(W.isBriefing({ ...brief, recommendations: [{ id: "x", title: "t", why: "w", route: "/r", product: "ida", count: null }] }, B), true);
  assert.equal(W.isFileLibrary({ business_id: B, files: [{ ...file, size_bytes: -5 }], unread: [], counts: { total: 1 } }, B), false);
  assert.equal(W.isFileLibrary({ business_id: B, files: [{ ...file, size_bytes: 1.5 }], unread: [], counts: { total: 1 } }, B), false);
  assert.match(FILES, /Your files\{data && files\.length \? ` \(\$\{files\.length\}/);
  assert.equal(W.isBriefing({ ...brief, recommendations: [{ id: "x", title: "t", route: "/r", product: "ida" }] }, B), false, "a recommendation without its why is refused");
  assert.equal(W.isBriefing({ ...brief, recommendations: [{ id: "x", title: "t", why: "w", route: "/r", product: "ida", partial: "yes" }] }, B), false);
  // SPARK leads / OLIVER payments that could not be read are named on the row.
  assert.equal(W.managerWeekLine(manager({ agent: "spark" }), { money, leads: { ...leads, new_leads: null } }), "This week: 17 drafts written · 1 approved · 0 sent (leads could not be read)");
  assert.equal(W.briefingTeamStatus(manager()).status, "Working");
  assert.equal(W.briefingTeamStatus(manager({ roles_on: 0 })).line, "0 of 4 roles switched on");
  const HOOK2 = readFileSync(new URL("../src/hooks/useHomeWeek.ts", import.meta.url), "utf8");
  assert.match(HOOK2, /held\.key === businessId \?/);
  assert.doesNotMatch(FILES, /shared library is built/);
  // An older server (404) is said plainly, not "Request failed (404)".
  const HOOK = readFileSync(new URL("../src/hooks/useHomeWeek.ts", import.meta.url), "utf8");
  assert.match(HOOK, /status === 404 \? missing : apiErrorMessage\(err\)/);
});

test("UAT click 13 Dec: At a glance says nothing about a score until its read is done", async () => {
  const { scoreChips } = await import("../src/pages/command/CommandDashboard.tsx").catch(() => ({}));
  const SRC = readFileSync(new URL("../src/pages/command/CommandDashboard.tsx", import.meta.url), "utf8");
  assert.match(SRC, /const why = shown != null \|\| busy \? null : lost \? .* : off \? .* : noScoreWhy\(key\);/);
  assert.match(SRC, /c\.score \?\? \(c\.reading \? "…" : "-"\)/);
  assert.match(SRC, /c\.score == null && !c\.reading && <span/);
  if (scoreChips) {
    const chips = scoreChips(null, { show: false, score: null }, new Set(["pulse", "arion", "spark", "oliver", "argus"]));
    assert.ok(chips.every((c) => c.reading === true && c.why === null));
    assert.ok(scoreChips(null).every((c) => !c.reading && typeof c.why === "string"));
  }
});

test("UAT click 13 Dec: the usage pill says the plan needs Pro, never 'AI usage: Pro'; no 'AI usage::'", () => {
  const B = readFileSync(new URL("../src/components/ArgusBalanceBadge.tsx", import.meta.url), "utf8");
  assert.match(B, /none \? 'AI needs Pro'/);
  assert.doesNotMatch(B, /AI usage: Pro'|AI usage:: /);
});

test("Codex live grade 13 Dec: a recommendation into Needs your OK names the AI-app batches its count leaves out", async () => {
  const { recommendationHandoffNote } = await import("../src/lib/homeWeek.ts");
  assert.equal(recommendationHandoffNote("/app/overview?home=work&chip=needs", 1), "Not counted here: 1 batch from your own AI apps, also waiting in Work.");
  assert.match(recommendationHandoffNote("/app/overview?home=work&chip=needs", 2), /2 batches/);
  assert.equal(recommendationHandoffNote("/app/overview?home=work&chip=needs", 0), null);
  assert.equal(recommendationHandoffNote("/app/services/oliver_invoices", 3), null);
  const O = readFileSync(new URL("../src/components/home/OverviewBriefing.tsx", import.meta.url), "utf8");
  assert.match(O, /first && loaded \? recommendationHandoffNote\(first\.route, items\.filter\(\(i\) => i\.action\.kind === "batch"\)\.length\)/);
});

test("UAT click 13 Dec: a client timeout reads as words, never 'Request to platform-api timed out after 20000ms'", async () => {
  const { apiErrorMessage, TIMED_OUT_WORDS } = await import("../src/lib/apiErrorMessage.ts");
  for (const svc of ["platform-api", "arion-api"]) {
    assert.equal(apiErrorMessage(Object.assign(new Error(`Request to ${svc} timed out after 20000ms`), { status: 0 })), TIMED_OUT_WORDS);
  }
  assert.equal(apiErrorMessage(new Error("Some other sentence.")), "Some other sentence.");
});

test("Codex live grade r2: a failed score read says 'Could not be read', never 'Needs a month of …'", async () => {
  const { scoreChips, SCORE_UNREAD_WORDS } = await import("../src/pages/command/CommandDashboard.tsx");
  const chips = scoreChips(null, { show: false, score: null }, new Set(), new Set(["arion", "pulse", "argus"]));
  const arion = chips.find((c) => c.key === "arion");
  assert.equal(arion.failed, true);
  assert.match(arion.why, /could not be read/);
  assert.equal(chips.find((c) => c.key === "spark").failed, undefined);
  assert.equal(SCORE_UNREAD_WORDS, "Could not be read");
  const H = readFileSync(new URL("../src/hooks/useArionInsightsPayload.ts", import.meta.url), "utf8");
  assert.match(H, /if \(!cancelled && status !== 403 && status !== 404\) setFailed\(true\);/);
  assert.match(H, /if \(!cancelled && status === 403\) setNotOnPlan\(true\);/);
  const off = scoreChips(null, { show: false, score: null }, new Set(), new Set(), new Set(["arion"])).find((c) => c.key === "arion");
  assert.equal(off.notOnPlan, true);
  assert.match(off.why, /not on this business's plan/);
});

test("Codex live grade r3: Pulse and ARGUS show no number while a source is reading or failed", async () => {
  const { scoreChips } = await import("../src/pages/command/CommandDashboard.tsx");
  const pulse = { pulse: 61, components: { arion: null, spark: 58, oliver: 59, argus: 60 } };
  const reading = scoreChips(pulse, { show: false, score: null }, new Set(["arion", "pulse", "argus"]));
  for (const k of ["pulse", "argus"]) { const c = reading.find((x) => x.key === k); assert.equal(c.score, null); assert.equal(c.reading, true); }
  assert.equal(reading.find((x) => x.key === "spark").score, 58);
  const failed = scoreChips(pulse, { show: false, score: null }, new Set(), new Set(["arion", "pulse", "argus"]));
  for (const k of ["pulse", "argus"]) { const c = failed.find((x) => x.key === k); assert.equal(c.score, null); assert.equal(c.failed, true); }
  const off = scoreChips(pulse, { show: false, score: null }, new Set(), new Set(), new Set(["arion"]));
  assert.equal(off.find((x) => x.key === "pulse").score, 61);
  assert.equal(off.find((x) => x.key === "arion").notOnPlan, true);
});

test("Codex live grade r4: At a glance money numbers say reading or could-not-be-read, never a silent '-'", async () => {
  const { invoicingStripItems, moneyUnreadWords } = await import("../src/pages/command/CommandDashboard.tsx");
  const reading = invoicingStripItems(null, null, { today: "reading", billing: "reading" });
  assert.ok(reading.every((i) => i.value === "…"));
  assert.ok(invoicingStripItems(null, null).every((i) => i.value === "-"));
  assert.equal(moneyUnreadWords({ today: "done", billing: "done" }), null);
  assert.equal(moneyUnreadWords({ today: "failed", billing: "done" }), "Late and Requests could not be read. Reload the page to read it again.");
  assert.match(moneyUnreadWords({ today: "failed", billing: "failed" }), /^Owed and To send and Late and Requests could not be read\. Reload the page to read them again\.$/);
});

test("Codex live grade r5: a repeat money read clears the last totals first", () => {
  const S = readFileSync(new URL("../src/pages/command/CommandDashboard.tsx", import.meta.url), "utf8");
  assert.match(S, /setToday\(null\);\s*setBilling\(null\);\s*setReads\(\{ today: "reading", billing: "reading" \}\);/);
});

test("UAT click 13 Dec + Codex r6: At a glance reads get 25 s, superseded reads never write, late answers fill in", async () => {
  const { GLANCE_READ_DEADLINE_MS } = await import("../src/pages/command/CommandDashboard.tsx");
  assert.equal(GLANCE_READ_DEADLINE_MS, 25000);
  const S = readFileSync(new URL("../src/pages/command/CommandDashboard.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(S, /withDeadline|Promise\.race/);
  assert.match(S, /\(t\) => \{ if \(live\) \{ setToday\(t\); setReads\(\(r\) => \(\{ \.\.\.r, today: "done" \}\)\); \} \}/);
  assert.match(S, /\(b\) => \{ if \(live\) \{ setBilling\(b\); setReads\(\(r\) => \(\{ \.\.\.r, billing: "done" \}\)\); \} \}/);
  assert.match(S, /today: r\.today === "reading" \? "failed" : r\.today/);
  assert.match(S, /return \(\) => \{ live = false; clearTimeout\(timer\); \};/);
  assert.match(S, /const f = new Set<string>\(late \? pending : \[\]\);/);
});

test("Codex live grade r7: a business switch reads the money again", () => {
  const S = readFileSync(new URL("../src/pages/command/CommandDashboard.tsx", import.meta.url), "utf8");
  assert.match(S, /\}, \[hasOliver, oliver\.ready, moneyBusiness\]\);/);
});

test("Codex live grade r8: the first render after a switch never shows the last business's money", () => {
  const S = readFileSync(new URL("../src/pages/command/CommandDashboard.tsx", import.meta.url), "utf8");
  assert.match(S, /const ownMoney = moneyFor === \(moneyBusiness \?\? null\);/);
  assert.match(S, /invoicingStripItems\(shownToday, shownBilling, shownReads\)/);
  assert.match(S, /phoneMoneyLinks\(shownToday, shownBilling\)/);
  assert.doesNotMatch(S, /invoicingStripItems\(today, billing/);
});

test("UAT click 13 Dec: a decision on an agent page keeps its words and makes Home's Needs list read again", async () => {
  const { createNeedsStore, needsStoreFor, markNeedsStale, forgetNeedsStores } = await import("../src/lib/idaNeedsYou.ts");
  forgetNeedsStores();
  const s = needsStoreFor("biz-1");
  assert.equal(s.get().loaded, false);
  markNeedsStale("biz-1"); // not loaded: nothing to do
  assert.equal(s.get().loaded, false);
  assert.equal(typeof createNeedsStore().stale, "function");
  const N = readFileSync(new URL("../src/hooks/useNeedsYou.ts", import.meta.url), "utf8");
  assert.equal((N.match(/markNeedsStale\(businessId\);/g) || []).length, 2);
  const L = readFileSync(new URL("../src/components/argus/team/NeedsYouList.tsx", import.meta.url), "utf8");
  assert.match(L, /onDecide=\{decideAndSay\}/);
  assert.match(L, /data-needs-last-said/);
  const S = readFileSync(new URL("../src/lib/idaNeedsYou.ts", import.meta.url), "utf8");
  assert.match(S, /stale: \(\) => \{ if \(state\.loaded\) set\(\{ loaded: false, readAt: 0 \}\); \},/);
});

test("UAT click 13 Dec: OLIVER - Scheduling says 'Always asks you before it assigns anyone' once", () => {
  const B = readFileSync(new URL("../src/components/argus/team/RoleBanner.tsx", import.meta.url), "utf8");
  assert.match(B, /!\(st\.control === "door" && p\.doorSaysMode\)/);
  const A = readFileSync(new URL("../src/pages/argus/ArgusAgentPage.tsx", import.meta.url), "utf8");
  assert.match(A, /doorSaysMode=\{doorList\.length === 1 && !doorList\[0\]\.label && !!job\?\.lock_words\}/);
});

test("UAT click 13 Dec: Home > Work's Needs pane is a flex column, so its list scrolls inside it", () => {
  const W = readFileSync(new URL("../src/components/home/WorkTab.tsx", import.meta.url), "utf8");
  assert.match(W, /<div className="md:flex md:h-\[70vh\] md:min-h-0 md:flex-col" data-home-work-needs>/);
});

test("UAT 390px click 13 Dec: the five Home tabs fit one row on a phone", () => {
  const H = readFileSync(new URL("../src/components/home/HomeTeam.tsx", import.meta.url), "utf8");
  assert.match(H, /className="inline-flex min-h-\[44px\] items-center gap-1\.5 px-2\.5 py-2 text-sm font-medium border-b-2 -mb-px sm:px-4"/);
});
