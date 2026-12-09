// Codex phone r8 (9 Dec 2026): a site switch reads the site list once, ignores stale answers, never leaves Loading up for good;
// the picker lists recently added first; Social channels shows the latest posts when a channel has none this month.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { newestOnly, shareInFlight } from "../src/lib/newestRead.ts";
import { pickerOptions } from "../src/arion/siteLabel.ts";
import { latestOnChannel, postsOnChannel } from "../src/lib/socialChannelPosts.ts";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("1 Ten readers of the site list at once make one request", async () => {
  const open = new Map(); let calls = 0;
  const make = () => { calls++; return new Promise((r) => setTimeout(() => r("sites"), 10)); };
  const all = await Promise.all(Array.from({ length: 10 }, () => shareInFlight(open, "t", make)));
  assert.equal(calls, 1);
  assert.equal(all.length, 10);
  assert.equal(open.size, 0);
  await shareInFlight(open, "t", make);
  assert.equal(calls, 2); // a later read is a new request
});

test("2 A slow answer for the site you left is not the newest read", () => {
  const g = newestOnly();
  const first = g.start(); const second = g.start();
  assert.equal(g.isNewest(first), false);
  assert.equal(g.isNewest(second), true);
});

test("3 The site switch no longer restarts the site-list read, and stale reads are dropped", () => {
  const c = src("src/arion/useArionContext.ts");
  assert.match(c, /\}, \[activeTenantId, apiBaseUrl, getToken, setSearchParams, storageKey\]\);/);
  assert.match(c, /searchParamsRef\.current/);
  assert.match(c, /if \(mine !== readNo\.current\) return;/);
  assert.match(c, /sharedListArionSites\(b\)/);
  const p = src("src/arion/sites/PostsHub.tsx");
  assert.match(p, /if \(mine === readNo\.current\) \{ setData/);
});

test("4 Loading gives up after 10 seconds with Try again", () => {
  const u = src("src/arion/components/Ui.tsx");
  assert.match(u, /LOADING_GIVE_UP_MS = 10000/);
  assert.match(u, /Couldn't load this\./);
  assert.match(u, />Try again</);
});

test("5 Site picker: recently added first, the count in the search box", () => {
  const sites = [
    { siteId: "a", name: "Old", primaryDomain: "old.com", createdAt: "2026-01-01T00:00:00Z" },
    { siteId: "b", name: "Newest", primaryDomain: "new.com", createdAt: "2026-12-08T00:00:00Z" },
    { siteId: "c", name: "Mid", primaryDomain: "mid.com", createdAt: "2026-06-01T00:00:00Z" },
  ];
  assert.deepEqual(pickerOptions(sites, "a", "a", "").map((o) => o.siteId), ["b", "c", "a"]);
  assert.match(src("src/arion/components/ArionPageHeader.tsx"), /Search \$\{sites\.length\} websites/);
});

test("6 A channel with no posts this month shows its latest posts under an honest label", () => {
  const NOW = Date.parse("2026-12-09T12:00:00Z");
  const ps = [
    { id: "1", body: "a", status: "draft", when: "2026-11-19T00:00:00Z", platforms: ["facebook"] },
    { id: "2", body: "b", status: "draft", when: "2026-10-02T00:00:00Z", platforms: ["facebook"] },
  ];
  assert.equal(postsOnChannel(ps, "facebook", NOW).length, 0);
  assert.deepEqual(latestOnChannel(ps, "facebook").map((p) => p.id), ["1", "2"]);
  assert.match(src("src/pages/myBrand/SocialChannelsPage.tsx"), /Latest posts \(none this month yet\)/);
});

test("7 The same GET asked twice at once is one request, in both ARION request layers", () => {
  const a = src("src/lib/arionApi.ts");
  assert.match(a, /shareInFlight\(getsInFlight, /);
  assert.match(a, /async function requestJsonOnce<T>/);
  const s = src("src/arion/sites/siteOpsApi.ts");
  assert.match(s, /shareInFlight\(siteGetsInFlight, /);
  assert.match(s, /const requestOnce = useCallback/);
});

test("8 The Overview keeps its inquiries mounted beside the overview, not inside the part that swaps itself for Loading", () => {
  const w = src("src/arion/pages/website/WebsiteOverview.tsx");
  assert.match(w, /<WordPressSiteOverview onTrouble=[^>]*>\s*\{activeSiteId && \(\s*<div[^>]*data-website-inquiries>[\s\S]*?<SpamStoppedLine siteId=\{activeSiteId\} \/>\s*<WebsiteInquiries siteId=\{activeSiteId\}/);
  // and the part that swaps itself for Loading no longer holds them
  const wp = w.slice(w.indexOf("function WordPressSiteOverview"));
  assert.doesNotMatch(wp, /<WebsiteInquiries /);
  assert.doesNotMatch(wp, /<SpamStoppedLine /);
});

test("9 A page piece that mounts right after another reuses the site list read (8 s); an explicit refresh asks again", () => {
  const c = src("src/arion/useArionContext.ts");
  assert.match(src("src/arion/sitesCache.ts"), /SITES_REUSE_MS = 8000/);
  assert.match(c, /refresh\(\{ reuse: true \}\)/);
  assert.match(c, /const hit = reuse \? recentSites</);
});

test("10 Overview on a WordPress site: the inquiries, then the Consulting upsell, both outside the part that swaps for Loading", () => {
  const w = src("src/arion/pages/website/WebsiteOverview.tsx");
  const i = w.indexOf("<WordPressSiteOverview onTrouble");
  const inq = w.indexOf("<WebsiteInquiries siteId={activeSiteId}", i);
  const up = w.indexOf("<ConsultingUpsell", i);
  assert.ok(i > 0 && inq > i && up > inq, "overview, then inquiries, then the upsell");
  const wp = w.slice(w.indexOf("function WordPressSiteOverview"));
  assert.doesNotMatch(wp, /<ConsultingUpsell/);
});

// Every writer that can change the site list, and the layer it goes through. A write under /arion/sites in any of the three
// request layers throws the recent site list away (forgetSitesCache), and an explicit refresh() never reuses it.
const WRITERS = [
  ["Add a website (add-website, check-domain, followups)", "src/arion/addWebsite/addWebsiteApi.ts", /writesSiteList\(init\.method, '\/arion\/sites\/add-website'\)/],
  ["Provision a site (POST /arion/sites/provision)", "src/lib/arionApi.ts", /writesSiteList\(params\.method, params\.path\)/],
  ["Staging create, sync, push, switch; publish; mode (siteOps)", "src/arion/sites/siteOpsApi.ts", /writesSiteList\(init\.method, path\)/],
];
test("11 Every site add / staging writer forgets the recent site list", () => {
  for (const [what, file, re] of WRITERS) {
    const t = src(file);
    assert.match(t, re, what);
    assert.match(t, /forgetSitesCache/, what);
  }
  // the three layers are the only code that talks to /arion/sites with a write: nothing else may fetch it directly
  const callers = ["src/pages/sites/AddWebsiteFlow.tsx", "src/pages/sites/AddSiteFlow.tsx", "src/arion/sites/StagingControls.tsx"];
  for (const f of callers) assert.doesNotMatch(src(f).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""), /fetch\(/, `${f} writes through a request layer`);
  assert.match(src("src/arion/useArionContext.ts"), /reuse = !!\(opts && typeof opts === 'object'/);
});

test("12 What counts as a write to the site list", async () => {
  const { writesSiteList } = await import("../src/arion/sitesCache.ts");
  assert.equal(writesSiteList("POST", "/arion/sites/add-website"), true);
  assert.equal(writesSiteList("POST", "/arion/sites/provision"), true);
  assert.equal(writesSiteList("POST", "/arion/sites/ABC/staging/create"), true);
  assert.equal(writesSiteList("PATCH", "/arion/sites/ABC"), true);
  assert.equal(writesSiteList("DELETE", "/arion/sites/ABC"), true);
  assert.equal(writesSiteList("GET", "/arion/sites"), false);
  assert.equal(writesSiteList(undefined, "/arion/sites"), false);
  assert.equal(writesSiteList("POST", "/arion/seo/ai-prompts"), false);
});

test("13 No Portal code renames or deletes a website (if one is added it goes through a layer that forgets the list, and this list grows)", () => {
  const a = src("src/lib/arionApi.ts");
  assert.doesNotMatch(a, /method: .(DELETE|PATCH|PUT).[^\n]*path: `\/arion\/sites\/\$\{[^}]*\}`/);
  assert.doesNotMatch(a, /path: `\/arion\/sites\/\$\{[^}]*\}`[^\n]*method: .(DELETE|PATCH|PUT)./);
});
