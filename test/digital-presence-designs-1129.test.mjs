// test/digital-presence-designs-1129.test.mjs - Wave 6 of the design decisions of 28 Nov 2026
// (DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28, section 3, items 20 and 21): Digital Presence and
// the studios. RR-a2 Posts, RR-a5 + PBP-54 Social Hub, RR-a1.1 + a1.3 the Studio speed chip and Advanced
// rows, RR-a4 the ARION dashboard, PBP-27 phone tables and Social Hub / the Media library on a phone,
// PBP-55, PBP-50, PBP-29, PBP-30, PBP6-4; and the two phone notes from the SPARK builder.
//
// Brandon, 28 Nov 2026: "if it's just a simple piece then we just do it simply ... then things that need a
// deeper design like building a website that goes through design studio, etc."
//
// GATE D (WORK_PROCESS section 9): each changed screen's feature list was written from its code BEFORE the
// change (review/1117 at b3bc2bc0) and is checked here against the screen after it. A row is "kept", "moved"
// (same feature, new place) or "dropped by decision" (the decision row named).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ARION_DASH_SUBTITLE, arionDashTabs, pickArionDashTab, OVERVIEW_NUMBERS } from "../src/lib/arionDashboard.ts";
import { SOCIAL_HUB_TABS, tabFrom, approvalsLabel, APPROVALS_ROUTE } from "../src/lib/socialHub.ts";
import { socialMeters, planNumber, monthStartYmd, SOCIAL_LIMITS_HREF } from "../src/lib/socialLimits.ts";
import { PHONE_STOP_PAGES, PHONE_OPEN_PAGES, phoneStopForPage } from "../src/lib/phoneStop.ts";
import { SPEED_WORDS, weightRows, speedChipTitle, SPEED_DETAILS_TITLE } from "../src/design/speedWords.ts";
import { postViewOf, publishLabel, POSTS_VIEWS, NEED_BLOG_WORDS } from "../src/arion/sites/postsWords.ts";
import { oneClickBlogPage, ensureBlogPage } from "../src/design/blogPage.ts";
import { workingChanged, putPartBack } from "../src/design/partWorking.ts";
import { workingCopy, applyWorking, siteParts } from "../src/design/siteParts.ts";
import { iaSampleSite } from "../src/design/samples/iaHome.ts";
import { pagePathOf } from "../src/design/compile.ts";
import { siteMenuItems } from "../src/design/siteParts.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const has = (rel, s) => read(rel).includes(s);
/** The code without its comments (a comment may name what was taken off). */
const code = (rel) => read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "").replace(/^\s*\/\/.*$/gm, "");

const DASH = "src/pages/arion/ArionOverviewPage.tsx";
const LAYOUT = "src/pages/arion/ArionServiceLayout.tsx";
const HUB = "src/pages/myBrand/SocialCalendarPage.tsx";
const POSTS = "src/arion/sites/PostsHub.tsx";
const GUIDE = "src/design/ui/PostsGuide.tsx";
const BUILDER = "src/design/ui/DesignBuilder.tsx";
const DOOR = "src/design/ui/DesignBuilderDoor.tsx";
const PERMS = "src/pages/ida/IdaPermissionsView.tsx";
const IDA = "src/pages/ida/IdaSettingsPage.tsx";

// ── RR-a4: Digital Presence > Dashboard ────────────────────────────────────────────────────────────
describe("RR-a4 ARION dashboard: four tabs, one site picker, plain words", () => {
  test("a4.2: Overview, Search, Hosting, Connections; Connections counts what is left; ?tab= picks, unknown is Overview", () => {
    assert.deepEqual(arionDashTabs(0).map((t) => t.label), ["Overview", "Search", "Hosting", "Connections"]);
    assert.deepEqual(arionDashTabs(2).map((t) => t.label), ["Overview", "Search", "Hosting", "Connections (2 to do)"]);
    assert.deepEqual(arionDashTabs(2).map((t) => t.phoneLabel), ["Overview", "Search", "Hosting", "Connections (2)"], "a phone's labels fit one row");
    assert.equal(pickArionDashTab(null), "overview");
    assert.equal(pickArionDashTab("hosting"), "hosting");
    assert.equal(pickArionDashTab("money"), "overview");
    assert.deepEqual([...OVERVIEW_NUMBERS], ["Visits", "Users", "Search clicks", "Avg position"]);
  });
  test("a4.3: the line under the title", () => {
    assert.equal(ARION_DASH_SUBTITLE, "How your website and listings are doing.");
    assert.ok(has(DASH, "subtitle={ARION_DASH_SUBTITLE}"));
    assert.ok(has(LAYOUT, "{subtitle ?? service.description}"), "the other two pages keep their catalog line");
  });
  test("a4.1: the header card's second 'Active site' picker is gone on all three pages; the site bar's stays", () => {
    assert.doesNotMatch(code(LAYOUT), /Active site|<select/);
    for (const f of [DASH]) {
      assert.doesNotMatch(read(f), /onSelectSite=/, f);
    }
    assert.match(read("src/arion/components/ArionPageHeader.tsx"), /onChange=\{\(e\) => setSelectedSiteId\(e\.target\.value\)\}/, "the site bar picks the site");
    assert.match(read("src/pages/arion/useArionSites.ts"), /useArionContext\(\)/, "both read and wrote the one selection");
  });
  // Gate D: the Dashboard's features before (review/1117 b3bc2bc0) and where each is now.
  const DASH_PARITY = [
    ["Engagement alerts call-out", "kept, above the tabs", () => has(DASH, '<EngagementAlertCallout platform="arion" />')],
    ["Creative Studio this week call-out", "kept, above the tabs", () => has(DASH, '<BrandActivityCallout variant="week"')],
    ["No ARION sites found", "kept", () => has(DASH, 'title="No ARION sites found"')],
    ["Insights at a glance: Trend score, band, sparkline, Open Insights, ARGUS", "Overview tab", () => /data-arion-dash-pane="overview"[\s\S]{0,200}<ArionIAInsightsGlance/.test(read(DASH)) && has(DASH, 'to="/app/services/arion_ia_insights_health"') && has(DASH, 'to="/app/services/argus_health"') && has(DASH, "<Sparkline")],
    ["Users, Visits, Search Clicks, Avg Position tiles", "Overview tab's four numbers", () => ["'Visits'", "'Users'", "'Search clicks'", "'Avg position'"].every((k) => has(DASH, `label: ${k}`))],
    ["Impressions and CTR tiles", "Console card, Search tab", () => /data-arion-dash-pane="search"[\s\S]*\['Impressions', formatNumber\(data\?\.overview\.impressions\)\][\s\S]*\['CTR', formatPercent\(data\?\.overview\.ctr\)\]/.test(read(DASH))],
    ["SEO Package tile", "SEO card's Package, Search tab", () => has(DASH, "['Package', data?.seo.seoPackageCode || 'Not enabled']")],
    ["Site Count tile", "Hosting card, Hosting tab", () => has(DASH, "['Site count', String(siteCount)]") && has(DASH, "data?.permissions.siteCount ?? sites.length")],
    ["Console card (4 rows)", "Search tab", () => ["['Clicks',", "['Average position',"].every((k) => has(DASH, k))],
    ["SEO card (6 rows)", "Search tab", () => ["['Visibility',", "['Audit score',", "['Tracked keywords',", "['Tracked competitors',", "['Tracked models',"].every((k) => has(DASH, k))],
    ["Hosting card (6 rows; SSL reads Certificate since the 29 Nov plain-words fix)", "Hosting tab", () => ["['Site status',", "['Certificate',", "['WordPress',", "['PHP',", "['Plugin updates',", "['Performance score',"].every((k) => has(DASH, k))],
    ["Integrations card (6 connections)", "Connections tab", () => /data-arion-dash-pane="connections"[\s\S]*title="Integrations"/.test(read(DASH)) && ["'Google Analytics'", "'Search Console'", "'Google Business'", "'Bing Webmaster'", "'Apple Business'", "'SEO Project'"].every((k) => has(DASH, `renderStatus(${k}`))],
    ["Five setup hints (Suggested next steps)", "Connections tab, counted in its label", () => ["arion_gsc_not_connected", "arion_gbp_not_connected", "arion_apple_not_claimed", "arion_no_seo", "arion_install_plugin"].every((id) => has(DASH, `id: "${id}"`)) && has(DASH, "<SetupHints hints={hints} onDismiss=") && has(DASH, "visibleHints(hints).length")],
    ["Workflows link", "kept, under the tabs", () => has(DASH, '<ProductWorkflowsLink product="arion"')],
    ["Status pill and linked sites", "kept in the header card", () => has(LAYOUT, "<StatusPill status={status} />") && has(LAYOUT, "linked site")],
    ["Second Active site picker", "dropped by decision RR-a4.1 (the same choice as the site bar)", () => !code(LAYOUT).includes("Active site")],
  ];
  for (const [what, now, check] of DASH_PARITY) test(`Gate D, Dashboard: ${what} -> ${now}`, () => assert.ok(check(), what));
  test("the tabs live in the address and use the shared tab look", () => {
    assert.ok(has(DASH, 'className="ptabs" role="tablist" aria-label="Dashboard"'));
    assert.ok(has(DASH, "if (next === 'overview') p.delete('tab'); else p.set('tab', next);"));
  });
});

// ── RR-a5 + PBP-54: Social Hub ───────────────────────────────────────────────────────────────────────
describe("RR-a5 + PBP-54 Social Hub: its own limits, real tabs, Approvals with its count", () => {
  test("a5.1: the meters are networks connected and posts this month, from the plan's numbers; never SPARK's", () => {
    const m = socialMeters({ networksUsed: 2, networksLimit: 3, postsUsed: 4, postsLimit: 10 });
    assert.deepEqual(m.map((x) => [x.label, x.used, x.limit]), [["Networks", 2, 3], ["Posts this month", 4, 10]]);
    assert.match(m[0].hover, /2 of the 3 social networks your plan connects/);
    const open = socialMeters({ networksUsed: 5, networksLimit: null, postsUsed: 12, postsLimit: undefined });
    assert.deepEqual(open.map((x) => x.limit), [null, null], "no plan number: the count alone");
    assert.match(open[1].hover, /no monthly limit/);
    assert.deepEqual(socialMeters({ networksUsed: null, networksLimit: 3, postsUsed: 1, postsLimit: 10 }).map((x) => x.key), ["posts"], "a meter not read is left out, never a made-up 0");
    assert.equal(planNumber("3"), 3); assert.equal(planNumber(0), null); assert.equal(planNumber(null), null); assert.equal(planNumber(2.5), null);
    assert.equal(monthStartYmd(Date.UTC(2026, 10, 29, 3)), "2026-11-01");
    assert.equal(SOCIAL_LIMITS_HREF, "/app/settings/plan-pricing#plan-arion");
    const chip = read("src/components/myBrand/SocialLimitsChip.tsx");
    assert.match(chip, /featureOf\(payload, "my_brand_social_networks"\)/);
    assert.match(chip, /featureOf\(payload, "my_brand_social_posts_month"\)/);
    assert.match(chip, /usedFromConnections\(c\)/);
    assert.match(chip, /\/api\/v1\/my-brand\/social\/posts\?from=\$\{monthStartYmd\(\)\}/);
    assert.match(chip, /<MetricPill /, "the same meter look as SPARK's chip");
    assert.doesNotMatch(chip, /emails|sms|contacts/i);
  });
  test("a5.1: Social Hub and Canvas Studio draw it in the header in the place SPARK's chip had; SPARK pages keep theirs", () => {
    assert.equal((read(HUB).match(/meters=\{<SocialLimitsChip \/>\}/g) || []).length, 2, "the page and its plan-lock view");
    assert.equal((read("src/pages/myBrand/TemplateStudioPage.tsx").match(/meters=\{<SocialLimitsChip \/>\}/g) || []).length, 2);
    const shell = read("src/components/spark/SparkPageShell.tsx");
    assert.ok(shell.includes("{meters ?? <UsageChip />}"), "left out = SPARK's UsageChip, as before");
    assert.ok(shell.includes("meta={isTierGateError(error) ? undefined : <UsageChip />}"), "the base frame (Campaigns) is untouched");
  });
  test("a5.2 / a5.3: tabs Calendar, Drafts, Posts and results, Plan; Approvals is a header button with its count", () => {
    assert.deepEqual(SOCIAL_HUB_TABS.map((t) => t.key), ["calendar", "drafts", "posts", "plan"]);
    assert.equal(tabFrom(new URLSearchParams("tab=posts")), "posts");
    assert.equal(tabFrom(new URLSearchParams("posts=google")), "posts");
    assert.equal(approvalsLabel(1), "Approvals (1)");
    assert.equal(approvalsLabel(0), "Approvals");
    assert.equal(approvalsLabel(null), "Approvals");
    const hub = read(HUB);
    assert.ok(hub.includes('get<{ items?: unknown[]; total?: number }>("/api/v1/approvals?status=pending")'));
    assert.ok(hub.indexOf("{approvalsLabel(approvalsWaiting)}") < hub.indexOf("<Plus className=\"h-3.5 w-3.5\" /> New post"), "+ New post is right-most");
    assert.ok(!hub.includes("scrollIntoView"), "Posts and results is a real tab, not a scroll");
  });
  test("a5.2: the status filter row is inside Posts and results; the Calendar shows every post", () => {
    const hub = read(HUB);
    const posts = hub.slice(hub.indexOf("const postsPane = ("), hub.indexOf("const onPostsTabs"));
    assert.ok(posts.includes("{statusFilterRow}") && posts.includes("<SocialHubPosts />"));
    const cal = hub.slice(hub.indexOf("const calendarPane = ("), hub.indexOf("const postsPane = ("));
    assert.ok(!cal.includes("statusFilterRow"), "the Calendar has no filter row");
    assert.match(hub, /for \(const p of posts\) \{\n\s+const dt = p\.scheduled_for \|\| p\.published_at;/, "the calendar's days hold every post");
    assert.ok(hub.includes('const listed = hubTab === "posts" ? (showEarlier ? filtered : filtered.filter((p) => isThisMonthOrLater(postDate(p)))) : posts;'));
  });
  // Gate D: Social Hub's features before and where each is now.
  const HUB_PARITY = [
    ["List / Calendar toggle (plan-gated)", "Calendar tab", () => /const calendarPane = \([\s\S]*<ViewToggle/.test(read(HUB)) && has(HUB, 'calendarNeeds={gate.needs("my_brand_social_calendar_grid")}')],
    ["Social channels link", "header", () => has(HUB, 'to="/app/services/my_brand_social_channels"')],
    ["+ New post (composer)", "header, right-most", () => has(HUB, 'data-tour="social-new-post"')],
    ["Plan with IDA (ARION)", "header", () => has(HUB, "{planWithIda}") && has(HUB, "openAskArgus({ newChat: true, message: PLAN_SOCIAL_START })")],
    ["Status pills All, Scheduled, Published, Drafts", "Posts and results", () => has(HUB, "{STATUS_FILTERS.map((s) => (")],
    ["Platform filter and Search posts", "Posts and results", () => has(HUB, '<option value="all">All platforms</option>') && has(HUB, 'placeholder="Search posts"')],
    ["Plan limit note (posts)", "Calendar tab", () => has(HUB, '<PlanLimitNotes kinds={["posts"]}')],
    ["Drag to reschedule and its error line", "Calendar tab", () => has(HUB, "onDayDrop={onDayDrop}") && has(HUB, "{dragError && (")],
    ["Month and Week grid, Upcoming list", "Calendar tab", () => has(HUB, "<CalendarView") && has(HUB, "<UpcomingRail posts={posts}")],
    ["List with paging, a row opens the post", "Calendar (List) and Posts and results", () => has(HUB, "onRowClick={setOpenPost}") && has(HUB, "onPageChange={setPage}")],
    ["The post window: Cancel post, Reschedule, Edit in composer", "kept", () => has(HUB, "<PostDetailModal") && has(HUB, "onCancel={async () => { await cancelPost(openPost.id)") && has(HUB, "onReschedule=") && has(HUB, "onEdit=")],
    ["Every post / Google Business posts (?posts=google)", "Posts and results", () => has(HUB, '[["all", "Every post"], ["google", "Google Business posts"]]')],
    ["Empty state (No posts yet) and No posts match", "both tabs / Posts and results", () => (read(HUB).match(/<EmptyState onNew=/g) || []).length === 2 && has(HUB, "No posts match the current filters.")],
    ["Drafts tab with its count; Plan tab", "kept", () => has(HUB, "<SocialDraftsTab onCount={setDraftCount} />") && has(HUB, "<SocialPlanTab businessName=")],
    ["The plan lock (MyBrandUpgradeGate)", "kept", () => has(HUB, '<MyBrandUpgradeGate')],
    ["Approvals (a link dressed as a tab)", "header button with its count (RR-a5.3)", () => has(HUB, "to={APPROVALS_ROUTE}") && APPROVALS_ROUTE === "/app/services/spark_approvals"],
    ["SPARK usage chips", "replaced by the page's own limits (RR-a5.1)", () => has(HUB, "meters={<SocialLimitsChip />}")],
    ["Phone: Open this on a tablet or computer", "opens on a phone (PBP-27); the list opens first on a phone", () => phoneStopForPage("my_brand_calendar") === null && has(HUB, 'setView(hasCalendar && !isPhone ? "calendar" : "list")')],
    ["The list on a phone", "DataTable's cards with every column (PBP-27)", () => has(HUB, "<DataTable columns={POST_PHONE_COLUMNS} rows={posts}") && ['header: "Body", phone: "title"', 'header: "Status", phone: "status"', 'header: "When", phone: "line"', 'header: "Platforms", phone: "line"', 'header: "Why it failed", phone: "status"'].every((k) => has(HUB, k))],
  ];
  for (const [what, now, check] of HUB_PARITY) test(`Gate D, Social Hub: ${what} -> ${now}`, () => assert.ok(check(), what));
  test("a post's window follows the record-window rule (as Invoices): danger left asks first, one accent, status in the header", () => {
    const hub = read(HUB);
    const win = hub.slice(hub.indexOf("function PostDetailModal("), hub.indexOf("export function postWindowTitle"));
    assert.match(win, /product="arion"\n\s+eyebrow="ARION · SOCIAL POST"/);
    assert.match(win, /title=\{postWindowTitle\(post\.body\)\}/);
    assert.match(win, /subtitle=\{`\$\{statusWord\} · \$\{formatWhen\(post\)\}`\}/);
    assert.match(win, /headerActions=\{<span data-social-post-status/);
    assert.match(win, /<RecordWindowFooter\n\s+product="arion"/);
    assert.match(win, /key: "cancel-post", label: "Cancel post", tone: "danger"[\s\S]{0,300}onClick: \(\) => setAsk\(\{/, "Cancel post asks first");
    assert.match(win, /isScheduled && \{ key: "reschedule", label: "Reschedule", tone: "accent"/);
    assert.match(win, /\{ key: "edit", label: "Edit in composer", tone: isScheduled \? "ghost" : "accent"/, "a draft's next step is Edit in composer");
    assert.match(win, /<ConfirmDialog ask=\{ask\} product="arion"/);
    assert.match(win, /<AskArgusButton context=/, "Ask about this post kept");
    assert.ok(win.includes('type="datetime-local"'), "Reschedule to: kept");
  });
});

// ── RR-a2: Website > Posts ─────────────────────────────────────────────────────────────────────────
describe("RR-a2 Posts: the first post in one click, More, Back", () => {
  const NOW = Date.parse("2026-11-29T12:00:00Z");
  const live = { status: "published", publishedAt: "2026-11-01T10:00:00Z" };
  const later = { status: "published", publishedAt: "2026-12-01T15:00:00Z" };
  const draft = { status: "draft", publishedAt: null };
  test("the links: All, Published, Scheduled, Drafts, Trash; a later date is Scheduled, never Published", () => {
    assert.deepEqual(POSTS_VIEWS.map((v) => v[1]), ["All", "Published", "Scheduled", "Drafts", "Trash"]);
    assert.equal(postViewOf(later, "published", NOW), false);
    assert.equal(postViewOf(later, "scheduled", NOW), true);
    assert.equal(postViewOf(live, "published", NOW), true);
    assert.equal(postViewOf(draft, "drafts", NOW), true);
    assert.equal(postViewOf({ ...live, trashed: true }, "all", NOW), false);
    assert.equal(postViewOf({ ...live, trashed: true }, "trash", NOW), true);
  });
  test("the editor's button: Schedule for its day when the date is later; Update / Publish / the newsletter as before", () => {
    assert.match(publishLabel({ newsletter: false, editingPublished: false, publishedAt: later.publishedAt }, NOW), /^Schedule for [A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2}$/);
    assert.equal(publishLabel({ newsletter: false, editingPublished: true, publishedAt: live.publishedAt }, NOW), "Update");
    assert.equal(publishLabel({ newsletter: false, editingPublished: false, publishedAt: null }, NOW), "Publish");
    assert.equal(publishLabel({ newsletter: true, editingPublished: false, publishedAt: later.publishedAt }, NOW), "Publish with the newsletter");
  });
  test("a2.1: one click makes the blog page with the guide's own suggestions, in the menu, filled from its address", () => {
    const facts = { business: "Summit Lawn", postCount: 0, authors: 0, services: ["Mowing", "Aeration"], sparkLists: [] };
    const r = oneClickBlogPage(iaSampleSite(), [], facts);
    const i = r.site.pages.findIndex((d) => d.id === r.pageId);
    const page = r.site.pages[i];
    assert.equal(page.title, "Blog");
    assert.equal(r.slug, String(page.meta.slug).replace(/^\/+|\/+$/g, ""));
    const w = page.sections.flatMap((s) => s.columns.flatMap((c) => c.widgets)).find((x) => x.id === r.widgetId);
    assert.equal(w.content.source, `landing:${r.slug}`);
    assert.equal(w.content.blogDraft, undefined, "made: no longer a draft");
    assert.equal(w.options.post_type, "post");
    assert.equal(r.look.options.post_type, "post");
    const href = pagePathOf(page, i);
    assert.equal(siteMenuItems(r.site, pagePathOf).filter((m) => m.link?.href === href).length, 1, "in the menu once");
    // The same page the guide would start: pressing again never makes a second blog page.
    assert.equal(ensureBlogPage(iaSampleSite(), []).site.pages.length, r.site.pages.length);
  });
  test("a2.1: the popup's three buttons; the guide stays as Let me choose the look", () => {
    assert.equal(NEED_BLOG_WORDS.title, "Your posts need a blog page");
    assert.equal(NEED_BLOG_WORDS.make, "Make it and start my post");
    assert.equal(NEED_BLOG_WORDS.choose, "Let me choose the look (4 steps)");
    const hub = read(POSTS);
    assert.match(hub, /oneClickBlogPage\(base, slugs, blogFacts\(base, data, businessName, null\)\)/);
    assert.match(hub, /await saveBlogPage\(ops, siteId, data, \{ landingId: null, name: m\.name, slug: m\.slug, kind: 'blog', look: m\.look, categories: \[\], tags: \[\] \}\)/);
    assert.ok(hub.indexOf("setSetupLanding(saved.landingId);") < hub.indexOf("setSetup(true);\n    } catch (e) {\n      setError(`Your blog page was not made"), "then + New post opens on it");
  });
  test("a2.2: Bring posts over from WordPress is under More, on every site with a landing page; the primary is right-most", () => {
    const hub = read(POSTS);
    const head = hub.slice(hub.indexOf('<div className="wpp-head">'), hub.indexOf("</div>", hub.indexOf('data-tour="posts-new"')));
    assert.ok(head.indexOf("Categories &amp; tags") < head.indexOf("<HeaderMoreMenu") && head.indexOf("<HeaderMoreMenu") < head.indexOf('data-tour="posts-new"'));
    assert.match(head, /\{landings\.length > 0 && \(\n\s+<HeaderMoreMenu/);
  });
  test("a2.3: Back from the guide returns to your post; the Review step has a Back", () => {
    assert.match(read(POSTS), /if \(target\?\.kind === 'page' && backToPost\) \{\n\s+void ops\.postsState\(siteId\)\.then\(\(s\) => \{ setData\(s\); if \(s\.landings\.length\) setSetup\(true\); else setNeedLanding\(true\); \}/, "your post once the blog page is made, else the question again");
    assert.match(read(GUIDE), /data-testid="guide-review-back" onClick=\{\(\) => \{ setFi\(FEATURES\.length - 1\); setStep\("features"\); \}\}>Back</);
  });
  const POSTS_PARITY = [
    ["Publish bar, notes, hand-off bar", "kept", () => has(POSTS, "<SitePublishBar siteId={siteId} env={siteEnv} />") && has(POSTS, "<HandoffHomeBar home=\"blog_post\"")],
    ["Landing pages card: New, Edit, Show its posts, View, the plan's number", "kept", () => has(POSTS, 'title="Landing pages"') && has(POSTS, "Show its posts") && has(POSTS, "New landing page")],
    ["Landing filter and search", "kept", () => has(POSTS, 'id="posts-landing"') && has(POSTS, 'data-tour="posts-search"')],
    ["The 7 columns and row actions Edit, Details, View, Trash, Restore", "kept", () => has(POSTS, "<th>Title</th><th>Landing page</th><th>Categories</th><th>Status</th>") && ["post-edit", "post-details"].every((t) => has(POSTS, `data-testid="${t}"`)) && has(POSTS, ">Restore</button>") && has(POSTS, ">Trash</button>")],
    ["Categories & tags window", "kept", () => has(POSTS, "<TermsModal")],
    ["Bring posts over from WordPress window", "kept, opened from More", () => has(POSTS, "<ImportModal") && has(POSTS, "onClick: () => setImportOpen(true)")],
    ["Create your blog page (the guide)", "kept as Let me choose the look", () => has(POSTS, "void startBlogPage();")],
    ["See plans on a plan with no blog page", "kept", () => /limit === 0\n\s+\? <a className="abtn abtn-sky" href="\/app\/settings\/plan-pricing">See plans<\/a>/.test(read(POSTS))],
    ["The guide: four steps, Use all my suggestions, Create blog page, Back to your post, Fine-tune", "kept", () => ["guide-use-all", "guide-create", "guide-back-to-post", "guide-fine-tune"].every((t) => has(GUIDE, `data-testid="${t}"`))],
    ["Newsletter's + New post (?newpost=newsletter)", "kept", () => has(POSTS, "params.get('newpost') !== 'newsletter'")],
  ];
  for (const [what, now, check] of POSTS_PARITY) test(`Gate D, Posts: ${what} -> ${now}`, () => assert.ok(check(), what));
});

// ── RR-a1.1 + a1.3: Website Studio's speed chip and the Advanced rows ───────────────────────────────
describe("RR-a1.1 + a1.3 the Studio speed chip in plain words; the seven rows under Advanced", () => {
  const w = { htmlKb: 12.1, cssKb: 23.7, criticalKb: 6.2, jsKb: 2.6, totalKb: 42.2, requests: 3, images: 4, effectsKb: 0.3, lcpMs: 0, shiftRisks: 0, laterKb: 0, verdict: "light" };
  test("the light in words: Loads fast / Getting heavy / Slow to load; the numbers are on hover and under Advanced", () => {
    assert.deepEqual(SPEED_WORDS, { light: "Loads fast", medium: "Getting heavy", heavy: "Slow to load" });
    assert.match(speedChipTitle(w), /^Loads fast: 42\.2 KB before pictures\..*Advanced, Page speed details\.$/);
    assert.equal(SPEED_DETAILS_TITLE, "Page speed details");
  });
  test("all seven page-weight rows are kept, in order", () => {
    assert.deepEqual(weightRows(w).map((r) => r[0]), ["Page (HTML)", "CSS", "Script", "Total before pictures", "Requests before pictures", "Pictures", "Loaded later by embeds"]);
    assert.deepEqual(weightRows(w)[1], ["CSS", "23.7 KB (6.2 KB inline for the first screen)"]);
    assert.equal(weightRows({ ...w, jsKb: 0, laterKb: 0 })[2][1], "none");
  });
  test("a web page's chip says the words; Document Studio keeps its numbers (RR-a1.2 waits on Brandon)", () => {
    const b = read(BUILDER);
    assert.match(b, /\{isPage\n\s+\? <>\{weight\.totalKb\} KB · CSS \{weight\.cssKb\} KB · JS \{weight\.jsKb\} KB/, "Document Studio: the numbers, unchanged");
    assert.match(b, /: SPEED_WORDS\[weight\.verdict\]\}/);
    assert.match(b, /<Readouts weight=\{weight\} weightTable=\{isPage\}/, "Document Studio keeps Page weight (as published) where it was");
    assert.match(b, /\{!isPage && weight && \(\n\s+<details data-testid="ds-speed-details"/, "a web page's rows under Advanced, closed");
    assert.match(b, /<h4 style=\{h4\}>Effects and their speed cost<\/h4>/, "effects and brand checks stay where they were");
    assert.match(b, /<h4 style=\{h4\}>Brand checks<\/h4>/);
  });
  test("the compiler arion-api runs is untouched by this (the words live in speedWords.ts)", () => {
    assert.doesNotMatch(read("src/design/effects.ts"), /SPEED_WORDS|weightRows/);
  });
});

// ── PBP-27: phone ───────────────────────────────────────────────────────────────────────────────────
describe("PBP-27 phone: card rows for What IDA may do and What IDA did; Social Hub and the Media library open", () => {
  test("only the editors stop on a phone", () => {
    assert.deepEqual([...PHONE_OPEN_PAGES], ["my_brand_calendar", "my_brand_assets"]);
    for (const k of PHONE_OPEN_PAGES) assert.equal(PHONE_STOP_PAGES[k], undefined, k);
    assert.ok(PHONE_STOP_PAGES.my_brand_templates, "Canvas Studio (an editor) still stops");
    assert.match(read(BUILDER), /<PhoneGate stop=\{\{ title: props\.studioName \|\| MODES\[mode\]\.studio/, "every Design Studio editor stops by itself");
  });
  test("What IDA may do: a card per line on a phone with every column; the table is unchanged on a computer", () => {
    const v = read(PERMS);
    assert.match(v, /\{open && isPhone && \(\n\s+<div className="space-y-2 border-t border-slate-200 bg-slate-50 p-2" data-rule-cards>/);
    assert.match(v, /\{open && !isPhone && \(\n\s+<div className="overflow-x-auto">/);
    const card = v.slice(v.indexOf("if (card) {"), v.indexOf("  return (\n    <tr data-rule="));
    for (const k of [">Area</dt>", ">Allowed</dt>", ">Limit</dt>", "{IN_CLIENT_HEAD}</dt>", "{what}", "{allowed}", "{limitCell}"]) assert.ok(card.includes(k), k);
    assert.match(card, /\[&_button\]:min-h-\[44px\]/, "the Always / Ask first / Never buttons are 44 px on a phone");
  });
  test("What IDA did: DataTable's phone cards (What IDA did, When, Allowed by)", () => {
    const p = read(IDA);
    assert.match(p, /isPhone && <div data-ida-history data-ida-history-cards><DataTable columns=\{HISTORY_COLUMNS\}/);
    assert.match(p, /\{ key: "what", header: "What IDA did", phone: "title"/);
    assert.match(p, /<td className="py-2 pr-3 text-slate-900">\{historyWhat\(r\)\}<\/td>/, "the table says the same words");
  });
});

// ── PBP-55, PBP-50, PBP-29, PBP-30, PBP6-4 ──────────────────────────────────────────────────────────
describe("the five small ones", () => {
  test("PBP-55: the Creative Studio heading opens its first row, Social Hub", () => {
    assert.match(read("src/components/SubNav.tsx"), /label: "Creative Studio"[\s\S]{0,300}landingRoute: "\/app\/services\/my_brand_calendar"/);
  });
  test("PBP-50: with SEO Tools off the competitors box says so in one line; Choose competitors stays", () => {
    const s = read("src/arion/pages/seo/SeoVsCompetitors.tsx");
    assert.ok(s.includes('export const ADDON_OFF_WORDS = "Competitor places show once SEO Tools is on.";'));
    assert.match(s, /\{!busy && !data && seoToolsOff\(selectedSite/);
    assert.ok(s.includes("Choose competitors"));
  });
  test("PBP-29: Coming soon only where nothing works; a button that cannot work goes behind the label", () => {
    const s = read("src/arion/pages/search/SearchIndexing.tsx");
    const fn = new Function(`${s.slice(s.indexOf("export function fastIndexingWords")).replace("export function", "function").replace(/: boolean/g, "").replace(/\): \{ label: string; body: string \}/, ")")}; return fastIndexingWords;`)();
    assert.equal(fn(false, false).label, "Coming soon");
    assert.equal(fn(true, false).label, "Not verified yet", "Re-verify and Disable work, so not Coming soon (clicked 29 Nov: a failed check left it unverified, not unchecked)");
    assert.equal(fn(true, true).label, "Active");
    assert.doesNotMatch(s, />\s*Enable Fast Indexing\s*</, "the disabled Enable button went behind the label");
    for (const k of ["handleVerifyFastIndexing", "handleDisableFastIndexing", "Show details (advanced)"]) assert.ok(s.includes(k), k);
    const t = read("src/pages/settings/TenantSettings.tsx");
    assert.match(t, /\) : int\.comingSoon \? null : \(/, "Apple Business Connect's Connect only said Coming soon: it goes behind the label");
    assert.match(t, /int\.comingSoon \? 'Coming soon' : 'Not connected'/, "the label stays");
  });
  test("PBP-30: an edit undone saves the header as it was (Last changed too); Back from a changed header asks", () => {
    const real = iaSampleSite();
    const part = siteParts(real)[0];
    assert.ok(part, "the sample site has a header");
    const opened = { ...part, updatedAt: "2026-11-26T10:00:00.000Z" };
    const realWith = { ...real, parts: (real.parts ?? siteParts(real)).map((p) => (p.id === part.id ? opened : p)) };
    const wc = workingCopy(realWith, opened);
    assert.equal(workingChanged(opened, wc), false, "opened, nothing done");
    const ticked = { ...wc, pages: [{ ...wc.pages[0], ext: { part: { ...wc.pages[0].ext.part, settings: { ...(opened.settings ?? {}), megaTwoPanels: true } } } }] };
    assert.equal(workingChanged(opened, ticked), true, "a setting ticked");
    const stamped = applyWorking(realWith, opened.id, ticked, "2026-11-29T03:00:00.000Z");
    const back = putPartBack(stamped, opened);
    assert.equal(siteParts(back).find((p) => p.id === opened.id).updatedAt, "2026-11-26T10:00:00.000Z", "Undo: Last changed is the old day again");
    const d = read(DOOR);
    assert.match(d, /: opened && opened\.id === target\.id && !workingChanged\(opened, site\) \? putPartBack\(realRef\.current \?\? site, opened\)/);
    assert.match(d, /if \(target && \(target\.kind === "header" \|\| target\.kind === "footer"\) && opened && now && workingChanged\(opened, now\)\) \{ setDialogError\(null\); setAskLeave\(true\); return; \}/);
    for (const k of ['data-testid="part-leave-keep"', 'data-testid="part-leave-undo"', 'data-testid="part-leave-stay"']) assert.ok(d.includes(k), k);
  });
  test("PBP6-4: Conversions shows no fixed 0 (tile, chart of zeros, the 0 line); the real numbers stay", () => {
    const s = code("src/arion/pages/analytics/AnalyticsConversions.tsx");
    assert.doesNotMatch(s, /label="Form Submissions" value="0"/);
    assert.doesNotMatch(s, /sessionsByDay\?\.map\(\(\) => 0\)/);
    assert.doesNotMatch(s, /0 form submissions this month/);
    for (const k of ['label="Engaged Sessions"', 'label="Pages / Session"', 'label="Engagement Rate"', 'label="Scrolled Users"', "<ConsultingUpsell", "<ReportBar"]) assert.ok(s.includes(k), k);
  });
});

// ── The SPARK builder's two phone notes ─────────────────────────────────────────────────────────────
describe("phone notes: Map a property and the Insights tile names at 390", () => {
  test("Map a property is one column below 720 px of page, two above (container query, no overlap)", () => {
    const e = read("src/components/propertyMeasure/PropertyMapEditor.tsx");
    assert.ok(e.includes('<div className="[container-type:inline-size]">'));
    assert.ok(e.includes('className="grid gap-3 grid-cols-1 [@container(min-width:720px)]:grid-cols-[minmax(0,3fr)_minmax(300px,2fr)]" data-map-grid'));
    assert.doesNotMatch(e, /style=\{\{ gridTemplateColumns: "minmax\(0, 3fr\) minmax\(300px, 2fr\)" \}\}/, "the fixed two columns are gone");
  });
  test("an Insights tile's name takes up to two lines on a phone; wider screens keep one line", () => {
    const b = read("src/components/insights/InsightsBI.tsx");
    assert.ok(b.includes('const nameCls = phone ? "col-span-2 line-clamp-2 [overflow-wrap:anywhere] text-[11.5px] leading-4" : "col-span-2 truncate text-[11.5px]";'));
    assert.ok(b.includes('"min-h-[76px] grid-rows-[auto_1fr_16px]"') && b.includes('"h-[76px] grid-rows-[16px_1fr_16px]"'), "the tile sizes stay; a band of averaged cards adds one 14 px row for what they average (Rest r2)");
    // PBP-26 (29 Nov 2026): the tile shows its name for its number (kpiTileName), in the same two-line span.
    assert.ok(b.includes("<span className={nameCls} style={{ color: SLATE }}>{name}</span>"));
  });
});
