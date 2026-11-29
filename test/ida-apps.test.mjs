// test/ida-apps.test.mjs - the installable Portal on a computer and a phone, and the Talk to IDA
// demo hand-off (built 11 Nov 2026 on rel/ida-candidate-1112).
//
// Brandon, 10 Nov 2026 (SCOPE_IDA_APPS_DESKTOP_MOBILE_2026-11-10, MOCKUP_IDA_MOBILE_APP_2026-11-10):
// "We need a desktop app and we need our mobile apps. Both with our HD logo as the icon. The mobile
// version is limited so you can do basics, easy proposals and quotes but the creative studio is
// basically desktop or online only, same with the Workflow builders, etc. It's more look at
// reporting find out what you need to work on and ask IDA questions."
// Brandon, 11 Nov 2026 00:37Z (SCOPE_IDA_VOICE_AND_DEMO_2026-11-10): the demo visit id is carried
// into Start free -> sign-up -> paid subscription.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { BRAND_HOSTS, IA_THEME, IDA_THEME, themeForKey } from "../src/config/brand.ts";
import { QUICK_ACTIONS, quickActionsFor } from "../src/components/mobile/quickActions.ts";
import { PHONE_REPORTS, REPORT_GROUPS, isReportRoute, phoneReportsFor } from "../src/components/mobile/phoneReports.ts";
import { INSIGHTS_KEYS } from "../src/analytics/insightsNav.ts";
import { parseBIAddress } from "../src/analytics/insightsBI.ts";
import { PHONE_STOP_PAGES, phoneStopForPage, STOP_TITLE } from "../src/lib/phoneStop.ts";
import { DEMO_VISIT_KEY, captureDemoVisit, clearDemoVisit, parseDemoVisitId, readDemoVisit, withDemoVisit } from "../src/lib/demoVisit.ts";
import { topicById } from "../src/help/topics.ts";
import { INSTALL_APP_STEP } from "../src/journeys/content/accountPages.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const pub = (p) => path.join(ROOT, "public", p.replace(/^\//, ""));

/** A PNG's width and height from its IHDR chunk. */
function pngSize(file) {
  const b = readFileSync(file);
  assert.equal(b.toString("ascii", 1, 4), "PNG", `${file} is a PNG`);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

describe("1. the install icon and manifest follow the address", () => {
  test("the IDA manifest: IDA AI, Midnight, the approved HD icons at 192, 512 and maskable 512", () => {
    const m = JSON.parse(read("public/ida-manifest.webmanifest"));
    assert.equal(m.name, "IDA AI");
    assert.equal(m.short_name, "IDA");
    assert.equal(m.theme_color, "#0F1630");
    assert.equal(m.background_color, "#0F1630", "the Midnight splash");
    const by = (purpose, size) => m.icons.find((i) => i.purpose === purpose && i.sizes === size);
    assert.equal(by("any", "192x192").src, "/ida-icon-192.png");
    assert.equal(by("any", "512x512").src, "/ida-icon-512.png");
    assert.equal(by("maskable", "512x512").src, "/ida-maskable-512.png", "Android's adaptive icon has its own safe-zone art");
    for (const i of m.icons) {
      assert.ok(existsSync(pub(i.src)), i.src);
      assert.doesNotMatch(i.src, /^\/(icon|apple|favicon)/, `${i.src} is an IA file`);
      if (i.type === "image/png") assert.deepEqual(pngSize(pub(i.src)), i.sizes.split("x").map(Number), i.src);
    }
    for (const s of m.shortcuts) for (const i of s.icons) assert.equal(i.src, "/ida-icon-192.png");
  });
  test("the store and home-screen sizes are in the build: 180 (iPhone), 1024 (stores), 16 and 32 and the .ico (tabs)", () => {
    assert.deepEqual(pngSize(pub("/ida-apple-touch-icon.png")), [180, 180]);
    assert.deepEqual(pngSize(pub("/ida-icon-1024.png")), [1024, 1024]);
    assert.deepEqual(pngSize(pub("/ida-favicon-32.png")), [32, 32]);
    assert.deepEqual(pngSize(pub("/ida-favicon-16.png")), [16, 16]);
    assert.ok(readFileSync(pub("/ida-favicon.ico")).readUInt16LE(2) === 1, "a real .ico");
  });
  test("the IA manifest and icons are unchanged (current clients see no change)", () => {
    const m = JSON.parse(read("public/manifest.webmanifest"));
    assert.equal(m.name, "Intelligent Analytics Portal");
    assert.deepEqual(m.icons.map((i) => i.src), ["/icon-192.png", "/icon-512.png", "/icon-192.png", "/icon-512.png", "/icon-ia.svg"]);
    assert.deepEqual({ ...IA_THEME.links }, {});
  });
  test("on the IDA address every tab and home-screen link swaps to an IDA file that exists", () => {
    assert.equal(IDA_THEME.links["/favicon.ico"], "/ida-favicon.ico");
    assert.equal(IDA_THEME.links["/manifest.webmanifest"], "/ida-manifest.webmanifest");
    assert.equal(IDA_THEME.links["/apple-touch-icon.png"], "/ida-apple-touch-icon.png");
    for (const to of Object.values(IDA_THEME.links)) assert.ok(existsSync(pub(to)), to);
  });
  test("the install words and icon per address", () => {
    assert.deepEqual([IA_THEME.installName, IA_THEME.appIcon], ["the Portal", "/icon-192.png"]);
    assert.deepEqual([IDA_THEME.installName, IDA_THEME.appIcon], ["IDA", "/ida-icon-192.png"]);
    assert.equal(themeForKey("ida").appIcon, IDA_THEME.links["/icon-192.png"], "the card shows the manifest's own icon");
    const card = read("src/components/mobile/HomeScreenCard.tsx");
    assert.match(card, /src=\{BRAND_THEME\.appIcon\}/);
    assert.match(card, /Add \{BRAND_THEME\.installName\} to your home screen/);
    assert.doesNotMatch(card, /src="\/icon-192\.png"/, "no IA icon typed into the card");
    assert.match(read("src/components/InstallPrompt.tsx"), /Add \{BRAND_THEME\.installName\} to your home screen/);
  });
  test("the service worker's notification icon and offline files follow the address, IDA hosts = brand.ts", () => {
    const sw = read("public/sw.js");
    const load = (hostname) => {
      const self = { location: { origin: `https://${hostname}`, hostname }, registration: {}, addEventListener: () => {}, clients: {} };
      new Function("self", "caches", "fetch", sw)(self, {}, () => {});
      return self.__sw;
    };
    const idaHosts = Object.entries(BRAND_HOSTS).filter(([, k]) => k === "ida").map(([h]) => h).sort();
    assert.deepEqual([...load("ida.localhost").IDA_HOSTS].sort(), idaHosts);
    for (const h of idaHosts) {
      const w = load(h);
      assert.equal(w.NOTIFY_ICON, "/ida-icon-192.png", h);
      for (const f of w.SHELL.filter((p) => p !== w.OFFLINE_URL)) { assert.match(f, /^\/ida-/, f); assert.ok(existsSync(pub(f)), f); }
    }
    const ia = load("portal.intelligentanalyticsdm.com");
    assert.equal(ia.NOTIFY_ICON, "/icon-192.png");
    assert.deepEqual(ia.SHELL, ["/offline.html", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png", "/favicon.svg", "/icon-ia.svg"]);
    assert.match(sw, /icon: NOTIFY_ICON,\s*badge: NOTIFY_ICON/);
  });
});

describe("2. Install the app on a computer: the account menu, never a modal", () => {
  const menu = read("src/components/AccountMenu.tsx");
  test("My account has Install the app: the browser's install window, else the How To", () => {
    assert.match(menu, /<MenuSection label="My account">[\s\S]*<InstallAppItem label="Install the app"/);
    assert.match(menu, /if \(canInstall\) void promptInstall\(\);\s*else navigate\(INSTALL_HOWTO_ROUTE\);/);
    assert.match(menu, /export const INSTALL_HOWTO_ROUTE = '\/app\/help\/install-the-app';/);
    assert.match(menu, /if \(installed\) return null;/, "nothing once it runs as the installed app");
    assert.doesNotMatch(menu, /IadmModal|role="dialog"/, "no modal over the page");
  });
  test("the How To it opens exists, with a Tour and a Self Guided that never installs", () => {
    const t = topicById("install-the-app");
    assert.equal(t.title, "Install IDA on your phone or computer");
    assert.deepEqual(t.path, ["Account menu (top right)", "Install the app"]);
    assert.ok(t.tour.includes("settings.settings_install_app"));
    assert.deepEqual(t.selfGuided, ["settings.settings_install_app"]);
    assert.ok(INSTALL_APP_STEP.doIt.every((d) => d.advance === "next"), "the practice only points");
    const steps = t.sections.flatMap((s) => s.steps || []).join("\n");
    assert.match(steps, /Install the app/);
    assert.match(steps, /Add to Home Screen/);
    assert.match(steps, /Add to Dock/);
  });
});

describe("3. the phone: Home, Reports, +, Ask, Menu", () => {
  test("Reports: each product's existing Insights Overview, grouped All, Money, Customers, Online", () => {
    assert.deepEqual([...REPORT_GROUPS], ["All", "Money", "Customers", "Online"]);
    const nav = read("src/components/SubNav.tsx");
    for (const r of PHONE_REPORTS) assert.ok(nav.includes(`route: "${r.route}"`), `${r.route} is a menu page`);
    assert.deepEqual(phoneReportsFor((p) => p === "oliver").map((r) => r.key), ["oliver_insights"]);
    assert.ok(isReportRoute("/app/services/spark_ia_insights_trends"));
    assert.ok(!isReportRoute("/app/services/oliver_invoices"));
  });
  test("Reports opens the Insights BI v2 Overview (approved 11 Nov 2026) for ARION, SPARK and OLIVER, and each product's Insights home", () => {
    for (const r of PHONE_REPORTS) {
      assert.equal(r.route, `/app/services/${INSIGHTS_KEYS[r.product].home}`, `${r.key} opens ${r.product}'s Insights home`);
      if (r.product === "arion" || r.product === "spark" || r.product === "oliver") {
        const a = parseBIAddress(INSIGHTS_KEYS[r.product].home);
        assert.equal(a?.view, "overview", `${r.key} lands on the BI v2 Overview`);
      }
    }
    // Every BI v2 page (Trends, Intelligence, All reports) lights the Reports tab.
    for (const p of ["arion", "spark", "oliver"]) {
      for (const k of ["home", "trends", "intelligence", "reports"]) assert.ok(isReportRoute(`/app/services/${INSIGHTS_KEYS[p][k]}`), `${p} ${k}`);
    }
  });
  test("+ starts with Quick quote and Proposal from a template, and Quotes & Proposals opens them", () => {
    const first = quickActionsFor("overview").slice(0, 2);
    assert.deepEqual(first.map((a) => [a.label, a.route]), [
      ["Quick quote", "/app/services/oliver_quotes?new=quote"],
      ["Proposal from a template", "/app/services/oliver_quotes?new=proposal"],
    ]);
    const page = read("src/pages/oliver/OliverQuotesProposalsPage.tsx");
    assert.match(page, /useQuickAddParam\(\["quote", "proposal"\], \(what\) => setCreateOpen\(what === "proposal" \? "proposal" : "quote"\)\)/);
    assert.equal(QUICK_ACTIONS.filter((a) => a.route.includes("oliver_quotes")).length, 2);
  });
  test("the shell: the bar's Reports opens the sheet, Ask opens the chat, the floating bubble steps aside on a phone", () => {
    const shell = read("src/components/AppShell.tsx");
    assert.match(shell, /onReports=\{\(\) => \{[^}]*setReportsOpen\(true\); \}\}/);
    assert.match(shell, /onAsk=\{\(\) => \{[^}]*openAskArgus\(\); \}\}/);
    assert.match(shell, /<ReportsSheet open=\{reportsOpen\}/);
    const bot = read("src/components/argus/ArgusChatbot.tsx");
    // With the Ask IDA chat (11 Nov 2026) the bubble's own rule is showBubble; the phone bar keeps it off a phone,
    // and the tab is lit while the chat is open at any size.
    assert.match(bot, /\{showBubble && !phoneBar && \(/);
    assert.match(bot, /announceAskArgusOpen\(size !== "closed"\)/);
    assert.match(read("src/components/mobile/MobileTabBar.tsx"), /export const ASK_TAB_LABEL = "Ask IDA";/, "plan 1.9: the chat is Ask IDA");
    assert.match(read("src/components/HeaderBar.tsx"), /data-phone-search/, "Search moved from the bar to the header");
  });
  test("Creative Studio's editors say Open this on a tablet or computer on a phone; the rest of ARION does not", () => {
    // PBP-27 (28 Nov 2026): Social Hub's calendar and the Media library open on a phone; only the editors stop.
    assert.deepEqual(Object.keys(PHONE_STOP_PAGES).sort(), ["my_brand_compose", "my_brand_image_studio", "my_brand_templates"]);
    assert.equal(phoneStopForPage("my_brand_calendar"), null, "Social Hub opens on a phone");
    assert.equal(phoneStopForPage("my_brand_assets"), null, "the Media library opens on a phone");
    assert.equal(phoneStopForPage("arion_business_reviews"), null);
    assert.equal(phoneStopForPage("argus_workflows"), null, "the workflow list stays; its canvas stops in FlowBuilderModal");
    assert.match(STOP_TITLE, /^Open this on a tablet or computer$/);
    const router = read("src/pages/ServiceRouter.tsx");
    assert.match(router, /const stop = phoneStopForPage\(service\.key\);\s*if \(page && stop\) page = <PhonePageGate/);
    assert.match(read("src/components/flows/FlowBuilderModal.tsx"), /if \(props\.open && isPhone\) return <PhoneStop/);
  });
});

describe("4. the Talk to IDA demo hand-off: /pricing?demo=<visitId> -> demo_visit_id", () => {
  const ID = "3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
  const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
  test("only a UUID is a visit id", () => {
    assert.equal(parseDemoVisitId(ID.toUpperCase()), ID);
    for (const bad of ["", "abc", "1; drop table", `${ID}x`, null, 42, "{3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d}"]) assert.equal(parseDemoVisitId(bad), null, String(bad));
  });
  test("?demo= is kept for this tab and taken off the address; a bad one keeps nothing and replaces nothing", () => {
    const s = mem();
    const r = captureDemoVisit(`?platform=arion&demo=${ID}&billing=annual`, s);
    assert.deepEqual(r, { search: "?platform=arion&billing=annual", visitId: ID, present: true });
    assert.equal(s.getItem(DEMO_VISIT_KEY), ID);
    const bad = captureDemoVisit("?demo=not-a-visit", s);
    assert.deepEqual(bad, { search: "", visitId: null, present: true });
    assert.equal(readDemoVisit(s), ID, "a bad id never replaces a good one");
    assert.deepEqual(captureDemoVisit("?plan=pro", s).present, false);
  });
  test("every sign-up body carries it as demo_visit_id; none when there is no visit; cleared after the sign-up", () => {
    const s = mem();
    assert.deepEqual(withDemoVisit({ email: "a@b.co" }, s), { email: "a@b.co" });
    s.setItem(DEMO_VISIT_KEY, ID);
    assert.deepEqual(withDemoVisit({ email: "a@b.co" }, s), { email: "a@b.co", demo_visit_id: ID });
    clearDemoVisit(s);
    assert.equal(readDemoVisit(s), null);
    const api = read("src/lib/signupCheckout.ts");
    assert.match(api, /const withSignupBrand = <T extends object>\(body: T\) => withDemoVisit\(\{ \.\.\.body, signup_brand: ADDRESS_BRAND_KEY \}\);/);
    for (const fn of ["createSignupCheckout", "createSignupCartCheckout", "createSignupComplete"]) {
      assert.match(api, new RegExp(`function ${fn}\\([\\s\\S]*?withSignupBrand\\(`), `${fn} sends it`);
    }
    assert.match(api, /"\/signup\/complete",[\s\S]*?\);\s*\/\/[^\n]*\n\s*clearDemoVisit\(\);/);
    assert.match(read("src/pages/signup/SignupPage.tsx"), /useState\(keepDemoVisitFromAddress\);/);
  });
  test("it is never shown and never kept beyond the tab", () => {
    const src = read("src/lib/demoVisit.ts");
    assert.doesNotMatch(src.replace(/^\s*\/\/.*$/gm, ""), /localStorage|console\./);
    assert.doesNotMatch(read("src/pages/signup/SignupPage.tsx"), /demo_visit_id|readDemoVisit/);
  });
});

test("5. the new words on screen: no em dash, never tenant or credits", () => {
  const files = [
    "src/components/mobile/MobileTabBar.tsx", "src/components/mobile/ReportsSheet.tsx", "src/components/mobile/phoneReports.ts",
    "src/help/howto/install-the-app.ts", "src/lib/demoVisit.ts",
  ];
  const strings = (t) => [...t.matchAll(/"([^"\n]{3,})"|>([^<>{}\n]{3,})</g)].map((m) => m[1] || m[2]);
  for (const f of files) {
    for (const s of strings(read(f))) {
      assert.doesNotMatch(s, /—/, `${f}: em dash in "${s}"`);
      assert.doesNotMatch(s, /\btenants?\b|\bcredits?\b/i, `${f}: "${s}"`);
    }
  }
  for (const a of QUICK_ACTIONS.filter((x) => x.product === "oliver").slice(0, 2)) assert.doesNotMatch(`${a.label} ${a.hint}`, /—/);
  assert.doesNotMatch(JSON.stringify(INSTALL_APP_STEP), /—/);
});
