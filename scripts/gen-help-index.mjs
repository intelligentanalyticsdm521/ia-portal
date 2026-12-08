#!/usr/bin/env node
// gen-help-index.mjs - the ONE help index Ask ARGUS answers "how do I / where
// is" from, GENERATED from the code (Brandon, 21 Oct 2026: "it should use our
// internal IL to determine that so it needs to be comprehensive. I don't want
// it to call Claude or ChatGPT because that costs us money").
//
// It walks, in this order:
//   1. the left rail and each product's menu (components/SubNav.tsx: group >
//      section > page), read as TypeScript, never imported (it is a React file);
//   2. the routes (App.tsx <Route path>, nested) and the /app/services/:key
//      router cases (pages/ServiceRouter.tsx), for the coverage test;
//   3. the page catalog (config/serviceCatalog.ts: name and description);
//   4. the walkthrough content (journeys/content/*Pages.ts: the tour's words,
//      and its on-page stops that name a control);
//   5. the feature catalog (platform-api db/seed/feature_catalog.json: the plan
//      or add-on a page needs, and the pages cut from the product);
//   6. the hand-kept words (help/helpTerms.ts: synonyms, one-line purposes,
//      pages that live outside the menus, the main controls, related pages);
//   7. the Help topics (help/topics.ts, 31 Oct 2026): each topic's high-level
//      answer, the ways people ask for it, and its page, so Ask ARGUS answers a
//      topic with its Tour, Self Guided and How To.
// and writes src/help/helpIndex.json. test/ask-argus-help-index.test.mjs fails
// when a menu row, a route or a router case has no entry, so a new page can't
// be missed, and when this script's output differs from the committed index.
//
// Run:  node --import ./scripts/test-ts-loader.mjs scripts/gen-help-index.mjs
//       (--check only compares, and exits 1 when the committed file is stale)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { unsafeHits } from "./help-safety.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const INDEX_PATH = path.join(ROOT, "src", "help", "helpIndex.json");
/**
 * The feature catalog the index is built from must be PRODUCTION's, or Help
 * and Ask ARGUS point customers at screens that are not live (1 Nov 2026: the
 * index built from the dev line listed Outreach mailboxes). Order:
 *   1. HELP_SEED (a path), for a release whose catalog is not on main yet;
 *   2. platform-api's origin/main (main = production since 1 Nov 2026);
 *   3. the dev line, with a warning, so a laptop without platform-api still builds.
 */
function productionSeedPath() {
  if (process.env.HELP_SEED) return path.resolve(process.env.HELP_SEED);
  const repo = path.resolve(ROOT, "..", "platform-api");
  if (existsSync(repo)) {
    try {
      const out = execFileSync("git", ["-C", repo, "show", "origin/main:db/seed/feature_catalog.json"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
      const file = path.join(os.tmpdir(), "ia-help-seed-production.json");
      writeFileSync(file, out);
      return file;
    } catch { /* fall through */ }
  }
  const dev = path.resolve(ROOT, "..", "platform-api-septa", "db", "seed", "feature_catalog.json");
  if (existsSync(dev)) console.warn(`[help-index] production catalog not found; using the DEV catalog ${dev}. Set HELP_SEED for a release.`);
  return dev;
}
export const SEED_PATH = productionSeedPath();

const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const src = (rel) => ts.createSourceFile(rel, read(rel), ts.ScriptTarget.ES2022, true, rel.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

/** A literal object/array/string as plain data; anything computed is `undefined` (an icon, a spread, a call). */
/**
 * The managers' names and plan-page titles (src/lib/managerNames.ts, THE ONE TABLE since 17 Nov 2026): SubNav's plan
 * rows say label: MANAGER_NAMES.<kind>.plan, read here so the menus and the help index carry the table's words.
 */
let managerNamesCache = null;
function managerNames() {
  if (managerNamesCache) return managerNamesCache;
  const out = {};
  for (const m of read("src/lib/managerNames.ts").matchAll(/^\s*([a-z]+): Object\.freeze\(\{ name: "([^"]+)", plan: "([^"]+)" \}\),/gm)) out[m[1]] = { name: m[2], plan: m[3] };
  managerNamesCache = out;
  return out;
}

function literal(node) {
  if (!node) return undefined;
  if (ts.isPropertyAccessExpression(node)) {
    const m = /^MANAGER_NAMES\.([a-z]+)\.(name|plan)$/.exec(node.getText());
    if (m) return managerNames()[m[1]]?.[m[2]];
  }
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (ts.isArrayLiteralExpression(node)) return node.elements.filter((e) => !ts.isSpreadElement(e)).map(literal);
  if (ts.isObjectLiteralExpression(node)) {
    const o = {};
    for (const p of node.properties) {
      if (!ts.isPropertyAssignment(p)) continue;
      const k = p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) ? p.name.text : null;
      if (k) o[k] = literal(p.initializer);
    }
    return o;
  }
  if (ts.isAsExpression(node) || ts.isParenthesizedExpression(node)) return literal(node.expression);
  return undefined;
}

// -- 1. the left rail and the menus ---------------------------------------------------

export function readRail() {
  const out = {};
  for (const m of read("src/components/IconRail.tsx").matchAll(/\{ key: "([a-z]+)", label: "([^"]+)", tagline: "([^"]+)"/g)) out[m[1]] = { label: m[2], tagline: m[3] };
  // 11 Nov 2026: the ARGUS and FORGE labels are constants (src/config/railLabels.ts), so they are easy to change.
  const consts = Object.fromEntries([...read("src/config/railLabels.ts").matchAll(/export const ([A-Z_]+) = "([^"]+)";/g)].map((m) => [m[1], m[2]]));
  for (const m of read("src/components/IconRail.tsx").matchAll(/\{ key: "([a-z]+)", label: ([A-Z_]+), tagline: "([^"]+)"/g)) if (consts[m[2]]) out[m[1]] = { label: consts[m[2]], tagline: m[3] };
  return out;
}

/** SUB_NAV_CONFIGS as data: { product: { productName, groups: [{ label, sectionId, items: [{ key, label, route, merged }] }] } }. */
export function readMenus() {
  const text = read("src/components/SubNav.tsx");
  const sf = src("src/components/SubNav.tsx");
  const consts = {};
  sf.forEachChild((n) => {
    if (!ts.isVariableStatement(n)) return;
    for (const d of n.declarationList.declarations) {
      if (ts.isIdentifier(d.name) && /_NAV$/.test(d.name.text) && d.initializer && ts.isObjectLiteralExpression(d.initializer)) consts[d.name.text] = literal(d.initializer);
    }
  });
  const map = {};
  const m = /export const SUB_NAV_CONFIGS[^=]*=\s*\{([\s\S]*?)\};/.exec(text);
  for (const row of m[1].matchAll(/^\s*([a-z]+): ([A-Z_]+|null),/gm)) {
    if (row[2] !== "null" && consts[row[2]]) map[row[1]] = consts[row[2]];
  }
  for (const cfg of Object.values(map)) {
    cfg.groups = (cfg.groups || []).filter(Boolean).map((g) => ({ ...g, items: (g.items || []).filter((i) => i && i.key && i.route) }));
  }
  return map;
}

/**
 * Each FORGE software's menu, the way the Portal production build shows it:
 * forgeSoftware.ts `sections` in order, each with its screens (a screen with no
 * section goes under the last; hidden screens are not in the menu; a screen
 * marked unreleased unless .env.production sets VITE_FORGE_HESTIA_PHASE2=0, the
 * same default as forgeSoftware.ts PHASE2_ON).
 * Read as TypeScript, never imported, like the rest of the menus.
 */
export function forgeMenus() {
  const sf = src("src/pages/forge/forgeSoftware.ts");
  let list = null;
  sf.forEachChild((n) => {
    if (!ts.isVariableStatement(n)) return;
    for (const d of n.declarationList.declarations) {
      if (ts.isIdentifier(d.name) && d.name.text === "FORGE_SOFTWARE" && d.initializer) {
        let init = d.initializer;
        while (ts.isAsExpression(init) || ts.isCallExpression(init) || ts.isParenthesizedExpression(init)) init = ts.isCallExpression(init) ? init.arguments[0] : init.expression;
        list = literal(init);
      }
    }
  });
  if (!Array.isArray(list)) throw new Error("gen-help-index: FORGE_SOFTWARE in forgeSoftware.ts is not a plain list");
  const phase2 = !/^VITE_FORGE_HESTIA_PHASE2=0\s*$/m.test(read(".env.production"));
  return list.map((sw) => {
    const order = sw.sections?.length ? sw.sections : [""];
    const last = order[order.length - 1];
    const shown = (sw.screens || []).filter((sc) => !sc.hidden && (phase2 || !sc.unreleased));
    return {
      name: sw.name,
      slug: sw.slug,
      // plansSection (19 Nov 2026): that section's last row is Plan & Pricing (FORGE Plan & Pricing), as SubNav draws it.
      sections: order
        .map((label) => ({ label, items: [...shown.filter((sc) => (sc.section && order.includes(sc.section) ? sc.section : last) === label).map((sc) => sc.label), ...(sw.plansSection === label ? ["Plan & Pricing"] : [])] }))
        .filter((g) => g.items.length > 0),
    };
  });
}

/** Every menu row as { product, key, label, route, merged }. */
export function menuRows() {
  const out = [];
  for (const [product, cfg] of Object.entries(readMenus())) for (const g of cfg.groups) for (const i of g.items) out.push({ product, section: g.label || null, ...i });
  return out;
}

/**
 * The live menu as help/topics.ts MenuTree: each root (the rail's labels, the
 * gear, Home, the account menu) and its groups and rows, the way a How To
 * writes a path ("CRM & Marketing → Outreach → Campaigns"). Merged rows have
 * no menu row, so they are not in it. The account menu is read from
 * components/AccountMenu.tsx (its sections and items) and the All settings
 * page's tiles (pages/settings/SettingsRoutes.tsx).
 */
export function menuTree() {
  const rail = readRail();
  const tree = {};
  for (const [product, cfg] of Object.entries(readMenus())) {
    const root = product === "settings" ? "Settings (the gear)" : (rail[product]?.label || cfg.productName);
    const kids = [];
    for (const g of cfg.groups) {
      const items = g.items.filter((i) => !i.merged).map((i) => i.label);
      if (g.label) kids.push({ label: g.label, items });
      else kids.push(...items.map((label) => ({ label })));
    }
    tree[root] = kids;
  }
  // A client's Consulting menu (AppShell builds it from src/lib/consultingClient.ts:
  // Home, Requests, Projects, Files, Access with the 17 Nov 2026 redesign on;
  // Service Requests, Deliverables, Projects with it off). Its rows sit under the
  // same rail button as the agency's, so "Consulting → Files" is a real path.
  const consultingRoot = rail.consulting?.label || "Consulting";
  if (tree[consultingRoot]) {
    const clientRows = [...read("src/lib/consultingClient.ts").matchAll(/\{ key: "client_consulting_[a-z_]+", label: "([^"]+)"/g)].map((m) => m[1]);
    for (const label of clientRows) if (!tree[consultingRoot].some((k) => k.label === label)) tree[consultingRoot].push({ label });
  }
  tree.Home = [];
  // FORGE software (13 Nov 2026, rel/hestia-1119): its menu is made from forgeSoftware.ts
  // (SubNav's FORGE_NAV spreads FORGE_SOFTWARE, which this reader cannot evaluate), so each
  // software is a root of its own, as a How To writes it: "HESTIA → Contacts → People".
  for (const sw of forgeMenus()) tree[sw.name] = sw.sections.map((sec) => ({ label: sec.label, items: sec.items }));
  // A rail entry with no menu of its own is a root too (Ask IDA, 11 Nov 2026: the full chat page).
  for (const r of Object.values(rail)) if (!(r.label in tree) && r.label !== "Home") tree[r.label] = [];
  // The account menu: <MenuSection label="..."> holds <MenuItem ... label="..." /> (and <InstallAppItem label="..." />,
  // "Install the app", 11 Nov 2026); All settings is the last link.
  const menu = read("src/components/AccountMenu.tsx");
  const account = [];
  for (const sec of menu.matchAll(/<MenuSection label="([^"]+)">([\s\S]*?)<\/MenuSection>/g)) {
    const items = [...sec[2].matchAll(/<(?:MenuItem|InstallAppItem)\b[\s\S]*?\blabel="([^"]+)"/g)].map((m) => m[1]);
    account.push({ label: sec[1], items });
    // "Account menu (top right) → Help" names an item of the My account section directly.
    account.push(...items.map((label) => ({ label })));
  }
  // Several sign-ins (8 Dec 2026, approved mockup MOCKUP_MULTI_SIGNIN_2026-12-08): the Switch sign-in section
  // (its rows are the browser's own sign-ins, so only Add another sign-in is a fixed item) and the two sign-outs.
  if (/data-tour="account-signins"/.test(menu) && />\s*Switch sign-in\s*</.test(menu)) {
    const fixed = ["Add another sign-in"].filter((l) => menu.includes(l));
    account.push({ label: "Switch sign-in", items: fixed });
    account.push(...fixed.map((label) => ({ label })));
  }
  for (const label of ["Sign out of this sign-in", "Sign out of all"]) if (menu.includes(label)) account.push({ label });
  const tiles = [...read("src/pages/settings/SettingsRoutes.tsx").matchAll(/\{ to: '[^']+', label: '([^']+)'/g)].map((m) => m[1]);
  account.push({ label: "All settings", items: tiles });
  tree["Account menu (top right)"] = account;
  return tree;
}

// -- 2. the routes ----------------------------------------------------------------

/** Every <Route path> in App.tsx with its full path, and what it renders (a redirect, a founder wall, a page). */
export function readRoutes() {
  const sf = src("src/App.tsx");
  const out = [];
  const attr = (el, name) => {
    for (const a of el.attributes.properties) {
      if (ts.isJsxAttribute(a) && a.name.getText(sf) === name) {
        if (!a.initializer) return true;
        if (ts.isStringLiteral(a.initializer)) return a.initializer.text;
        return a.initializer.getText(sf);
      }
    }
    return undefined;
  };
  const walk = (node, base, founder) => {
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const open = ts.isJsxElement(node) ? node.openingElement : node;
      if (open.tagName.getText(sf) === "Route") {
        const p = attr(open, "path");
        const index = attr(open, "index") === true;
        const element = String(attr(open, "element") || "");
        const full = index ? base : typeof p === "string" ? (p.startsWith("/") ? p : `${base.replace(/\/$/, "")}/${p}`) : base;
        const isFounder = founder || /RequireFounderRoute/.test(element);
        if (typeof p === "string" || index) {
          out.push({ path: full, redirect: /^\{\s*<Navigate\b/.test(element), founder: isFounder, element: element.replace(/\s+/g, " ").slice(0, 100) });
        }
        if (ts.isJsxElement(node)) node.children.forEach((c) => walk(c, full, isFounder));
        return;
      }
    }
    ts.forEachChild(node, (c) => walk(c, base, founder));
  };
  walk(sf, "", false);
  return out;
}

/** The keys /app/services/:serviceKey answers (ServiceRouter's cases). */
export function readRouterKeys() {
  return [...new Set([...read("src/pages/ServiceRouter.tsx").matchAll(/case '([a-z0-9_]+)'/g)].map((m) => m[1]))].sort();
}

// -- 5. the feature catalog --------------------------------------------------------

export function readSeed(seedPath = SEED_PATH) {
  if (!existsSync(seedPath)) return null;
  const s = JSON.parse(readFileSync(seedPath, "utf8"));
  const rows = Array.isArray(s) ? s : s.features;
  return Object.fromEntries(rows.map((r) => [r.key, r]));
}

// -- building ----------------------------------------------------------------------

const PRODUCT_NAME = { spark: "SPARK", oliver: "OLIVER", arion: "ARION", stella: "STELLA", argus: "ARGUS", forge: "FORGE", consulting: "Consulting", settings: "Settings" };
const TIER_NAME = { lite: "Lite", standard: "Standard", pro: "Pro", business: "Business", active: "Active" };

/**
 * The managers' rows (src/lib/managers.ts feature + page keys): platform-api decides them by the IDA level Ultra
 * (lib/idaTier.js IDA_GATED_FEATURES, 17 Nov 2026), not by a product tier, so the help says "IDA Ultra".
 */
let idaUltraKeys = null;
export function IDA_ULTRA_KEYS() {
  if (idaUltraKeys) return idaUltraKeys;
  idaUltraKeys = new Set([...read("src/lib/managers.ts").matchAll(/[ {,](?:feature|page): "([a-z0-9_]+)"/g)].map((m) => m[1]));
  return idaUltraKeys;
}

/**
 * "SPARK Pro", "SPARK Pro with the leadgen add-on", "a Pro plan" (a platform-level
 * row with a tier: any product at that tier, as the catalog's needs words say;
 * Property Maps, 3 Nov 2026), null when every plan has it.
 */

export function planWords(row) {
  if (!row) return null;
  const prod = row.product ? (PRODUCT_NAME[row.product] || row.product.toUpperCase()) : "";
  const parts = [];
  if (row.min_tier) parts.push(prod ? `${prod} ${TIER_NAME[row.min_tier] || row.min_tier}` : `a ${TIER_NAME[row.min_tier] || row.min_tier} plan`);
  if (row.addon) parts.push(`the ${String(row.addon).replace(/_/g, " ")} add-on${row.addon_min_tier ? ` (${TIER_NAME[row.addon_min_tier] || row.addon_min_tier})` : ""}`);
  return parts.length ? parts.join(" with ") : null;
}

/** The first one or two sentences of a tour's words, as the page's purpose when nothing better is kept. */
export function firstSentences(text, n = 2) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  if (!t) return "";
  const parts = t.match(/[^.!?]+[.!?]+(\s|$)/g) || [t];
  return parts.slice(0, n).join("").trim();
}

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const CONTENT_PRODUCTS = ["spark", "oliver", "arion", "stella", "argus", "consulting", "forge"];

/** Every ServiceRouter case that only redirects (a <Navigate>), the cases that fall through into one included. */
export function readRouterRedirects() {
  const text = read("src/pages/ServiceRouter.tsx");
  const ms = [...text.matchAll(/case '([a-z0-9_]+)':/g)];
  const out = new Set();
  let pending = [];
  for (let i = 0; i < ms.length; i++) {
    const end = i + 1 < ms.length ? ms[i + 1].index : text.length;
    const body = text.slice(ms[i].index + ms[i][0].length, end);
    pending.push(ms[i][1]);
    if (!body.trim()) continue;
    if (/^\s*(\/\/[^\n]*\n\s*)*return\s*<Navigate\b/.test(body)) pending.forEach((k) => out.add(k));
    pending = [];
  }
  return out;
}

/**
 * Router cases that answer under another key's page (an old address of the
 * same page). The coverage test accepts them; anything else must be indexed.
 */
export const ROUTER_ALIASES = Object.freeze({
  lumen_overview: "spark_overview",
  lumen_contacts: "spark_contacts",
  lumen_campaigns: "spark_campaigns",
  lumen_leads: "spark_lead_inbox",
});

/** App routes that are not a page a business is sent to, and why. Everything else under /app must be in the index. */
export const ROUTE_EXCLUDED = Object.freeze({
  "/app": "the signed-in layout, not a page",
  "/app/services/:serviceKey": "the product pages; each key is checked against the router's cases",
  "/app/services/forge/:software/*": "custom software built for one business; its own menu and help",
  "/app/services/forge/reports/:page": "the five IDA Visual Analytics & Custom Reports pages; each has its own entry under its menu row (16 Nov 2026)",
  "/app/services/:legacyForgeKey/:id": "an old address that redirects",
  "/app/services/consulting/tenant-workspace/:tenantId": "the consulting team's view of a client",
  "/app/spark/leadgen": "the layout around the lead search pages",
  "/app/spark/pricing": "an old address that sends people to Plan & Pricing",
  "/app/settings/brand": "an agency's own brand page, shown only to an agency's people with the agency platform switched on; taught by the How To agency-platform",
});

/**
 * The business names the index may never carry (the dev database's businesses
 * and the client list the tests keep), read at build time from the test
 * fixtures so an auto-derived sentence naming one is dropped here too.
 */
function bannedNames() {
  const out = [];
  try {
    const f = JSON.parse(read("test/fixtures/help-banned-names.json"));
    out.push(...(f.dev || []), ...(f.clients || []));
  } catch { /* no fixture: the safety test still scans the file */ }
  const m = /export const CLIENT_NAMES = \[([\s\S]*?)\]/.exec(existsSync(path.join(ROOT, "test", "client-names.mjs")) ? read("test/client-names.mjs") : "");
  if (m) out.push(...[...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]));
  // A FORGE software's own name is a product in the menu, not a client: "Hestia" is on
  // test/client-names.mjs for the document templates (D-146), and HESTIA is sold on the pricing
  // page (16 Nov 2026). The help names the product; the templates' denylist keeps the word.
  const products = new Set(forgeSoftwareNames().map((n) => n.toLowerCase()));
  return [...new Set(out)].filter((n) => !products.has(String(n).toLowerCase()));
}

/**
 * The FORGE software names (src/pages/forge/forgeSoftware.ts FORGE_SOFTWARE, each software's `name`),
 * read as text, never imported. rel/hestia-1119 makes the same exception from its forgeMenus().
 */
export function forgeSoftwareNames() {
  const text = read("src/pages/forge/forgeSoftware.ts");
  const list = text.slice(text.indexOf("export const FORGE_SOFTWARE"));
  return [...new Set([...list.matchAll(/^ {4}name:\s*'([^']+)'/gm)].map((x) => x[1]))];
}
const NAMES = bannedNames();

/** Auto-derived words are kept only when they are safe and plain; hand-kept words must be, or the build stops. */
function safeOrNull(text, names = NAMES) {
  if (!text) return null;
  return unsafeHits(text, names).length ? null : text;
}
function requireSafe(where, text) {
  const hits = unsafeHits(text, NAMES);
  if (hits.length) throw new Error(`help/helpTerms.ts ${where}: ${hits.map((h) => `${h.why} ("${h.match}")`).join(", ")} in: ${text}`);
  return text;
}

const autoAsks = (name) => {
  const n = String(name).replace(/\s*\(.*?\)\s*/g, " ").trim().toLowerCase();
  return [`where is ${n}`, `how do I use ${n}`, `open ${n}`];
};
/** The hand-kept asks, filled to three with the plain ones, six at most. */
const asksFor = (kept, name) => [...new Set([...(kept || []), ...((kept || []).length >= 3 ? [] : autoAsks(name))])].slice(0, 6);

/** A catalog feature's name, without the tier notes in brackets. */
const cleanFeatureName = (name) => String(name || "").replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s*\+\s*/g, " and ").replace(/\s+/g, " ").trim();

/**
 * The index. Pure given its inputs (the menus, the catalog, the content, the
 * seed and the hand-kept terms), so the test builds it the same way and compares.
 */
export async function buildHelpIndex({ seedPath = SEED_PATH } = {}) {
  const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
  const [{ SERVICE_CATALOG }, terms, content, topics] = await Promise.all([
    imp("src/config/serviceCatalog.ts"),
    imp("src/help/helpTerms.ts"),
    Promise.all(CONTENT_PRODUCTS.map((p) => imp(`src/journeys/content/${p}Pages.ts`).then((m) => [p, Object.values(m).find((v) => v && typeof v === "object")]))),
    imp("src/help/topics.ts"),
  ]);
  const CONTENT = Object.fromEntries(content);
  // Settings' journey reads the four products' content (journeys/settingsJourney.ts).
  CONTENT.settings = { ...CONTENT.arion, ...CONTENT.oliver, ...CONTENT.spark, ...CONTENT.stella, ...CONTENT.argus };
  const rail = readRail();
  const menus = readMenus();
  const seed = readSeed(seedPath);
  const catalog = Object.fromEntries(SERVICE_CATALOG.map((s) => [s.key, s]));

  // Every hand-kept word is checked before anything is built.
  for (const [k, t] of Object.entries({ ...terms.PAGE_TERMS, ...terms.FEATURE_TERMS })) {
    for (const s of [t.name, t.answer, t.via, ...(t.asks || []), ...(t.steps || []), ...(t.synonyms || [])]) if (s) requireSafe(k, s);
  }
  for (const x of terms.EXTRA_PAGES) for (const s of [x.name, x.answer, ...x.path, ...x.asks, ...(x.steps || []), ...(x.synonyms || [])]) requireSafe(x.id, s);
  for (const [k, list] of Object.entries(terms.CONTROLS)) for (const c of list) for (const s of [c.name, c.where, c.answer, ...c.asks, ...(c.steps || []), ...(c.synonyms || [])]) if (s) requireSafe(`${k} control`, s);
  // Every word of every Help topic, the How To included, under the same rules.
  for (const t of topics.HELP_TOPICS) {
    for (const s of [t.title, t.short, t.answer, t.learn, t.open.label, ...t.path, ...t.asks, ...t.sections.flatMap((x) => [x.heading, ...(x.text || []), ...(x.steps || [])])]) if (s) requireSafe(`help topic ${t.id}`, s);
  }

  const entries = [];
  const byId = new Map();
  const add = (e) => {
    if (byId.has(e.id)) return byId.get(e.id);
    byId.set(e.id, e);
    entries.push(e);
    return e;
  };
  const featureOf = (key) => {
    const row = seed?.[key];
    if (!row) return null;
    return { key, product: row.product || null, min_tier: row.min_tier || null, addon: row.addon || null, availability: row.availability || "live", plan: IDA_ULTRA_KEYS().has(key) ? "IDA Ultra" : planWords(row) };
  };
  const cut = (key) => seed?.[key]?.availability === "hidden";
  const synonymsFor = (key, label, extra = []) => {
    const t = terms.PAGE_TERMS[key] || {};
    return [...new Set([...(t.synonyms || []), ...extra, ...(seed?.[key]?.aliases || [])]
      .filter((s) => typeof s === "string" && s.trim() && s.toLowerCase() !== String(label).toLowerCase())
      .map((s) => safeOrNull(s)).filter(Boolean))];
  };
  const answerFor = (key, cat, c) => {
    const t = terms.PAGE_TERMS[key] || {};
    return t.answer || safeOrNull(cat?.description) || safeOrNull(firstSentences(c?.body)) || `${t.name || cat?.displayName || key}.`;
  };

  // 1. every menu row, in menu order. A merged row has no menu row of its own:
  // it opens from its parent page, which helpTerms.MERGED_INTO names.
  for (const [product, cfg] of Object.entries(menus)) {
    const railLabel = product === "settings" ? "Settings (the gear)" : (rail[product]?.label || cfg.productName);
    for (const g of cfg.groups) {
      const section = g.label || null;
      for (const item of g.items) {
        if (cut(item.key) || terms.NOT_PAGES[item.key]) continue;
        // A row with its own name may have its own copy (journeys/pageGuide.ts: content[item.id] || content[item.key]).
        const c = (item.id && CONTENT[product]?.[item.id]) || CONTENT[product]?.[item.key];
        const cat = catalog[item.key];
        const t = terms.PAGE_TERMS[item.key] || {};
        const titleHead = c?.title ? c.title.split(/\s+[—-]\s+/)[0] : null;
        add({
          id: item.key,
          kind: product === "settings" ? "setting" : "page",
          name: t.name || item.label,
          product: product === "settings" ? (seed?.[item.key]?.product || item.key.split("_")[0]) : product,
          area: railLabel,
          section,
          path: item.merged ? null : [railLabel, section, item.label].filter(Boolean),
          route: item.route,
          answer: answerFor(item.key, cat, c),
          asks: asksFor(t.asks, t.name || item.label),
          ...(t.steps ? { steps: t.steps } : {}),
          synonyms: synonymsFor(item.key, t.name || item.label, [cat?.displayName, titleHead, t.name ? item.label : null]),
          feature: featureOf(item.key),
          related: [],
          // A row with its own name is its own journey step (journeys/pageGuide.ts), so the tour starts on it.
          // A merged row with openFrom (an agent's job, 12 Nov 2026) keeps its own step, started from its card.
          tourStep: (!item.merged || item.openFrom) && c ? `${product}.${item.id || item.key}` : null,
          inMenu: !item.merged,
          parent: item.merged ? terms.MERGED_INTO[item.key] || null : null,
          via: t.via || null,
        });
      }
    }
  }

  // 2. pages outside the menus: the account menu, the Settings hub, and the
  // pages a button opens (helpTerms.EXTRA_PAGES says where each one lives).
  for (const x of terms.EXTRA_PAGES) {
    if (cut(x.feature || x.id)) continue;
    add({
      id: x.id, kind: x.kind || "page", name: x.name, product: x.product || null, area: x.path[0],
      section: x.path.length > 2 ? x.path[1] : null, path: x.path, route: x.route,
      answer: x.answer, asks: asksFor(x.asks, x.name), ...(x.steps ? { steps: x.steps } : {}), synonyms: synonymsFor(x.id, x.name, x.synonyms || []),
      feature: featureOf(x.feature || x.id), related: [], tourStep: x.tourStep || null, inMenu: false, parent: x.parent || null, via: null,
      ...(x.routes ? { routes: x.routes } : {}),
    });
  }

  // 2b. the Help topics: the high-level answer, its page, its three ways in.
  // A topic's parent is the page it opens, so a topic and its page are one answer.
  const serviceKey = (route) => (/^\/app\/services\/([a-z0-9_]+)/.exec(route || "") || [])[1] || null;
  for (const t of topics.HELP_TOPICS) {
    const key = serviceKey(t.open.route);
    const page = entries.find((e) => (e.kind === "page" || e.kind === "setting") && (e.id === key || e.route === t.open.route));
    add({
      id: `topic:${t.id}`, kind: "topic", name: t.short, product: page?.product || null, area: t.path[0],
      section: t.path.length > 2 ? t.path[1] : null, path: [...t.path], route: t.open.route,
      answer: topics.topicAnswer(t), asks: [...new Set(t.asks)], synonyms: [t.title], feature: page?.feature || (key ? featureOf(key) : null),
      related: [], tourStep: null, inMenu: false, parent: page?.id || null, via: null, topic: t.id,
    });
  }

  // 3. catalog pages with no menu row: reached from a button on another page
  // (MERGED_INTO), or by a link only (no path: in the index, never answered).
  for (const s of SERVICE_CATALOG) {
    if (byId.has(s.key) || cut(s.key) || terms.NOT_PAGES[s.key]) continue;
    const t = terms.PAGE_TERMS[s.key] || {};
    add({
      id: s.key, kind: "page", name: t.name || s.displayName, product: seed?.[s.key]?.product || null, area: null, section: null,
      path: null, route: s.route, answer: answerFor(s.key, s, null), asks: asksFor(t.asks, t.name || s.displayName),
      ...(t.steps ? { steps: t.steps } : {}), synonyms: synonymsFor(s.key, t.name || s.displayName), feature: featureOf(s.key), related: [],
      tourStep: null, inMenu: false, parent: terms.MERGED_INTO[s.key] || null, via: t.via || null,
    });
  }
  // Router cases that render a page but have no catalog row and no menu row.
  for (const [key, x] of Object.entries(terms.ROUTER_PAGES || {})) {
    if (byId.has(key)) continue;
    add({
      id: key, kind: "page", name: x.name, product: x.product || null, area: null, section: null, path: null, route: `/app/services/${key}`,
      answer: x.answer, asks: asksFor(x.asks, x.name), synonyms: x.synonyms || [], feature: featureOf(key), related: [], tourStep: null, inMenu: false, parent: x.parent, via: x.via || null,
    });
  }

  // A page with no menu row of its own reads its path through its parent: "<parent's path> > <the button>".
  const resolvePath = (e, seen = new Set()) => {
    if (e.path) return e.path;
    if (!e.parent || seen.has(e.id)) return null;
    seen.add(e.id);
    const p = byId.get(e.parent);
    const pp = p ? resolvePath(p, seen) : null;
    return pp ? [...pp, e.via || e.name] : null;
  };
  for (const e of entries) {
    e.path = resolvePath(e);
    if (e.path && !e.area) { e.area = e.path[0]; e.section = e.path.length > 2 ? e.path[1] : null; }
    if (!e.tourStep && e.parent && byId.get(e.parent)?.tourStep) e.tourStep = byId.get(e.parent).tourStep;
    delete e.via;
  }

  // 4. the main controls: the hand-kept ones, then any on-page tour stop that names one.
  for (const e of [...entries]) {
    const product = e.tourStep ? e.tourStep.split(".")[0] : null;
    const c = product ? CONTENT[product]?.[e.id] : null;
    const kept = terms.CONTROLS[e.id] || [];
    const fromTour = (c?.onPage || []).filter((o) => o.controlName && !kept.some((k) => k.name === o.controlName))
      .map((o) => ({ name: o.controlName, answer: firstSentences(o.body), asks: o.controlAsks || [], selector: o.targetSelector || null }));
    for (const ctl of [...kept, ...fromTour]) {
      add({
        id: `${e.id}#${slug(ctl.name)}`, kind: "control", name: ctl.name, product: e.product, area: e.area, section: e.section,
        path: e.path ? [...e.path, ctl.where || ctl.name] : null, route: ctl.route || e.route, answer: ctl.answer,
        asks: asksFor(ctl.asks, ctl.name), ...(ctl.steps ? { steps: ctl.steps } : {}),
        synonyms: ctl.synonyms || [], feature: ctl.feature ? featureOf(ctl.feature) : e.feature, related: [e.id],
        tourStep: e.tourStep, inMenu: e.inMenu, parent: e.id, selector: ctl.selector || null,
      });
    }
  }

  // 5. every live catalog feature that is not a page: an entry pointing at the page it lives on.
  if (seed) {
    for (const row of Object.values(seed)) {
      if (row.availability !== "live" || byId.has(row.key) || terms.NOT_PAGES[row.key] || /^forge_(?!catalog$|integrations$)/.test(row.key) && row.kind === "page") continue;
      const home = terms.FEATURE_HOME.byKey[row.key] || terms.FEATURE_HOME.byGroup[row.group] || null;
      const h = home ? byId.get(home) : null;
      const t = terms.FEATURE_TERMS[row.key] || {};
      const name = t.name || cleanFeatureName(row.name);
      add({
        id: row.key, kind: "feature", name, product: row.product || h?.product || null, area: h?.area || null, section: h?.section || null,
        path: h?.path ? [...h.path, name] : null, route: h?.route || null,
        answer: t.answer || safeOrNull(`${name}${h ? `, on ${h.name}` : ""}.`) || `${h?.name || "A feature"}.`,
        asks: asksFor(t.asks && t.asks.length ? t.asks : [`can I use ${name.toLowerCase()}`, `where is ${name.toLowerCase()}`, `do I have ${name.toLowerCase()}`], name),
        synonyms: synonymsFor(row.key, name), feature: featureOf(row.key), related: h ? [h.id] : [],
        tourStep: h?.tourStep || null, inMenu: false, parent: h?.id || null,
      });
    }
  }

  // 6. related: the hand-kept ones first, then the page's neighbors in its section.
  for (const e of entries) {
    if (e.kind === "control" || e.kind === "feature" || e.kind === "topic") continue;
    const kept = (terms.RELATED[e.id] || []).filter((id) => byId.has(id));
    const siblings = entries.filter((o) => o !== e && (o.kind === "page" || o.kind === "setting") && o.inMenu && o.section && o.area === e.area && o.section === e.section).map((o) => o.id);
    e.related = [...new Set([...kept, ...siblings])].slice(0, 4);
  }

  // What the coverage test accepts without an entry: router cases that only
  // redirect, cases cut from the product, old aliases; and the App routes
  // that are not a page (ROUTE_EXCLUDED, the founder's pages, redirects).
  const redirects = readRouterRedirects();
  const excludedKeys = {};
  for (const k of readRouterKeys()) {
    if (byId.has(k)) continue;
    if (redirects.has(k)) excludedKeys[k] = "an old address that redirects";
    else if (cut(k)) excludedKeys[k] = "cut from the product in the feature catalog";
    else if (ROUTER_ALIASES[k]) excludedKeys[k] = `an old address of ${ROUTER_ALIASES[k]}`;
    else if (terms.NOT_PAGES[k]) excludedKeys[k] = terms.NOT_PAGES[k];
  }
  const excludedRoutes = {};
  for (const r of readRoutes()) {
    if (!r.path.startsWith("/app")) continue;
    if (ROUTE_EXCLUDED[r.path]) excludedRoutes[r.path] = ROUTE_EXCLUDED[r.path];
    else if (r.redirect) excludedRoutes[r.path] = "redirects to another page";
    else if (r.founder || /^\/app\/admin(\/|$)/.test(r.path)) excludedRoutes[r.path] = "the platform team's own pages";
  }

  // Live catalog rows that are custom software built for one business (FORGE builds): their own menu and help.
  const excludedFeatures = {};
  if (seed) for (const row of Object.values(seed)) {
    if (row.availability === "live" && !byId.has(row.key) && /^forge_/.test(row.key)) excludedFeatures[row.key] = "custom software built for one business; its own menu and help";
  }
  const pages = entries.filter((e) => e.kind === "page" || e.kind === "setting");
  return {
    $comment: "GENERATED by scripts/gen-help-index.mjs from the menus, the routes, the page catalog, the walkthrough content, the feature catalog and src/help/helpTerms.ts. Do not edit by hand: change the source and run the script.",
    counts: {
      pages: pages.length,
      pages_answerable: pages.filter((e) => e.path).length,
      controls: entries.filter((e) => e.kind === "control").length,
      features: entries.filter((e) => e.kind === "feature").length,
      pages_with_tour: pages.filter((e) => e.tourStep).length,
      topics: entries.filter((e) => e.kind === "topic").length,
    },
    excluded: { router_keys: excludedKeys, routes: excludedRoutes, not_pages: { ...terms.NOT_PAGES }, features: excludedFeatures },
    entries,
  };
}

/**
 * The knowledge base check (scripts/help-kb-coverage.json, read at build time
 * only): each shipped feature the guides describe, with its entry; a covered
 * row whose entry is missing is a broken row; gaps are listed.
 */
export function kbCoverage(index) {
  const m = JSON.parse(read("scripts/help-kb-coverage.json"));
  const ids = new Set(index.entries.map((e) => e.id));
  const rows = m.rows.map((r) => ({ ...r, ok: r.status !== "covered" || ids.has(r.entry) }));
  return {
    covered: rows.filter((r) => r.status === "covered"),
    gaps: rows.filter((r) => r.status === "gap"),
    notShipped: rows.filter((r) => r.status === "not_shipped"),
    broken: rows.filter((r) => !r.ok),
  };
}

export function serialize(index) {
  return JSON.stringify(index, null, 1) + "\n";
}

const isMain = !!process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  const index = await buildHelpIndex();
  const text = serialize(index);
  const c = index.counts;
  if (process.argv.includes("--check")) {
    const now = existsSync(INDEX_PATH) ? readFileSync(INDEX_PATH, "utf8").replace(/\r\n/g, "\n") : "";
    if (now !== text) { console.error("src/help/helpIndex.json is stale: run node --import ./scripts/test-ts-loader.mjs scripts/gen-help-index.mjs"); process.exit(1); }
    console.log(`help index is current: ${c.pages} pages, ${c.controls} controls, ${c.features} features`);
  } else {
    writeFileSync(INDEX_PATH, text);
    console.log(`wrote src/help/helpIndex.json: ${c.pages} pages (${c.pages_answerable} with a click path, ${c.pages_with_tour} with a tour), ${c.controls} controls, ${c.features} features`);
  }
  const kb = kbCoverage(index);
  console.log(`knowledge base: ${kb.covered.length} covered, ${kb.gaps.length} gaps, ${kb.notShipped.length} not shipped${kb.broken.length ? `, ${kb.broken.length} BROKEN rows` : ""}`);
  for (const g of kb.gaps) console.log(`  gap: ${g.feature} (${g.source})${g.note ? `: ${g.note}` : ""}`);
  for (const b of kb.broken) console.log(`  BROKEN: ${b.feature} names ${b.entry}, which is not in the index`);
  const noTour = index.entries.filter((e) => (e.kind === "page" || e.kind === "setting") && e.path && !e.tourStep);
  console.log(`pages with a click path and no tour: ${noTour.length}${noTour.length ? `: ${noTour.map((e) => e.id).join(", ")}` : ""}`);
}
