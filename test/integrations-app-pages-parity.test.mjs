// Gate D (WORK_PROCESS section 9, scope SCOPE_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16 section 4 table B):
// the per-app pages under ARGUS > Connections > Integrations take over from Settings > Connected Accounts &
// Integrations (src/pages/settings/TenantSettings.tsx ConnectedAccountsTab and its cards, SettingsRoutes
// IntegrationsSettingsPage). The old screen's feature list is READ FROM ITS CODE below: every button, state
// word, sentence, toast, confirm, API call and entry point. Every row is "port" (table B has no drop row).
// This test FAILS while any port row is missing from the new pages, and fails when the old screen grows a
// feature this list has no decision for. It blocks the switch (VITE_INTEGRATIONS_APP_PAGES) and the retire;
// the old screen stays, unchanged and reachable, until Brandon's Pass after he walks BOTH.
//
// How a row is ported:
//   same code   the row lives in a component or hook the new pages import from the old file and use
//               (GooglePropertyModal, InternalTrafficCard, GbpIntegrationCard, useConnectedAccounts,
//               useOliverStripeConnect, useOliverLeadIntake): one copy of the logic and the API calls.
//   same words  the row is layout of the old tab or card: its exact words are on the new pages.
//   reworded    the old words were system talk (OAuth, a raw error in brackets): the plain words that
//               replace them are named here, with the reason, and must be on the new pages.
//
// MUTATION-TESTED 25 Nov 2026 (each break made, the named test failed, reverted):
//   * the Bing page loses "Verify & Connect"                       -> "port: ... Verify & Connect" fails
//   * the Lead intake page stops using useOliverLeadIntake          -> every row of that hook fails
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { APPS, HUB, APP_PAGES, ENTRY_POINTS, APP_PAGE_ROUTE, HUB_ROUTE, tileView, routedApps } from "../src/lib/integrationsHub.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const noComments = (src) => src.replace(/\{\/\*[\s\S]*?\*\/\}/g, " ").replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ").replace(/\s\/\/ .*$/gm, " ");
const flat = (s) => s.replace(/\s+/g, " ").trim();

// ── the old screen, from its code ────────────────────────────────────────────────────────────────
const SETTINGS = read("src/pages/settings/TenantSettings.tsx");
const from = SETTINGS.indexOf("/*  Tab: Connected Accounts");
const to = SETTINGS.indexOf("/*  Tab: Data & Privacy");
assert.ok(from > 0 && to > from, "the Connected Accounts part of TenantSettings.tsx");
const OLD = noComments(SETTINGS.slice(from, to)).split("\n").filter((l) => !/console\.(warn|error|log)\(/.test(l)).join("\n");
const ROUTES_SRC = noComments(read("src/pages/settings/SettingsRoutes.tsx"));
const OLD_PAGE = ROUTES_SRC.slice(ROUTES_SRC.indexOf("export function IntegrationsSettingsPage"), ROUTES_SRC.indexOf("</SettingsLayout>", ROUTES_SRC.indexOf("export function IntegrationsSettingsPage")));

/** The old code split by its top-level functions (the owner of each row). */
function blocks(src) {
  const re = /^(?:export )?function (\w+)\(/gm;
  const marks = [];
  for (let m; (m = re.exec(src));) marks.push({ name: m[1], at: m.index });
  return marks.map((m, i) => ({ name: m.name, body: src.slice(m.at, i + 1 < marks.length ? marks[i + 1].at : src.length) }));
}
const BLOCKS = blocks(OLD);

const hasLetters = (s) => /[A-Za-z]{2,}/.test(s);
/** A quoted literal that is words for a person: not a class list, a constant or a module path. */
const isWords = (s) => hasLetters(s) && /^[A-Z(⚠✓▾▸… ]/.test(s) && !/^[A-Z0-9_]+$/.test(s) && !/^\.\.\/|^react/.test(s);

/**
 * Read a piece of JSX the way a person sees it: the text between the tags, wherever it sits (inside a
 * condition, a map, a ternary), with whether it is on a button; and the quoted words a button's label
 * picks between. A small reader, not a compiler: tags, braces and quoted strings are all it knows.
 */
function readJsx(src) {
  const texts = [];   // { text, button }
  const quoted = [];  // { text, button }
  let i = 0;
  const skipString = () => {
    const q = src[i];
    i += 1;
    while (i < src.length && src[i] !== q) { if (src[i] === "\\") i += 1; i += 1; }
    i += 1;
  };
  const stringAt = () => {
    const from = i; skipString();
    return src.slice(from + 1, i - 1);
  };
  function expr(button) {           // after "{", up to its "}"
    let depth = 1, prev = "{";
    while (i < src.length) {
      const c = src[i];
      if (c === "'" || c === '"' || c === "`") { const t = stringAt(); if (c === "'") quoted.push({ text: t.replace(/\\'/g, "'"), button }); prev = "s"; continue; }
      if (c === "{") depth += 1;
      else if (c === "}") { depth -= 1; if (depth === 0) { i += 1; return; } }
      else if (c === "<" && /[A-Za-z>]/.test(src[i + 1] || "") && /[(&?:>=,{]/.test(prev)) { element(button); prev = ">"; continue; }
      if (!/\s/.test(c)) prev = c;
      i += 1;
    }
  }
  function element(button) {        // at "<"
    i += 1;
    let name = "";
    while (i < src.length && /[\w.]/.test(src[i])) { name += src[i]; i += 1; }
    const isButton = button || name === "button";
    let selfClosing = false;
    while (i < src.length) {        // the attributes
      const c = src[i];
      if (c === '"') { skipString(); continue; }
      if (c === "{") { i += 1; expr(false); continue; }
      if (c === "/" && src[i + 1] === ">") { selfClosing = true; i += 2; break; }
      if (c === ">") { i += 1; break; }
      i += 1;
    }
    if (!selfClosing) children(isButton);
  }
  function children(button) {       // up to and past the closing tag
    let cur = "";
    const flush = () => { if (cur.trim()) texts.push({ text: cur, button }); cur = ""; };
    while (i < src.length) {
      const c = src[i];
      if (c === "{") { flush(); i += 1; expr(button); continue; }
      if (c === "<" && src[i + 1] === "/") { flush(); while (i < src.length && src[i] !== ">") i += 1; i += 1; return; }
      if (c === "<") { flush(); element(button); continue; }
      cur += c; i += 1;
    }
    flush();
  }
  while (i < src.length && src[i] !== "<") i += 1;
  if (i < src.length) element(false);
  return { texts, quoted };
}

/** Every user-facing thing in one block of the old code. */
function featuresOf({ name, body }) {
  const rows = [];
  const add = (kind, text, ok = hasLetters) => {
    const t = flat(text);
    if (!t || !ok(t)) return;
    const id = name + "|" + kind + "|" + t;
    if (!rows.some((r) => r.id === id)) rows.push({ id, owner: name, kind, text: t });
  };
  // The screen this block draws: from its first "return (" that opens a tag. A hook draws nothing.
  const at = body.search(/return \(\s*</);
  const jsx = at >= 0 ? body.slice(at) : "";
  const seen = readJsx(jsx);
  // Buttons: the words on each button (plain text, or the quoted words its label picks between).
  for (const t of seen.texts) if (t.button) add("button", t.text);
  for (const q of seen.quoted) if (q.button) add("button", q.text, isWords);
  // Toasts and confirms.
  for (const m of body.matchAll(/setToast\(([^;]*)\);/g)) for (const q of m[1].matchAll(/'([^'\n]+)'/g)) add("toast", q[1]);
  for (const m of body.matchAll(/confirm\('([^'\n]+)'\)/g)) add("confirm", m[1]);
  // Words on the screen: the text outside buttons, the quoted words the screen picks between, the
  // sentences the code builds (before the screen: errors and notes), placeholders and tooltips.
  for (const t of seen.texts) if (!t.button) add("text", t.text);
  for (const q of seen.quoted) if (!q.button) add("words", q.text, isWords);
  const logic = at >= 0 ? body.slice(0, at) : body;
  for (const m of logic.matchAll(/'((?:[^'\\\n]|\\.)+)'/g)) add("words", m[1].replace(/\\'/g, "'"), isWords);
  for (const m of body.matchAll(/`([A-Z][^`]* [^`]*)`/g)) add("words", m[1]);
  for (const m of body.matchAll(/\b(?:placeholder|title|aria-label|description)="([^"]+)"/g)) add("words", m[1]);
  // API calls: the arion-api functions and oliver-api addresses this block calls.
  for (const m of body.matchAll(/\b(connectGoogle|getGoogleProperties|selectGoogleProperties|listArionSites|listGbpLocations|selectGbpLocation|disconnectGbp|getAgencyIdentity|getInternalIps|addInternalIp|removeInternalIp|autoProvisionGoogle|getBingStatus|autoConnectBing|checkBingVerification|verifyBingKey|disconnectBing)\(/g)) add("api", "arion " + m[1]);
  for (const m of body.matchAll(/\b(get|post)<[^(]*\('(\/settings\/[^']+)'/g)) add("api", "oliver " + m[1].toUpperCase() + " " + m[2]);
  if (/searchParams\.get\('google_connected'\) === '1'/.test(body)) add("return", "Return from Google sign-in (google_connected=1) opens the property picker");
  if (/onClick=\{\(e\) => \(e\.target as HTMLInputElement\)\.select\(\)\}/.test(jsx)) add("control", "Click selects the address or the key");
  return rows;
}

/** Entry points: every file that links to the old address (the old screen and the catalog aside). */
function entryPoints() {
  const out = [];
  const walk = (dir) => {
    for (const f of readdirSync(new URL(`../${dir}`, import.meta.url))) {
      const p = `${dir}/${f}`;
      if (statSync(new URL(`../${p}`, import.meta.url)).isDirectory()) walk(p);
      else if (/\.(tsx?|json)$/.test(f) && !/helpIndex\.json$|ida-basic|\.fixture\./.test(p) && read(p).includes("/app/settings/integrations")) out.push(p);
    }
  };
  walk("src");
  return out.filter((p) => p !== "src/lib/integrationsHub.ts").sort();
}

function oldFeatures() {
  const rows = BLOCKS.flatMap(featuresOf);
  const title = /title="([^"]+)"/.exec(OLD_PAGE)?.[1];
  const description = /description="([^"]+)"/.exec(OLD_PAGE)?.[1];
  if (title) rows.push({ id: `IntegrationsSettingsPage|text|${title}`, owner: "IntegrationsSettingsPage", kind: "text", text: title });
  if (description) rows.push({ id: `IntegrationsSettingsPage|text|${description}`, owner: "IntegrationsSettingsPage", kind: "text", text: description });
  for (const p of entryPoints()) rows.push({ id: `entry|${p}`, owner: "entry", kind: "entry", text: p });
  return rows;
}

// ── the new pages ────────────────────────────────────────────────────────────────────────────────
const NEW_FILES = ["src/pages/argus/ConnectorPage.tsx", "src/pages/argus/IntegrationAppPage.tsx", "src/pages/argus/integrationAppPages.tsx"];
const NEW_PAGES = flat(NEW_FILES.map((p) => { try { return noComments(read(p)); } catch { return ""; } }).join("\n"));
const NEW = flat(`${NEW_PAGES}\n${noComments(read("src/lib/integrationsHub.ts"))}`);
const onNew = (words) => NEW.includes(flat(words));

/** Rows ported as the SAME CODE: the new pages import this from the old file and use it. */
const SAME_CODE = {
  GooglePropertyModal: /<GooglePropertyModal\b/,
  InternalTrafficCard: /<InternalTrafficCard siteId=\{/,
  GbpIntegrationCard: /<GbpIntegrationCard\b/,
  GbpIntegrationCardFull: /<GbpIntegrationCard\b/,
  gbpAgencyNote: /<GbpIntegrationCard\b/,
  useConnectedAccounts: /\buseConnectedAccounts\(\)/,
  useOliverStripeConnect: /\buseOliverStripeConnect\(\)/,
  useOliverLeadIntake: /\buseOliverLeadIntake\(\)/,
};
const sameCode = (owner) => {
  const re = SAME_CODE[owner];
  if (!re) return false;
  assert.match(NEW_PAGES, re, `the new pages use ${owner}`);
  assert.match(NEW_PAGES, new RegExp(`import \\{[^}]*\\b${owner.replace("GbpIntegrationCardFull", "GbpIntegrationCard").replace("gbpAgencyNote", "GbpIntegrationCard")}\\b[^}]*\\} from "\\.\\./settings/TenantSettings"`), `${owner} is imported from the old file (one copy)`);
  return true;
};

/**
 * Rows whose words changed on the way, each with the reason. `now` must be on the new pages; `check`
 * proves a port that is not a sentence. Every row is a PORT: a drop needs Brandon's own yes.
 */
const appleTile = () => {
  const apple = APPS.find((a) => a.key === "apple_business");
  assert.equal(apple?.kind, "coming");
  assert.equal(tileView(apple, {}, new Set()).action.label, HUB.tellMe);
  assert.match(tileView(apple, {}, new Set()).used, /^Coming soon/);
};
const REWORDED = {
  "ConnectedAccountsTab|words|Third-party integrations": { now: HUB.title, why: "the hub's own title" },
  "ConnectedAccountsTab|words|Connect your external accounts to enable data syncing.": { now: HUB.intro, why: "the hub's intro sentence (approved mockup screen 1)" },
  "IntegrationsSettingsPage|text|Connected Accounts & Integrations": { now: HUB.title, why: "the hub's own title" },
  "IntegrationsSettingsPage|text|Connect Google, Bing, Apple Business Connect, Stripe, and lead-intake endpoints.": { now: HUB.intro, why: "the hub's intro sentence" },
  "ConnectedAccountsTab|words|Run Google OAuth again to refresh scopes or switch accounts": { now: "Sign in with Google again to refresh access or switch accounts", why: "no system talk (OAuth, scopes)" },
  "ConnectedAccountsTab|words|Start Google OAuth": { now: "Sign in with Google", why: "no system talk (OAuth)" },
  "ConnectedAccountsTab|words|Re-run Google OAuth to refresh scopes": { now: "Sign in with Google again to refresh access or switch accounts", why: "no system talk (OAuth, scopes)" },
  "ConnectedAccountsTab|words|Couldn't write the DNS record automatically (${bingAutoResult.error || 'unknown error'}). Click Connect again in a few minutes, or use the advanced option below to paste your own Bing API key.": { now: "IDA couldn't write the DNS record automatically. Click Connect again in a few minutes, or use the advanced option under Settings to paste your own Bing key.", why: "one plain sentence, never the provider's error; the advanced option is the Settings part" },
  "ConnectedAccountsTab|words|Auto-connect failed. Try again or use the advanced option below.": { now: "Bing did not connect. Try again, or use the advanced option under Settings.", why: "plain words; the advanced option is the Settings part" },
  "ConnectedAccountsTab|words|Bing rejected this key as invalid.": { now: "Bing rejected this key as invalid.", why: "same words" },
  "ConnectedAccountsTab|words|Verification failed": { now: "Bing could not check that key. Try again in a minute.", why: "a sentence, not a status" },
  "ConnectedAccountsTab|words|Google Search Console": { now: "Search Console", why: "the hub's name for the app (approved catalog)" },
  "ConnectedAccountsTab|words|Apple Business Connect": { check: appleTile, why: "Coming tile with Tell me when it's ready (table B)" },
  "ConnectedAccountsTab|words|Coming soon": { check: appleTile, why: "the Coming tile says Coming soon; Tell me replaces the Connect button that only said Coming soon" },
  "ConnectedAccountsTab|toast|Coming soon": { check: appleTile, why: "the Coming tile says Coming soon; Tell me replaces the Connect button that only said Coming soon" },
  "OliverStripeConnectCard|text|Stripe (Payments)": { now: "Stripe", why: "the hub's name for the app; Payments is its category" },
  "OliverLeadIntakeCard|text|Lead Intake (forms / Zapier)": { now: "Lead intake address", why: "the hub's name for the app (approved mockup screen 2)" },
};

/** Entry points (table B, last row): where each one goes when the old screen is retired. */
const entryCheck = (file) => {
  const dest = ENTRY_POINTS[file];
  assert.ok(dest, `${file} links to the old screen and has no hub destination in ENTRY_POINTS`);
  const ok = dest.startsWith(HUB_ROUTE) || APPS.some((a) => dest === APP_PAGE_ROUTE(a.key) && APP_PAGES[a.key]);
  assert.ok(ok, `${file} -> ${dest} is the hub or an app page that exists`);
};

function checkRow(r) {
  if (r.kind === "entry") return entryCheck(r.text);
  const over = REWORDED[r.id];
  if (over?.check) return over.check();
  if (over) return assert.ok(onNew(over.now), `reworded (${over.why}): "${over.now}" is on the new pages`);
  if (sameCode(r.owner)) return undefined;
  if (r.kind === "control") return assert.ok(NEW_PAGES.includes("(e.target as HTMLInputElement).select()"), "click selects the address or the key");
  if (r.kind === "api") {
    // Layout blocks call nothing themselves once the logic is in the hooks.
    return assert.fail(`${r.owner} calls ${r.text} itself: move it into a hook the new pages share`);
  }
  return assert.ok(onNew(r.text) || onNew(r.text.replace(/[:\s]+$/, "")), `"${r.text}" (${r.owner}, ${r.kind}) is on the new pages`);
}

const ROWS = oldFeatures();

test("the old screen's feature list comes from its code", (t) => {
  const by = (k) => ROWS.filter((r) => r.kind === k).length;
  t.diagnostic(`Gate D rows read from the old code: ${ROWS.length} (buttons ${by("button")}, words ${by("text") + by("words")}, toasts ${by("toast")}, confirms ${by("confirm")}, API calls ${by("api")}, entry points ${by("entry")}, other ${by("return") + by("control")})`);
  assert.ok(ROWS.length >= 120, `read ${ROWS.length} features from the old screen`);
  for (const owner of ["GooglePropertyModal", "useConnectedAccounts", "ConnectedAccountsTab", "InternalTrafficCard", "GbpIntegrationCardFull", "useOliverStripeConnect", "OliverStripeConnectCard", "useOliverLeadIntake", "OliverLeadIntakeCard"]) {
    assert.ok(ROWS.some((r) => r.owner === owner), `rows read from ${owner}`);
  }
  // Table B's named controls are all in the generated list (it can never be shorter than the scope's).
  for (const must of ["Change property", "Reconnect", "Exclude my current network", "Verify & Connect", "Disconnect", "Select Business", "Continue setup", "Manage", "Rotate key", "Save selections", "Create new GA4 + Search Console"]) {
    assert.ok(ROWS.some((r) => r.kind === "button" && r.text === must), `button "${must}"`);
  }
  for (const must of ["Rotate the lead intake key? Existing integrations must be updated.", "Disconnect Bing Webmaster Tools? Your stored API key will be removed from ARION."]) {
    assert.ok(ROWS.some((r) => r.kind === "confirm" && r.text === must), `confirm "${must}"`);
  }
  assert.ok(by("toast") >= 8, "toasts"); assert.ok(by("api") >= 17, "API calls"); assert.ok(by("entry") >= 10, "entry points");
});

test("every reworded row still names a row of the old code (no stale decisions)", () => {
  const ids = new Set(ROWS.map((r) => r.id));
  for (const id of Object.keys(REWORDED)) assert.ok(ids.has(id), `REWORDED has a row the old code no longer has: ${id}`);
  for (const f of Object.keys(ENTRY_POINTS)) assert.ok(ROWS.some((r) => r.kind === "entry" && r.text === f), `ENTRY_POINTS names a file that no longer links to the old screen: ${f}`);
});

for (const r of ROWS) test(`port: ${r.owner} ${r.kind}: ${r.text.slice(0, 90)}`, () => checkRow(r));

test("Gate D counts", (t) => {
  let ported = 0; const missing = [];
  for (const r of ROWS) { try { checkRow(r); ported += 1; } catch { missing.push(r.id); } }
  t.diagnostic(`Gate D: ${ROWS.length} rows from the old code, ${ported} ported, ${missing.length} missing`);
  assert.deepEqual(missing, [], "port rows missing from the new pages");
});

test("the old screen stays exactly where it is until Brandon has walked both", () => {
  assert.match(read("src/App.tsx"), /<Route path="settings\/integrations" element=\{<IntegrationsSettingsPage \/>\} \/>/, "the old address still opens the old screen (no redirect)");
  assert.match(SETTINGS, /export function ConnectedAccountsTab\(\)/);
  assert.match(ROUTES_SRC, /<ConnectedAccountsTab \/>/);
  // The old tab draws every card it drew before.
  const tab = BLOCKS.find((b) => b.name === "ConnectedAccountsTab").body;
  for (const piece of ["<InternalTrafficCard siteId={siteId} />", "<GbpIntegrationCard", "<OliverStripeConnectCard />", "<OliverLeadIntakeCard />", "<GooglePropertyModal", "<Toast message={toast}"]) assert.ok(tab.includes(piece), piece);
  // With the switch off the hub still opens the old screen for these apps (the catalog is untouched).
  for (const k of ["ga4", "search_console", "bing", "gbp", "stripe", "lead_intake"]) {
    assert.equal(APPS.find((a) => a.key === k).to, "/app/settings/integrations", k);
    assert.equal(routedApps(false).find((a) => a.key === k).to, "/app/settings/integrations", `${k}, switch off`);
    assert.equal(routedApps(true).find((a) => a.key === k).to, APP_PAGE_ROUTE(k), `${k}, switch on`);
  }
});
