// The IA admin "Most asked apps" card (SCOPE_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16 section 3.4;
// mockup note under screen 3: "You see a 'Most asked' list in the IA admin view (count per app,
// newest first); it orders each quarter's work"). Built 25 Nov 2026 on the Platform Admin page.
//
// The rules (src/lib/mostAskedApps.ts), the wiring from the source, and the card DRAWN into jsdom
// with the founder flag and the API replaced by recorders (no network).
//
//   - one plain table: App, Businesses that asked, Tell me presses, Newest ask
//   - GUARD: anyone who is not the founder (and the founder while working inside a client's
//     business) gets nothing on the page and the list is never asked for
//
// MUTATIONS RUN (edit -> this file -> restore):
//   C1 MostAskedAppsCard: drop the `if (!show) return null;` line -> "nothing on the page" RED
//   C2 MostAskedAppsCard: load without the `if (!show ...) return` guard -> "the list is never asked for" RED
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { installDom, bundleForDom, MOUNT_SOURCE } from "./helpers/domBundle.mjs";
import { stripComments } from "./helpers/screenWords.mjs";
import { MOST_ASKED, mostAskedRows, readMostAsked } from "../src/lib/mostAskedApps.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

const APPS = [
  { key: "jobber", name: "Jobber", businesses: 3, tell_me: 2, newest_ask: "2026-11-20T15:00:00.000Z", notes: ["Stop paying for two tools", "Bring my customers and jobs over"] },
  { key: "xero", name: "Xero", businesses: 1, tell_me: 1, newest_ask: "2026-11-12T15:00:00.000Z", notes: [] },
];

/* ── the rules ───────────────────────────────────────────────────────── */

test("the card is one plain table: App, Businesses that asked, Tell me presses, Newest ask", () => {
  assert.equal(MOST_ASKED.title, "Most asked apps");
  assert.deepEqual(MOST_ASKED.columns, ["App", "Businesses that asked", "Tell me presses", "Newest ask"]);
  assert.deepEqual(mostAskedRows(APPS), [
    { key: "jobber", app: "Jobber", notes: ["Stop paying for two tools", "Bring my customers and jobs over"], businesses: "3", tellMe: "2", newest: "Nov 20" },
    { key: "xero", app: "Xero", notes: [], businesses: "1", tellMe: "1", newest: "Nov 12" },
  ]);
});

test("the answer is read strictly: only the six things the list holds, in the server's order; anything else is dropped", () => {
  const out = readMostAsked({ data: { apps: [{ ...APPS[0], tenant_id: "aaaa", email: "sam@x.com", requested_by_name: "Sam" }, { key: "", name: "x" }, null, { key: "square", name: "", businesses: "2", tell_me: null, newest_ask: null, notes: "no" }] } });
  assert.deepEqual(out, [APPS[0], { key: "square", name: "square", businesses: 2, tell_me: 0, newest_ask: null, notes: [] }]);
  assert.ok(!JSON.stringify(out).includes("sam@x.com"));
  assert.deepEqual(readMostAsked(null), []);
  assert.deepEqual(readMostAsked({ data: {} }), []);
});

test("words: plain, business never the internal word, no dashes", () => {
  const text = JSON.stringify(MOST_ASKED);
  assert.ok(!/tenant/i.test(text));
  assert.ok(!/[–—]/.test(text));
});

/* ── the wiring, from the source ─────────────────────────────────────── */

test("the card sits on the Platform Admin page (the IA admin view) and is no page of its own", () => {
  const page = stripComments(read("src/pages/PlatformAdminPage.tsx"));
  assert.match(page, /import \{ MostAskedAppsCard \} from '\.\/admin\/MostAskedAppsCard';/);
  assert.equal((page.match(/<MostAskedAppsCard \/>/g) || []).length, 1);
  assert.doesNotMatch(read("src/App.tsx"), /MostAskedApps|most-asked/i, "no route was added");
  assert.doesNotMatch(read("src/pages/argus/IntegrationsHubPage.tsx"), /MostAsked|most-asked/, "the hub every business sees never shows it");
});

test("the list is asked from the founder-only address and nowhere else", () => {
  const apiSrc = stripComments(read("src/lib/founderApi.ts"));
  assert.match(apiSrc, /\$\{OLIVER_API_BASE\}\/super\/integrations\/most-asked/);
  const users = ["src/pages/admin/MostAskedAppsCard.tsx"];
  const card = stripComments(read(users[0]));
  assert.match(card, /const show = isFounder && !hasConsultantWorkspaceFlag\(\);/, "the founder, and not while working inside a client's business (the rule of RequireFounderRoute)");
  assert.match(card, /if \(!show\) return null;/);
});

/* ── the card, drawn ─────────────────────────────────────────────────── */

const dom = installDom();
const state = { founder: true, acting: false, calls: 0, answer: APPS, fail: false };
globalThis.__mostAsked = state;

let ui;
before(async () => {
  ui = await bundleForDom({
    entry: `
      ${MOUNT_SOURCE}
      import { MostAskedAppsCard } from "./src/pages/admin/MostAskedAppsCard.tsx";
      export function mount() { return mountNode(createElement(MostAskedAppsCard)); }
    `,
    replace: {
      "hooks/useIsFounder": `export function useIsFounder() { return globalThis.__mostAsked.founder; }`,
      "auth/useAccessToken": `const ACCOUNT = { homeAccountId: "a" }; export function useActiveAccount() { return ACCOUNT; }`,
      "app/AppState": `const STATE = { active: { tenant: { tenantId: "b1" } } }; export function useAppState() { return STATE; }`,
      "lib/actingAsClient": `export function hasConsultantWorkspaceFlag() { return globalThis.__mostAsked.acting; }`,
    },
    stubs: {
      "lib/founderApi": `
        export async function listMostAskedApps() {
          const s = globalThis.__mostAsked; s.calls += 1;
          if (s.fail) throw new Error("Founder most-asked failed (500): Login failed for user");
          return s.answer;
        }`,
    },
    env: {},
  });
});
after(() => { dom.window.close(); });

const tick = () => new Promise((r) => setTimeout(r, 0));
async function draw({ founder = true, acting = false, answer = APPS, fail = false } = {}) {
  Object.assign(state, { founder, acting, answer, fail, calls: 0 });
  let m;
  await ui.act(async () => { m = ui.mount(); for (let i = 0; i < 6; i += 1) await tick(); });
  return m;
}
function text(el) {
  if (!el) return "";
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  const parts = [];
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}

test("the founder sees the table: one row per app, most asked first, the newest notes under the app's name", async () => {
  const m = await draw();
  try {
    const card = m.host.querySelector("[data-most-asked]");
    assert.ok(card);
    assert.equal(text(card.querySelector("h2")), "Most asked apps");
    assert.deepEqual([...card.querySelectorAll("th")].map((th) => text(th)), ["App", "Businesses that asked", "Tell me presses", "Newest ask"]);
    const rows = [...card.querySelectorAll("tbody tr")].map((tr) => [...tr.querySelectorAll("td")].map((td) => text(td)));
    assert.deepEqual(rows, [
      ["Jobber \"Stop paying for two tools\" \"Bring my customers and jobs over\"", "3", "2", "Nov 20"],
      ["Xero", "1", "1", "Nov 12"],
    ]);
    assert.equal(state.calls, 1);
    assert.match(card.querySelector("[data-most-asked-table]").parentElement.className, /overflow-x-auto/, "a narrow phone slides the table, never the page");
  } finally { m.unmount(); }
});

test("MUTATION guard C1 and C2: anyone who is not the founder gets nothing on the page, and the list is never asked for", async () => {
  const m = await draw({ founder: false });
  try {
    assert.equal(m.host.innerHTML, "", "nothing is drawn");
    assert.equal(state.calls, 0, "and nothing is asked");
  } finally { m.unmount(); }
});

test("the founder working inside a client's business does not see it either", async () => {
  const m = await draw({ founder: true, acting: true });
  try {
    assert.equal(m.host.innerHTML, "");
    assert.equal(state.calls, 0);
  } finally { m.unmount(); }
});

test("nothing asked yet says so; a failure is one plain sentence, never the error's text", async () => {
  let m = await draw({ answer: [] });
  try { assert.match(text(m.host), /No business has asked for an app yet\./); assert.equal(m.host.querySelector("table"), null); } finally { m.unmount(); }
  m = await draw({ fail: true });
  try {
    assert.match(text(m.host), /The list could not be loaded\. Try again in a minute\./);
    assert.ok(!text(m.host).includes("Login failed"));
  } finally { m.unmount(); }
});
