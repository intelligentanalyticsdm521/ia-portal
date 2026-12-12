// Codex re-run, round 2 (7 Dec 2026): the money column sorts largest first, Site speed and Posts open on the
// primary website, the home page size shows beside the speed results, the posts list says what is scheduled,
// a post's title opens it to read, and the Strategic Business Plan header is compact on a phone.
// MUTATION CHECK (7 Dec 2026): nextSort ignoring firstDirection -> "first click on a money column" RED; primarySiteId
// returning sites[0] -> "primary website" RED. Both restored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("first click on a money column sorts largest first, then smallest, then the list's own order (D-CODEX-INVOICE-AMOUNT-FIRST-CLICK)", async () => {
  const { nextSort, sortRows } = await import("../src/components/oliver/ui/DataTable.tsx");
  assert.deepEqual(nextSort(null, "amount", "desc"), { key: "amount", direction: "desc" });
  assert.deepEqual(nextSort({ key: "amount", direction: "desc" }, "amount", "desc"), { key: "amount", direction: "asc" });
  assert.equal(nextSort({ key: "amount", direction: "asc" }, "amount", "desc"), null);
  assert.deepEqual(nextSort(null, "customer"), { key: "customer", direction: "asc" }, "a text column still opens A to Z");
  const rows = [{ a: 5 }, { a: 900 }, { a: 40 }];
  assert.deepEqual(sortRows(rows, [{ key: "a", sortAccessor: (r) => r.a }], nextSort(null, "a", "desc")).map((r) => r.a), [900, 40, 5]);
  const table = read("src/components/oliver/ui/DataTable.tsx");
  assert.match(table, /align === "right" \? "desc" : "asc"/, "a right-aligned (money, number) column opens descending");
  const inv = read("src/pages/oliver/OliverInvoicesPage.tsx");
  assert.match(inv, /header: "Amount",\s*align: "right",\s*sortable: true/, "the Amount column is right-aligned and sortable");
});

test("Site speed and Posts open on the business's primary website, marked in the picker (D-CODEX-SITE-DEFAULT-PRIMARY)", async () => {
  const { primarySiteId, defaultSite } = await import("../src/arion/siteLabel.ts");
  const mk = (siteId, primaryDomain, o = {}) => ({ siteId, primaryDomain, wpUrl: o.wpUrl === undefined ? `https://${primaryDomain}/wp-admin/` : o.wpUrl, createdAt: o.createdAt || "2026-01-01T00:00:00Z", status: o.status || "active", platform: o.platform || "wordpress" });
  const sites = [mk("A", "localhost:8084"), mk("B", "summit-lawn.com", { createdAt: "2026-03-01T00:00:00Z" }), mk("C", "summitlawn.net", { createdAt: "2026-02-01T00:00:00Z" })];
  assert.equal(primarySiteId(sites), "C", "live, connected, reachable; the oldest of those; not the first in the list");
  assert.equal(primarySiteId([mk("A", "localhost:8084"), mk("B", "abc.example.com")]), "A", "only test addresses: the first live connected one");
  assert.equal(primarySiteId([mk("A", "a.com", { status: "provisioning" }), mk("B", "b.com")]), "B", "a live website beats one still being set up");
  assert.equal(primarySiteId([mk("A", "a.com", { wpUrl: null }), mk("B", "b.com")]), "B", "a connected website beats one with no connection");
  assert.equal(primarySiteId([mk("A", "a.com", { wpUrl: null, platform: "static" }), mk("B", "b.com", { createdAt: "2026-05-01T00:00:00Z" })]), "A", "a static website lives on the platform: connected");
  assert.equal(primarySiteId([]), null);
  assert.equal(defaultSite(sites).siteId, "C");
  const ctx = read("src/arion/useArionContext.ts");
  assert.match(ctx, /\|\| defaultSite\(sites, ownWebsite\)/, "nothing picked: the primary site, not sites[0]");
  assert.match(ctx, /const fallbackId = defaultSite\(nextSites, ownWebsiteRef\.current\)\?\.siteId;/);
  assert.doesNotMatch(ctx, /nextSites\[0\]\?\.siteId/, "no read of the first site as the fallback");
  const head = read("src/arion/components/ArionPageHeader.tsx");
  assert.match(head + read("src/arion/siteLabel.ts"), /" \(main website\)"/, "the picker marks the main website");
});

test("the home page size shows beside the speed results, the number the Pages list shows (D-CODEX-SPEED-HOME-SIZE)", async () => {
  const { homePageSizeLine } = await import("../src/arion/pages/website/HomePageSize.tsx");
  assert.match(homePageSizeLine(null, null, null), /not measured yet/, "a website with no design and no kept size says so");
  assert.equal(homePageSizeLine(null, null, { mobile: { opportunities: [{ id: "total-byte-weight", display_value: "Total size was 2,345 KiB" }] } }), "2,345 KiB");
  const { normalizeSite } = await import("../src/design/schema.ts");
  const { checkPages } = await import("../src/arion/sites/pageChecks.ts");
  const design = normalizeSite({ pages: [{ id: "home", title: "Home", path: "/", sections: [] }] });
  const rows = checkPages(design, null);
  const home = rows.find((r) => r.path === "/") || rows[0];
  assert.equal(homePageSizeLine(design, null, null), `${home.totalKb} KB (before pictures), the same size the Pages list shows`);
  const speed = read("src/arion/pages/website/PerformanceCache.tsx");
  assert.match(speed, /<HomePageSize siteId=\{activeSiteId\}/);
});

test("the posts list says what is scheduled: a Status column, the planned date, a Scheduled link (D-CODEX-POSTS-STATUS-SCHEDULED)", async () => {
  const t = await import("../src/arion/utils/pagesTable.ts");
  const post = (status, extra = {}) => ({ pageId: Math.random(), title: "P", slug: "p", status, type: "post", modified: "2026-09-25T16:07:00Z", permalink: null, iaManaged: false, sectionCount: 0, editableSectionCount: 0, ...extra });
  const rows = [post("publish"), post("future", { date: "2026-12-20T15:00:00Z" }), post("draft"), post("pending"), post("trash")];
  assert.deepEqual(rows.map(t.statusWord), ["Published", "Scheduled", "Draft", "Draft", "In the bin"]);
  assert.match(t.statusDate(rows[1]).label, /Goes live/);
  assert.match(t.statusDate(rows[1]).when, /2026\/12\/20/, "the planned publish date");
  assert.match(t.statusDate(post("future")).when, /not sent/, "a scheduled post with no date from the website says so, never the last-modified date");
  assert.equal(t.statusDate(rows[0]).label, "Last Modified");
  const links = t.statusLinks([post("publish")], { alwaysScheduled: true });
  assert.deepEqual(links.map((l) => [l.label, l.count]), [["All", 1], ["Published", 1], ["Scheduled", 0], ["Drafts", 0]], "the Posts list always offers Scheduled");
  assert.ok(!t.statusLinks([post("publish")]).some((l) => l.view === "future"), "a list of pages shows Scheduled only once one is scheduled");
  assert.equal(t.filterPages(rows, "future", "").length, 1);
  assert.equal(t.stateSuffix(rows[2], { ownList: true, statusColumn: true }), "", "the column says the status; the title does not say it twice");
  const page = read("src/arion/pages/website/WebsitePages.tsx");
  assert.match(page, /statusLinks\(pages, \{ alwaysScheduled: kind === 'post' \}\)/);
  const hub = read("src/arion/sites/PostsHub.tsx");
  assert.doesNotMatch(hub, /counts\.scheduled > 0 \|\| view === 'scheduled'/, "the platform list shows Scheduled even at 0");
});

test("a post's title opens it to read; Edit is its own button and opens Website Studio (D-CODEX-POST-TITLE-READ-VIEW)", () => {
  const page = read("src/arion/pages/website/WebsitePages.tsx");
  assert.match(page, /kind === 'post' \? setReading\(p\) : onOpen\(p\.pageId\)/, "WordPress list: the title reads");
  assert.match(page, /data-testid="post-read-edit"[^>]*onClick=\{onEdit\}/, "Edit is a separate button");
  assert.match(page, /onEdit=\{\(\) => onOpen\(reading\.pageId\)\}/, "Edit opens Website Studio");
  const hub = read("src/arion/sites/PostsHub.tsx");
  assert.match(hub, /data-testid="post-title" onClick=\{\(\) => setReading\(p\)\}/, "platform list: the title reads");
  assert.match(hub, /data-testid="post-read-edit"[^>]*onClick=\{onEdit\}/);
  assert.match(hub, /data-testid="post-edit"/, "the row's Edit and Details buttons stay");
});

test("Strategic Business Plan on a phone: compact header, one row of buttons, tiles two across (D-CODEX-PLAN-PHONE-HEADER)", () => {
  const p = read("src/pages/ida/PlanTabsPage.tsx");
  assert.match(p, /const \{ isPhone \} = useBreakpoint\(\);/);
  assert.match(p, /\{stamp && !isPhone && <span>\{stamp\}<\/span>\}/, "the stamp line is not drawn on a phone");
  assert.match(p, /isPhone \? "w-full flex-nowrap gap-1"/, "the buttons are one row");
  assert.match(p, /\{!isPhone && <Btn onClick=\{\(\) => pdf\(series\)\}/, "PDF leaves the row on a phone");
  assert.match(p, /\{isPhone && <button role="menuitem"[\s\S]{0,200}pdf\(series\)/, "and is in More");
  assert.match(p, /data-plan-pills/);
  assert.match(p, /data-plan-tabs-row/);
  const a = read("src/components/ida/planTabs/TabsA.tsx");
  assert.match(a, /HeadlineRow phoneCols=\{2\}/);
  assert.match(a, /<PhonePanes label="Summary parts"/, "Round 2: the Summary's parts are panes behind a switch, not a Show fold");
  const b = read("src/components/ida/planTabs/TabsB.tsx");
  assert.match(b, /<PhoneStepper rows=\{tasks\} noun="Task"/, "one task at a time with Back / Next");
  const parts = read("src/components/ida/planTabs/parts.tsx");
  assert.doesNotMatch(parts, /PhoneFold|PhoneList|Show \{open/, "no Show / Hide folds that grow the page");
  assert.match(parts, /export function PhonePanes/);
  assert.match(parts, /export function PhoneStepper/);
  assert.match(parts, /if \(!isPhone && desktop !== undefined\) return <>\{desktop\}<\/>;/, "a computer and a tablet draw every part as before");
  assert.match(parts, /data-phone-back/);
  assert.match(parts, /data-phone-next/);
});
