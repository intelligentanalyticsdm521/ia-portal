// test/mobile-app-shell.test.mjs — the phone and tablet app shell
// (SCOPE_MOBILE_TABLET_APP_2026-10-23, Phase 1).
//
// The browser half is scripts/dev/phone-layout-check.mjs (every Phase 1 route
// at 390x844, 768x1024 and 1180x820 in a real Chromium: no page wider than the
// screen, five 44px tab-bar slots on a phone, an icon rail in tablet portrait).
// This half pins the pieces a DOM is not needed for:
//
//   A. one breakpoint system: one JSON, read by lib/breakpoints.ts AND by
//      tailwind.config.js, and the size answers at the edges
//   B. Brandon's quick actions (23 Oct) and the manifest's home-screen
//      shortcuts are the same list
//   C. the service worker caches the shell only: never API data, never
//      index.html, and push is still handled
//   D. every phase route is a real page
//   E. the shell wires the tab bar, the menu sheet and the icon rail
//
// Mutations run on 2026-10-23 (each broke a test below, then was restored):
//   1. breakpoints.json phoneMax 767 -> 800        -> A "768 is tablet" RED
//   2. sw.js: networkFirstNoStore puts the page    -> C "index.html is never cached" RED
//   3. manifest: drop the New job shortcut         -> B "shortcuts match" RED
//   4. AppShell: render IconRail without compact   -> E "tablet portrait icons" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

import {
  PHONE_MAX, TABLET_MIN, TABLET_MAX, DESKTOP_MIN, MIN_TAP, VERIFY_SIZES,
  breakpointFor, navModeFor, orientationFor,
} from "../src/lib/breakpoints.ts";
import { QUICK_ACTIONS, MANIFEST_SHORTCUT_KEYS, quickActionsFor } from "../src/components/mobile/quickActions.ts";
import { PHASE_ROUTES } from "../scripts/dev/phone-layout-routes.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");

describe("A. one breakpoint system", () => {
  test("the tokens are the scope's numbers", () => {
    assert.equal(PHONE_MAX, 767);
    assert.equal(TABLET_MIN, 768);
    assert.equal(TABLET_MAX, 1180);
    assert.equal(DESKTOP_MIN, 1181);
    assert.equal(MIN_TAP, 44);
  });
  test("768 is tablet, 767 is phone, 1180 is tablet, 1181 is desktop", () => {
    assert.equal(breakpointFor(390), "phone");
    assert.equal(breakpointFor(767), "phone");
    assert.equal(breakpointFor(768), "tablet");
    assert.equal(breakpointFor(1180), "tablet");
    assert.equal(breakpointFor(1181), "desktop");
  });
  test("nav mode: sheet on a phone, icons in tablet portrait, full in tablet landscape", () => {
    assert.equal(navModeFor(390, 844), "sheet");
    assert.equal(navModeFor(768, 1024), "icons");
    assert.equal(navModeFor(1180, 820), "full");
    assert.equal(navModeFor(1440, 900), "full");
    assert.equal(orientationFor(768, 1024), "portrait");
  });
  test("the walk's three sizes", () => {
    assert.deepEqual(VERIFY_SIZES.map((s) => `${s.width}x${s.height}`), ["390x844", "768x1024", "1180x820"]);
  });
  test("tailwind reads the same JSON (no second copy of the numbers)", () => {
    const tw = read("tailwind.config.js");
    assert.match(tw, /src\/config\/breakpoints\.json/);
    assert.match(tw, /tablet: `\$\{BP\.tabletMin\}px`/);
    assert.match(tw, /desk: `\$\{BP\.desktopMin\}px`/);
  });
});

describe("B. quick actions (Brandon, 23 Oct 2026)", () => {
  test("each product's actions are the ones he named", () => {
    const by = (p) => QUICK_ACTIONS.filter((a) => a.product === p).map((a) => a.label);
    // IDA apps, 11 Nov 2026 ("easy proposals and quotes"): Quick quote and Proposal from a template first.
    assert.deepEqual(by("oliver"), ["Quick quote", "Proposal from a template", "New invoice", "New job", "New customer"]);
    assert.deepEqual(by("stella"), ["Snap a receipt", "Record an expense"]);
    assert.deepEqual(by("spark"), ["New contact", "Write a newsletter"]);
    assert.deepEqual(by("arion"), ["New post", "Reply to reviews"]);
  });
  test("the product you are in comes first", () => {
    assert.equal(quickActionsFor("stella")[0].product, "stella");
    assert.equal(quickActionsFor("overview")[0].product, "oliver");
    assert.equal(quickActionsFor("oliver", (p) => p !== "spark").some((a) => a.product === "spark"), false);
  });
  test("Snap a receipt is a camera, not a page", () => {
    assert.equal(QUICK_ACTIONS.find((a) => a.key === "snap_receipt").capture, "receipt");
    const sheet = read("src/components/mobile/QuickAddSheet.tsx");
    assert.match(sheet, /capture="environment"/);
  });
  test("the manifest's home-screen shortcuts are the same actions, same addresses", () => {
    const manifest = JSON.parse(read("public/manifest.webmanifest"));
    const urls = manifest.shortcuts.map((s) => s.url);
    const want = MANIFEST_SHORTCUT_KEYS.map((k) => QUICK_ACTIONS.find((a) => a.key === k).route);
    assert.deepEqual(urls, want);
    assert.deepEqual(manifest.shortcuts.map((s) => s.name), ["New invoice", "Snap a receipt", "New job", "New contact"]);
  });
  test("every ?new= a quick action sends is read by its page", () => {
    const readers = {
      invoice: "src/pages/oliver/OliverInvoicesPage.tsx",
      job: "src/pages/oliver/OliverJobBoardPage.tsx",
      customer: "src/pages/oliver/OliverContactsPage.tsx",
      receipt: "src/pages/stella/accounting/ReceiptsPage.tsx",
      expense: "src/pages/stella/StellaShell.tsx",
      quote: "src/pages/oliver/OliverQuotesProposalsPage.tsx",
      proposal: "src/pages/oliver/OliverQuotesProposalsPage.tsx",
    };
    for (const [what, file] of Object.entries(readers)) {
      assert.match(read(file), new RegExp(`useQuickAddParam\\([^)]*"${what}"`), `${file} opens on ?new=${what}`);
    }
  });
});

describe("C. the service worker: app shell only (the crew app's policy)", () => {
  const sw = read("public/sw.js");
  // Load the real worker in a sandbox and ask its own classify() — the policy,
  // not a regex over the source.
  const handlers = {};
  const self = {
    location: { origin: "https://portal.example" },
    registration: { scope: "https://portal.example/", showNotification: () => {} },
    addEventListener: (name, fn) => { handlers[name] = fn; },
    clients: {}, skipWaiting: () => {},
  };
  new Function("self", "caches", "fetch", sw)(self, {}, () => {});
  const { classify, staleCaches, SHELL } = self.__sw;
  const req = (url, mode = "cors", method = "GET") => ({ url, mode, method });
  const O = "https://portal.example";

  test("a page load is navigate (network, never stored): index.html is never cached", () => {
    assert.equal(classify(req(`${O}/app/services/oliver_invoices`, "navigate"), O), "navigate");
    assert.equal(classify(req(`${O}/index.html`, "navigate"), O), "navigate");
    assert.ok(!SHELL.includes("/index.html") && !SHELL.includes("/"));
    // networkFirstNoStore never calls cache.put.
    const fn = sw.slice(sw.indexOf("async function networkFirstNoStore"), sw.indexOf("async function cacheFirst"));
    assert.doesNotMatch(fn, /\.put\(/);
    assert.match(fn, /caches\.match\(OFFLINE_URL\)/);
  });
  test("API data is never touched: other origins and same-origin non-shell paths bypass", () => {
    assert.equal(classify(req("http://localhost:8081/invoices"), O), "bypass");
    assert.equal(classify(req("https://platform-api.example/me/entitlements"), O), "bypass");
    assert.equal(classify(req(`${O}/api/anything`), O), "bypass");
    assert.equal(classify(req(`${O}/assets/x.js`, "cors", "POST"), O), "bypass");
  });
  test("only hashed build files and the shell files are cached", () => {
    assert.equal(classify(req(`${O}/assets/index-abc123.js`), O), "immutable");
    assert.equal(classify(req(`${O}/offline.html`), O), "shell");
    assert.equal(classify(req(`${O}/manifest.webmanifest`), O), "bypass");
    assert.match(sw, /!type\.includes\('text\/html'\)/);
  });
  test("an update waits for the person (no skipWaiting on install), old caches are swept", () => {
    const install = sw.slice(sw.indexOf("addEventListener('install'"), sw.indexOf("addEventListener('activate'"));
    assert.doesNotMatch(install, /skipWaiting/);
    assert.match(sw, /event\.data\.type === 'SKIP_WAITING'\) self\.skipWaiting\(\)/);
    assert.deepEqual(staleCaches(["iadm-portal-shell-v1", "iadm-portal-shell-v2", "other"], "iadm-portal-shell-v2"), ["iadm-portal-shell-v1"]);
  });
  test("push and notificationclick are still handled", () => {
    assert.equal(typeof handlers.push, "function");
    assert.equal(typeof handlers.notificationclick, "function");
  });
  test("the offline page says the scope's sentence and has Retry", () => {
    const html = read("public/offline.html");
    assert.match(html, /You're offline/);
    assert.match(html, /We'll pick up where you left off/);
    assert.match(html, /Retry/);
  });
  test("main.tsx keeps the stale-chunk reload and registers the worker; the toast is in the shell", () => {
    const main = read("src/main.tsx");
    assert.match(main, /vite:preloadError/);
    assert.match(main, /registerShellWorker\(\)/);
    assert.match(read("src/components/AppShell.tsx"), /<UpdateToast \/>/);
  });
});

describe("iOS", () => {
  const html = read("index.html");
  test("apple-mobile-web-app-capable, status bar, touch icon and a splash per device", () => {
    assert.match(html, /apple-mobile-web-app-capable" content="yes"/);
    assert.match(html, /apple-mobile-web-app-status-bar-style/);
    assert.match(html, /rel="apple-touch-icon"/);
    const splashes = [...html.matchAll(/apple-touch-startup-image"[^>]*href="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(splashes.length >= 7);
    for (const s of splashes) assert.ok(existsSync(path.join(ROOT, "public", s)), `${s} exists`);
    assert.match(html, /viewport-fit=cover/);
  });
});

describe("D. every phase route is a real page", () => {
  const app = read("src/App.tsx");
  const nav = read("src/components/SubNav.tsx");
  for (const r of PHASE_ROUTES) {
    test(r.path, () => {
      const m = r.path.match(/^\/app\/services\/([a-z0-9_]+)$/);
      if (m) assert.ok(nav.includes(`route: "${r.path}"`), `${r.path} is in the menu`);
      else assert.ok(app.includes(`path="${r.path.replace(/^\/app\//, "")}"`), `${r.path} is routed`);
    });
  }
});

describe("E. the shell", () => {
  const shell = read("src/components/AppShell.tsx");
  test("phone: the tab bar and the full-screen menu sheet with the SAME rail and menu", () => {
    assert.match(shell, /<MobileTabBar/);
    assert.match(shell, /data-menu-sheet/);
    assert.match(shell, /data-subnav-host="sheet"[\s\S]{0,700}<SubNav config=\{subNavConfig\} inMenu \/>/);
  });
  test("tablet portrait: the rail is icons and the menu slides over", () => {
    assert.match(shell, /compact=\{isIconNav\}/);
    assert.match(shell, /data-subnav-host=\{isIconNav \? "overlay" : undefined\}/);
  });
  test("the tab bar is Home, Reports, Quick add, Ask, Menu (IDA apps, 11 Nov 2026)", () => {
    const bar = read("src/components/mobile/MobileTabBar.tsx");
    const order = ["<span>Home</span>", "<span>Reports</span>", 'aria-label="Quick add"', "{askLabel}", "<span>Menu</span>"];
    let at = -1;
    for (const o of order) { const i = bar.indexOf(o); assert.ok(i > at, `${o} in order`); at = i; }
  });
  test("modals are full-screen sheets on a phone", () => {
    const modal = read("src/components/IadmModal.tsx");
    assert.match(modal, /const width = isPhone \? "100vw"/);
    assert.match(modal, /height: "100dvh"/);
  });
});

describe("F. cards on a phone (DataTable) and the STELLA glance cards", async () => {
  const { phoneCardSlots } = await import("../src/components/oliver/ui/DataTable.tsx");
  const { businessCash } = await import("../src/pages/stella/StellaGlanceCards.tsx");
  const { telHref, directionsHref, addressLine } = await import("../src/components/mobile/contactLinks.ts");
  test("a table's columns land in the card's slots", () => {
    const s = phoneCardSlots([
      { key: "date", phone: "hide" }, { key: "desc", phone: "title" }, { key: "amt", align: "right" },
      { key: "status", phone: "status" }, { key: "memo" }, { key: "act", phone: "full" },
    ]);
    assert.equal(s.title.key, "desc");
    assert.equal(s.amount.key, "amt");
    assert.deepEqual(s.status.map((c) => c.key), ["status"]);
    assert.deepEqual(s.lines.map((c) => c.key), ["memo"]);
    assert.deepEqual(s.full.map((c) => c.key), ["act"]);
  });
  test("no hints: first column is the title, first right-aligned is the amount", () => {
    const s = phoneCardSlots([{ key: "a" }, { key: "b" }, { key: "c", align: "right" }]);
    assert.equal(s.title.key, "a");
    assert.equal(s.amount.key, "c");
    assert.deepEqual(s.lines.map((c) => c.key), ["b"]);
  });
  test("phone-only columns never reach the desktop table", () => {
    assert.match(read("src/components/oliver/ui/DataTable.tsx"), /const tableColumns = columns\.filter\(\(c\) => !c\.phoneOnly\)/);
  });
  test("cash is the business's bank accounts, not cards or personal ones", () => {
    const c = businessCash([
      { type: "depository", current: 100, is_personal_card: false },
      { type: "depository", current: 50, is_personal_card: true },
      { type: "credit", current: 400 },
    ]);
    assert.deepEqual(c, { total: 100, count: 1, leftOut: 2 });
    assert.deepEqual(businessCash(null), { total: 0, count: 0, leftOut: 0 });
  });
  test("tap to call and directions", () => {
    assert.equal(telHref("(515) 344-7126"), "tel:5153447126");
    assert.equal(telHref("12"), null);
    assert.equal(addressLine({ address_line_1: "3 Test Way", city: "Springfield", state: "IA", postal_code: "50001" }), "3 Test Way, Springfield, IA 50001");
    assert.match(directionsHref("3 Test Way, Springfield, IA"), /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=3%20Test%20Way/);
    assert.equal(directionsHref(null), null);
  });
});
