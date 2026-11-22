// test/profit-plan-render.test.mjs - Ledger & Reporting > Insights > Profit plan, RENDERED and clicked in jsdom
// (IDA Ultra's Profit Analyst, approved 17 Nov 2026, MOCKUP_IDA_ULTRA_PROFIT_ANALYST_2026-11-17).
//
// esbuild bundles the real ProfitPlanPage; React draws it into jsdom. The server is faked: the STELLA client
// (hooks/useStellaApi) is a recorder that answers each /profit-plan path as API_CONTRACT.md says. The test opens
// each tab by its button, presses Approve, Skip (with a reason), Undo and Change, opens a job type from the
// ranking, changes a minute and a radio on How it's counted, and reads what the screen says and what was sent.
// This is the code's own check; it is not a walk in the browser.
//
// MUTATION CHECKS (broken on purpose, seen red, restored):
//   R1 Skip sends no reason                                   -> "Your plan: Approve, Skip with a reason, Undo, Change" RED
//   R2 saving a setting does not re-read GET /profit-plan     -> "How it's counted: saving re-reads the numbers" RED
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import "./helpers/closeMessageChannels.mjs";

const ROOT = new URL("../", import.meta.url);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/services/stella_ia_insights_books_plan" });
for (const k of ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "HTMLSelectElement", "Node", "Event", "MouseEvent", "KeyboardEvent", "FocusEvent", "localStorage", "getComputedStyle", "CustomEvent"]) {
  if (globalThis[k] === undefined) globalThis[k] = k === "window" ? dom.window : dom.window[k];
}
// Node has its own CustomEvent; the page's events (openAskArgus) must be jsdom's to reach window.
globalThis.CustomEvent = dom.window.CustomEvent;
dom.window.scrollTo = () => {};
dom.window.matchMedia = dom.window.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
globalThis.matchMedia = dom.window.matchMedia;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const STUBS = {
  "hooks/useStellaApi": "export function useStellaApi() { return globalThis.__STELLA; }",
};

const TYPES = [
  { key: "install", name: "Landscape install", jobs: 11, ranked: true, rank: 1, tooFew: false, revenue: 30250, avgPrice: 2750, crewPay: 5454, costs: 9680, mileage: 126, cardFees: 877, leadSpend: 610, overhead: 3486, returnCost: 0, profit: 10017, profitPerHour: 30, profitPerJob: 911, margin: 33, effortHours: 333.9, effortPerJob: 30.35, crewHours: 286, crewPerJob: 26, driveHours: 9, sellHours: 29.4, officeHours: 1.5, returnHours: 8, calls: 58, emails: 84, visits: 17, touchesPerWin: 14.5, quotes: 19, quotesWon: 11, quotesLost: 8, winPct: 58, daysToPaid: 34, hoursLogged: { n: 11, of: 11 }, driveRecorded: { n: 11, of: 11 }, driveEstimated: 0, oldMarginPct: 83 },
  { key: "oneoff", name: "One-time mow", jobs: 58, ranked: true, rank: 2, tooFew: false, revenue: 5220, avgPrice: 90, crewPay: 1818, costs: 310, mileage: 448, cardFees: 151, leadSpend: 910, overhead: 1684, returnCost: 0, profit: -101, profitPerHour: -0.63, profitPerJob: -2, margin: -2, effortHours: 161, effortPerJob: 2.78, crewHours: 68, crewPerJob: 1.2, driveHours: 29, sellHours: 53.8, officeHours: 6.5, returnHours: 4, calls: 236, emails: 174, visits: 0, touchesPerWin: 7.1, quotes: 142, quotesWon: 58, quotesLost: 84, winPct: 41, daysToPaid: 12, hoursLogged: { n: 52, of: 58 }, driveRecorded: { n: 31, of: 58 }, driveEstimated: 27, oldMarginPct: 77 },
  { key: "gutter", name: "Gutter cleaning", jobs: 3, ranked: false, rank: null, tooFew: true, revenue: 600, avgPrice: 200, crewPay: 100, costs: 0, mileage: 0, cardFees: 0, leadSpend: 0, overhead: 0, returnCost: 0, profit: 500, profitPerHour: 50, profitPerJob: 166, margin: 83, effortHours: 10, effortPerJob: 3.3, crewHours: 8, crewPerJob: 2.6, driveHours: 1, sellHours: 1, officeHours: 0, returnHours: 0, calls: 1, emails: 1, visits: 0, touchesPerWin: 0.7, quotes: 3, quotesWon: 3, quotesLost: 0, winPct: 100, daysToPaid: null, hoursLogged: { n: 3, of: 3 }, driveRecorded: { n: 3, of: 3 }, driveEstimated: 0, oldMarginPct: null },
];
const PAGE = () => ({
  enabled: true, locked: false,
  period: { from: "2025-12-01", to: "2026-11-30", label: "Dec 2025 to Nov 2026" },
  checked: { on: "2026-11-01", next: "2026-12-01" },
  noJobs: false, noJobsWords: "The Finance Manager needs finished jobs in Operations to work out what each kind of job earns.",
  settings: { minutes: { call: 10, email: 5, visit: 45, reminder: 5, schedule: 4 }, overhead: "hours", drive: "estimate", minJobs: 8 },
  totals: { revenue: 96170, profit: 30538, profitPct: 32, effortHours: 1601, profitPerHour: 19.07 },
  headline: { sentences: ["Landscape installs earn about $30 for every hour of work they take.", "One-time mows earn nothing (-$0.63 an hour)."], small: "One spring cleanup takes about 5 hours of work all in and earns $120." },
  types: TYPES,
  sure: { hoursLogged: { n: 648, of: 688 }, driveRecorded: { n: 444, of: 688 }, driveMode: "estimate", notSet: { n: 2 } },
  privacyLine: "Only your business's numbers. Never another IDA customer's.",
});
const STEP = (o) => ({ id: "s1", rank: 1, title: "Raise the one-time mow price to a $125 minimum", why: "One-time mows earn -$0.63 an hour of work.", worth: "+$1,500 to +$2,700 a year", worthNote: "from your own quotes", effort: "10 minutes of your time", who: "Office Manager", planName: "Office plan", know: "One-time mow profit per hour above $15 by 1 March", typeKey: "oneoff", asksOnceMore: true, status: "open", skipReason: null, handedTo: [], checklist: false, doneAt: null, ...o });
const PLAN = () => ({
  enabled: true, locked: false,
  plan: { id: "p1", monthLabel: "December", approvedCount: 0, total: 2, intro: "IDA read every manager's findings and ranked the steps.", usageWords: "This plan used about 2% of this month's IDA usage.",
    steps: [STEP({}), STEP({ id: "s2", rank: 2, title: "Offer spring cleanups in February", who: "Growth Analyst", planName: "Growth plan", asksOnceMore: false, typeKey: "install", checklist: true })] },
  lastMonth: { monthLabel: "November", steps: [{ title: "Log hours on every finished job", status: "done", skipReason: null, numberWords: "Hours logged 81% to 94% of jobs" }] },
  skipReasons: ["Not for us", "Not now, ask me next month", "The numbers look wrong", "Something else"],
});

let ui;
const calls = [];
function fake(over = {}) {
  calls.length = 0;
  const answers = { "/profit-plan": PAGE(), "/profit-plan/plan": PLAN(), "/profit-plan/jobs-without-service": { jobs: [{ job_id: "j1", job_number: "J-1", title: "Front yard", scheduled_date: "2026-10-02" }], services: [{ service_offering_id: "svc1", name: "Weekly mowing" }] }, ...over };
  globalThis.__STELLA = {
    ready: true,
    get: async (p) => { calls.push(["GET", p]); if (!(p in answers)) throw new Error(`no ${p}`); return JSON.parse(JSON.stringify(answers[p])); },
    post: async (p, b) => {
      calls.push(["POST", p, b]);
      const m = /\/steps\/(s\d)\/(approve|skip|undo)$/.exec(p);
      if (m) {
        const step = PLAN().plan.steps.find((s) => s.id === m[1]);
        if (m[2] === "approve") return { ok: true, step: { ...step, status: "approved" }, toast: step.checklist ? "Approved. It stays here as your checklist: the Growth manager is not on for your business." : "Approved. It is on the Office plan and on Home under Needs you." };
        if (m[2] === "skip") return { ok: true, step: { ...step, status: "skipped", skipReason: b?.reason ?? null }, toast: "Skipped. IDA keeps your reason for next month." };
        return { ok: true, step: { ...step, status: "open" } };
      }
      return { ok: true };
    },
    put: async (p, b) => { calls.push(["PUT", p, b]); return { ok: true, settings: b }; },
  };
}

before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { MemoryRouter, useLocation } from "react-router-dom";
        import { ProfitPlanPage } from "./src/pages/stella/ProfitPlanPage.tsx";
        export { act };
        function Where() { const l = useLocation(); return createElement("output", { "data-where": l.pathname + l.search + l.hash }); }
        export function mount(at) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(MemoryRouter, { initialEntries: [at || "/app/services/stella_ia_insights_books_plan"] }, createElement(Where), createElement(ProfitPlanPage))); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: process.env.DEBUG_BUILD ? "error" : "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
    plugins: [{
      name: "stub-signed-in-hooks",
      setup(b) {
        b.onResolve({ filter: /^\./ }, (args) => {
          if (args.namespace === "stub") return undefined;
          const abs = path.resolve(args.resolveDir, args.path).replace(/\\/g, "/").replace(/\.(tsx?|js)$/, "");
          for (const k of Object.keys(STUBS)) {
            if (!abs.endsWith(`/src/${k}`)) continue;
            const real = [".ts", ".tsx"].map((x) => abs + x).find((f) => fs.existsSync(f));
            return { path: real, namespace: "stub", pluginData: k };
          }
          return undefined;
        });
        b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: `export * from ${JSON.stringify(a.path)};\n${STUBS[a.pluginData]}`, loader: "js", resolveDir: path.dirname(a.path) }));
      },
    }],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "profit-plan-render-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { dom.window.close(); });

const settle = async () => { for (let i = 0; i < 6; i++) await ui.act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };
const click = async (el) => { assert.ok(el, "the control is on the screen"); await ui.act(async () => { el.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true })); }); await settle(); };
const text = (h) => h.textContent.replace(/\s+/g, " ");
const where = (h) => h.querySelector("[data-where]").getAttribute("data-where");
async function setValue(el, v) {
  const proto = el.tagName === "SELECT" ? dom.window.HTMLSelectElement.prototype : dom.window.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(el, v);
  await ui.act(async () => { el.dispatchEvent(new dom.window.Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); });
  await settle();
}

test("What your jobs earn opens first, as drawn: header line, What IDA found, the cards, the ranking, How sure IDA is", async () => {
  fake();
  const v = ui.mount();
  await settle();
  const t = text(v.host);
  assert.match(t, /Ledger & Reporting > Insights > Financial Strategy/);
  assert.match(t, /Your Finance Manager, part of IDA Ultra\. Last 12 months, Dec 2025 to Nov 2026\. Checked 1 Nov; next check 1 Dec\./);
  assert.deepEqual([...v.host.querySelectorAll("[data-pp-tab]")].map((b) => b.textContent), ["What your jobs earn", "One job type", "Your plan", "How it's counted"]);
  assert.equal(v.host.querySelector('[data-pp-tab="earn"]').getAttribute("aria-selected"), "true");
  assert.match(t, /What IDA found/);
  assert.match(t, /Show the math for One-time mow/);
  assert.match(t, /See the plan \(2 steps\)/);
  for (const c of ["Money collected", "Profit after everything", "Hours of work, all in", "Profit per hour of work"]) assert.ok(v.host.querySelector(`[data-pp-card="${c}"]`), c);
  assert.match(t, /\$96,170/);
  assert.match(t, /32% of what you collected/);
  assert.match(t, /Which jobs pay best for the work they take/);
  const rows = [...v.host.querySelectorAll("[data-pp-row]")].map((r) => r.getAttribute("data-pp-row"));
  assert.deepEqual(rows, ["install", "oneoff"]);
  assert.match(text(v.host.querySelector('[data-pp-too-few="gutter"]')), /Too few to judge \(3 jobs; needs 8\)/);
  assert.match(t, /Only your business's numbers\. Never another IDA customer's\./);
  assert.match(t, /Hours logged on 648 of 688 finished jobs \(94%\)\. Drive time recorded on 444 of 688 \(65%\); the rest estimated from the distance between the day's jobs\. 2 jobs have no service set, so they are left out of the ranking: pick one for each\./);
  // pick one for each: the list opens, one pick per job, nothing else changes
  await click(v.host.querySelector("[data-pp-pick-services]"));
  assert.ok(v.host.querySelector('[data-pp-no-service-job="j1"]'));
  await setValue(v.host.querySelector("[data-pp-service-pick]"), "svc1");
  assert.deepEqual(calls.find((c) => c[1] === "/profit-plan/jobs/j1/service"), ["POST", "/profit-plan/jobs/j1/service", { service_offering_id: "svc1" }]);
  assert.equal(v.host.querySelector('[data-pp-no-service-job="j1"]'), null, "the job leaves the list");
  assert.ok(!t.includes("—"));
  v.unmount();
});

test("One job type: a ranking row opens it; the select, six cards, the money, the hours, the old margin line", async () => {
  fake();
  const v = ui.mount();
  await settle();
  await click(v.host.querySelector('[data-pp-type-link="oneoff"]'));
  assert.match(where(v.host), /tab=type&type=oneoff/);
  const t = text(v.host);
  assert.equal(v.host.querySelector("[data-pp-type-select]").value, "oneoff");
  for (const c of ["Profit per hour of work", "Jobs, average price", "Work per job, all in", "Quotes won", "Calls and emails per job won", "First contact to paid"]) assert.ok(v.host.querySelector(`[data-pp-card="${c}"]`), c);
  assert.match(t, /-\$0\.63/);
  assert.match(t, /236 calls, 174 emails/);
  assert.match(t, /Where the money goes/);
  for (const r of ["Money collected", "minus Crew pay \\(incl\\. drive time\\)", "minus Materials and job costs", "minus Mileage", "minus Card fees", "minus Lead spend", "minus Share of overhead", "Profit"]) assert.match(t, new RegExp(r));
  assert.match(t, /What Operations > Insights > Service profitability says today for this service: 77% margin \(it counts crew pay at the hourly rate only\)\./);
  assert.match(t, /Where the hours go/);
  assert.match(t, /Selling time counts 84 lost quotes too: .* Your minutes: a call 10, an email 5, a quote visit 45 \(change\)\./);
  assert.match(t, /"On my way" to start on 31 of 58 jobs; the rest estimated from the distance between that day's jobs\./);
  await setValue(v.host.querySelector("[data-pp-type-select]"), "gutter");
  assert.match(where(v.host), /type=gutter/);
  assert.equal(v.host.querySelector('[data-pp-card="First contact to paid"]').textContent.includes("-"), true, "no days to paid yet: the dash");
  assert.doesNotMatch(text(v.host), /Service profitability says today/, "no old figure: no line");
  v.unmount();
});

test("Your plan: Approve, Skip with a reason, Undo, Change (R1)", async () => {
  fake();
  const opened = [];
  const on = (e) => opened.push(e.detail);
  window.addEventListener("iadm:ask-argus-open", on);
  const v = ui.mount("/app/services/stella_ia_insights_books_plan?tab=plan");
  await settle();
  let t = text(v.host);
  assert.match(t, /Your plan for December/);
  assert.match(t, /0 of 2 approved/);
  for (const k of ["Why", "Worth", "Your effort", "Who does it", "How we'll know"]) assert.ok(t.includes(k), k);
  assert.match(t, /Last month's plan.*November.*Log hours on every finished job.*Done.*Hours logged 81% to 94% of jobs/);
  assert.match(t, /This plan used about 2% of this month's IDA usage\./);
  await click(v.host.querySelector('[data-pp-approve="s1"]'));
  t = text(v.host);
  assert.match(t, /Approved: on the Office plan/);
  assert.match(t, /The price change itself asks you once more before it changes\./);
  assert.match(t, /Approved\. It is on the Office plan and on Home under Needs you\./, "the server's toast");
  assert.match(t, /1 of 2 approved/);
  await click(v.host.querySelector('[data-pp-skip="s2"]'));
  const reason = v.host.querySelector("[data-pp-skip-reason]");
  assert.deepEqual([...reason.options].map((o) => o.textContent), ["Not for us", "Not now, ask me next month", "The numbers look wrong", "Something else"]);
  assert.match(text(v.host), /Why skip\? IDA learns from it\./);
  await setValue(reason, "Not now, ask me next month");
  await click(v.host.querySelector('[data-pp-skip-ok="s2"]'));
  assert.deepEqual(calls.find((c) => c[1] === "/profit-plan/steps/s2/skip"), ["POST", "/profit-plan/steps/s2/skip", { reason: "Not now, ask me next month" }]);
  assert.match(text(v.host), /Skipped: Not now, ask me next month/);
  assert.match(text(v.host), /Skipped\. IDA keeps your reason for next month\./);
  await click(v.host.querySelector('[data-pp-undo="s1"]'));
  assert.ok(calls.some((c) => c[1] === "/profit-plan/steps/s1/undo"));
  assert.ok(v.host.querySelector('[data-pp-approve="s1"]'), "Undo brings the three buttons back");
  await click(v.host.querySelector('[data-pp-change="s1"]'));
  assert.deepEqual(opened.at(-1), { newChat: true, message: "Change step 1 of my Financial Strategy: Raise the one-time mow price to a $125 minimum" });
  // Show the math opens One job type on the step's kind of job
  await click(v.host.querySelector('[data-pp-step="s1"] [data-pp-step-math]'));
  assert.match(where(v.host), /tab=type&type=oneoff/);
  window.removeEventListener("iadm:ask-argus-open", on);
  v.unmount();
});

test("Your plan: a checklist step says so", async () => {
  fake();
  const v = ui.mount("/app/services/stella_ia_insights_books_plan?tab=plan");
  await settle();
  await click(v.host.querySelector('[data-pp-approve="s2"]'));
  assert.match(text(v.host), /Approved: on your checklist/);
  assert.match(text(v.host), /Approved\. It stays here as your checklist/);
  v.unmount();
});

test("How it's counted: the five minutes, the two choices, Too few to judge, Whose numbers; saving re-reads the numbers (R2)", async () => {
  fake();
  const v = ui.mount("/app/services/stella_ia_insights_books_plan?tab=counted");
  await settle();
  const t = text(v.host);
  for (const w of ["How long things take you", "A sales call", "A sales email", "A quote visit", "A payment reminder", "Scheduling one job", "Sharing overhead (truck, insurance, phone, software, your time)", "By hours of work (recommended)", "By money collected", "Drive time when the crew did not tap On my way", "Estimate it", "Leave it out", "Too few to judge", "A kind of job needs at least", "finished jobs to be ranked", "Whose numbers"]) assert.ok(t.includes(w), w);
  const reads = () => calls.filter((c) => c[0] === "GET" && c[1] === "/profit-plan").length;
  const before = reads();
  const call = v.host.querySelector('[data-pp-minute="call"]');
  await setValue(call, "12");
  await ui.act(async () => { call.dispatchEvent(new dom.window.FocusEvent("focusout", { bubbles: true })); call.dispatchEvent(new dom.window.FocusEvent("blur")); });
  await settle();
  const put = calls.find((c) => c[0] === "PUT");
  assert.deepEqual(put, ["PUT", "/profit-plan/settings", { minutes: { call: 12, email: 5, visit: 45, reminder: 5, schedule: 4 } }]);
  assert.ok(reads() > before, "the page reads the numbers again");
  await click(v.host.querySelector('[data-pp-overhead="revenue"]'));
  assert.deepEqual(calls.filter((c) => c[0] === "PUT").at(-1), ["PUT", "/profit-plan/settings", { overhead: "revenue" }]);
  await click(v.host.querySelector('[data-pp-drive="leave"]'));
  assert.deepEqual(calls.filter((c) => c[0] === "PUT").at(-1), ["PUT", "/profit-plan/settings", { drive: "leave" }]);
  v.unmount();
});

test("Locked: the server's words, See IDA Ultra opens Plan & Pricing's add-ons; off says so; no jobs says its words", async () => {
  const words = { badge: "Comes with IDA Ultra", title: "See what each kind of job really earns", body: "The Finance Manager comes with IDA Ultra.", small: "IDA Ultra comes with the Business plan, or add it to your plan.", button: "See IDA Ultra" };
  fake({ "/profit-plan": { enabled: true, locked: true, words } });
  let v = ui.mount();
  await settle();
  let t = text(v.host);
  for (const w of Object.values(words)) assert.ok(t.includes(w), w);
  assert.equal(v.host.querySelector("[data-pp-tab]"), null, "no tabs");
  assert.doesNotMatch(t, /\$\d/, "no price");
  await click(v.host.querySelector("[data-pp-upgrade]"));
  assert.equal(where(v.host), "/app/settings/plan-pricing#addons");
  v.unmount();
  fake({ "/profit-plan": { enabled: false, message: "IDA's managers are not switched on yet." } });
  v = ui.mount();
  await settle();
  t = text(v.host);
  assert.match(t, /IDA's managers are not switched on yet\./);
  assert.equal(v.host.querySelector("[data-pp-tab]"), null);
  assert.ok(!calls.some((c) => c[1] === "/profit-plan/plan"), "off: the plan is not asked for");
  v.unmount();
  fake({ "/profit-plan": { ...PAGE(), noJobs: true, types: [] } });
  v = ui.mount();
  await settle();
  assert.match(text(v.host), /The Finance Manager needs finished jobs in Operations to work out what each kind of job earns\./);
  v.unmount();
});

test("a kind of job with no won quotes, no decided quotes and no paid date shows the dash, never null or NaN", async () => {
  // pa-oliver lib/profitAnalyst/sheet.js sends touchesPerWin, winPct and daysToPaid as null (weekly mowing booked without quotes).
  const mow = { ...TYPES[0], key: "mow", name: "Weekly mowing", jobs: 412, rank: 1, profitPerHour: 17.89, calls: 0, emails: 0, visits: 0, quotes: 0, quotesWon: 0, quotesLost: 0, touchesPerWin: null, winPct: null, daysToPaid: null };
  fake({ "/profit-plan": { ...PAGE(), types: [mow, TYPES[1]] } });
  const v = ui.mount();
  await settle();
  const row = v.host.querySelector('[data-pp-row="mow"]');
  const cells = [...row.querySelectorAll("td")].map((td) => td.textContent);
  assert.equal(cells[7], "-", "Calls and emails per job won");
  assert.doesNotMatch(text(v.host), /null|NaN|undefined/);
  await click(v.host.querySelector('[data-pp-type-link="mow"]'));
  const card = (l) => v.host.querySelector(`[data-pp-card="${l}"]`).textContent;
  assert.equal(card("Quotes won"), "Quotes won-0 of 0 quotes");
  assert.equal(card("Calls and emails per job won"), "Calls and emails per job won-0 calls, 0 emails");
  assert.equal(card("First contact to paid"), "First contact to paid-middle job");
  assert.doesNotMatch(text(v.host), /null|NaN|undefined/);
  v.unmount();
});

test("a row marked estimated: the ranking shows the mark and the note; How sure IDA is says where the hours came from (D-PROFIT-ANALYST-NO-HOURS-ZERO-CREW)", async () => {
  const page = PAGE();
  page.types = TYPES.map((x) => (x.key === "oneoff" ? { ...x, estimated: true, hoursKnown: { n: 10, of: 58 }, hoursFrom: { logged: 10, office: 0, span: 0, scheduled: 40, none: 8 }, nobodyOn: 0 } : { ...x, estimated: false }));
  page.headline = { sentences: ["IDA cannot say yet what each kind of job earns for an hour of work.", "Crew hours are known on only 21 of 69 finished jobs (30%), and IDA needs at least 50% to judge."], small: "To fix it, have the crew log their hours in the crew app, or enter them on the job on the Job Board. Until then the ranking below is an estimate." };
  page.sure = { ...page.sure, crewHours: { logged: 21, office: 0, span: 0, scheduled: 40, none: 8, nobody: 0, known: 21, of: 69, knownPct: 30, needPct: 50, reliable: false, middleRate: 24 } };
  fake({ "/profit-plan": page });
  const v = ui.mount();
  await settle();
  assert.ok(v.host.querySelector('[data-pp-estimated="oneoff"]'), "the one-time mow row is marked estimated");
  assert.equal(v.host.querySelector('[data-pp-estimated="install"]'), null, "a row with known hours is not");
  assert.match(text(v.host.querySelector("[data-pp-estimated-note]")), /Marked estimated: on most of these jobs the crew hours or the crew pay are a guess\./);
  assert.match(text(v.host.querySelector("[data-pp-headline]")), /IDA cannot say yet what each kind of job earns for an hour of work\./);
  assert.match(text(v.host.querySelector("[data-pp-sure]")), /Crew hours known on 21 of 69 finished jobs \(30%\): 21 logged in the crew app, 0 entered by the office, 0 from the job's start and finish times\. 40 only had a schedule \(used as an estimate\) and 8 had nothing \(counted as 0\)\./);
  v.unmount();
});
