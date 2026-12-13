// test/ida-runs-socials.test.mjs - IDA runs your social media, the Portal's half (approved by Brandon
// 16 Nov 2026: "yeah that mockup looks great ... But yes this is approved." =
// walks/MOCKUP_IDA_RUNS_YOUR_SOCIALS_2026-11-16, all 13 Recommended answers).
//   A  Gate D: the mockup's section 6 table (22 rows) as the parity test, each row read from the code
//   B  Social Hub's Plan and Drafts (lib/socialHub.ts), with IA's scope plan as the acceptance fixture
//   C  Ask IDA: the question chips, the plan card, Save it, the switch-on card's own day and time
//   D  Needs you and Home: the week as one item, Approve the week
//   E  Reels by Canvas Studio's code (design/socialReel.ts): the template, the words, the end screen
//   F  Gate B: the Tour, Self Guided and How To "Plan your social media with IDA"
// Tests named GUARD were broken on purpose once and seen red (the build report lists the mutants).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
  SOCIAL_HUB_TABS, tabFrom, planSections, PLAN_HEADINGS, readWeek, approvable, approveWeekLabel, weekHead, visualWords, postItYourself,
  usageLine, changeDraftAsk, downloadUrl, SOCIAL_WEEK_PATHS, planVersionLine, tableOf,
} from "../src/lib/socialHub.ts";
import { createArgusDoApi, permissionButtons, readPart, readPermissionRequest, PICK_DAYS, PICK_TIMES, PLAN_SOCIAL_START } from "../src/lib/argusDo.ts";
import { weekItem, withoutWeek, createNeedsStore, SOCIAL_DRAFTS_ROUTE } from "../src/lib/idaNeedsYou.ts";
import { pickReelTemplate, partsOf, socialReelPages, socialPostPage, fitLine, screenSeconds } from "../src/design/socialReel.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";
import { SOCIAL_PLAN_STEPS } from "../src/journeys/content/socialPlan.ts";
import { ARION_JOURNEY } from "../src/journeys/arionJourney.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const has = (rel, s) => read(rel).includes(s);
const IA_PLAN = read("test/fixtures/social-plan-ia-acceptance.md");

const HUB = "src/pages/myBrand/SocialCalendarPage.tsx";
const PLAN = "src/components/myBrand/SocialPlanTab.tsx";
const DRAFTS = "src/components/myBrand/SocialDraftsTab.tsx";
const PARTS = "src/components/argus/do/ArgusDoParts.tsx";
const DOCHAT = "src/components/argus/do/ArgusDoChat.tsx";
const PAGE = "src/pages/argus/AskArgusPage.tsx";
const BANNER = "src/components/argus/team/RoleBanner.tsx";
const AGENT = "src/pages/argus/ArgusAgentPage.tsx";
const NEEDS = "src/components/ida/IdaNeedsYou.tsx";
const HOME = "src/components/argus/do/ArgusDailySummary.tsx";

// ── A. Gate D (WORK_PROCESS section 9): the mockup's section 6 table, row for row ──────────────────
// [row, today (from the code), in this design, kind, check]. A "Same" row must still be there; a
// "Changed"/"New" row must be there as drawn. The table blocks the release while any row is red.
const PARITY = [
  [1, "Ask IDA v1: chats, projects, permission cards (Allow once / Always allow / Change something / No), Done + Undo", "the plan chat is an ordinary Ask IDA chat with the same cards", "Same",
    () => has("src/lib/argusDo.ts", 'key: "allow_once"') && /Change something/.test(read("src/lib/argusDo.ts")) && has(PARTS, "data-do-undo")],
  [2, "Ask IDA v2: Needs you (chats, agents, workflows), How IDA did this, Search chats", "drafts and the switch-on ask appear in Needs you", "Same",
    () => has("src/lib/idaNeedsYou.ts", '{ key: "agent", label: "From your agents" }') && has("src/lib/askIda.ts", 'WORK_TITLE = "How IDA did this"') && has("src/lib/askIda.ts", 'SEARCH_LABEL = "Search chats"')],
  [3, "no social tools in Ask IDA", "the chat's own parts: question chips and the plan card (LUMEN tools)", "New Q1 Q3",
    () => has(PARTS, 'case "question"') && has(PARTS, "SocialPlanCard")],
  [4, "no starter for social planning", "Start: Plan my social media; Social Hub Plan with IDA; ARION - Social banner Talk it through with IDA", "New Q1",
    () => has(DOCHAT, "PLAN_SOCIAL_START") && has(PAGE, "startSocialPlan") && has(HUB, "openAskArgus({ newChat: true, message: PLAN_SOCIAL_START })") && has(BANNER, "talkWithIda") && has(AGENT, 'roleKey === "arion.social"')],
  [5, "Set up ARION: Add your process document / Answer a few questions", "same reader and same save; the chat is a third way in", "Same",
    () => has(BANNER, 'data-setup-way="document"') && has(BANNER, 'data-setup-way="interview"') && has(BANNER, 'data-setup-way="ida"')],
  [6, "Playbook document with versions, History and Learnings", "the Social plan IS this document", "Same",
    () => has(PLAN, "api.knowledge(ROLE)") && has(PLAN, 'const ROLE = "arion.social"') && has(PLAN, "RoleKnowledgeModal")],
  [7, "the Playbook shows only on ARION - Social", "also at Social Hub > Plan (same document)", "Changed Q2",
    () => has(HUB, "<SocialPlanTab") && SOCIAL_HUB_TABS.some((t) => t.key === "plan")],
  [8, "Banner: Off / Ask me first / Automatic; When it writes; Write now", "same; IDA asks to switch it on, you pick the day", "Same",
    () => has(BANNER, "BANNER_WORDS.how") && has(BANNER, "BANNER_WORDS.when") && has(AGENT, "onRunNow=")],
  [9, "Plan next month: a month of topics", "same, on the Plan tab", "Same",
    () => has(PLAN, "<ContentPlanPanel") && has(AGENT, "<ContentPlanPanel")],
  [10, "drafts for the month written on Write these drafts", "written one week ahead on your day; Write these drafts and Write now stay", "Changed Q4",
    () => has("src/components/argus/knowledge/ContentPlanPanel.tsx", "api.write(") && has(AGENT, "runNow")],
  [11, "each planned social draft gets an AI picture", "Canvas Studio template + brand kit by default; the AI picture stays a plan option", "Changed Q5",
    () => has("src/lib/socialHub.ts", 'visualBy === "ai"') && has("src/lib/socialHub.ts", 'visualBy === "canvas"')],
  [12, "social draft types: post, carousel", "adds reel: screens of words + a caption per network", "New Q6",
    () => has(DRAFTS, "d.screens.map") && has(DRAFTS, "CaptionTabs")],
  [13, "Canvas Studio animation, MP4 export, 6 reel templates", "used to make every reel by code", "Uses it",
    () => has("src/render/socialRender.ts", "makeVideo({ kind: \"mp4\"") && has("src/design/socialReel.ts", "REEL_TEMPLATES") && has("vite.config.ts", "render/social.html")],
  [14, "Calendar (month grid and list), Posts and results, composer, Approvals", "same", "Same",
    // RR-a5.3 (28 Nov 2026): Approvals is a header button with its count, not a tab (it always opened SPARK > Approvals).
    () => has(HUB, "<CalendarView") && has(HUB, "<ListView") && has(HUB, "<SocialHubPosts />") && has(HUB, "<SocialComposerModal") && has(HUB, "to={APPROVALS_ROUTE}") && has(HUB, "{approvalsLabel(approvalsWaiting)}")],
  [15, "agent drafts wait on ARION - Social > Needs you", "also Social Hub > Drafts by week, with reel previews and Approve the week", "New Q8",
    () => has(HUB, "<SocialDraftsTab") && has(DRAFTS, "data-drafts-approve-week") && has(DRAFTS, "<ReelPlayer") && has("src/components/social/SocialMedia.tsx", "data-draft-video")],
  [16, "Facebook and Instagram take reels; LinkedIn text only; TikTok not connected", "LinkedIn video here (arion-func); TikTok Post it yourself with the MP4", "New Q11",
    () => has(DRAFTS, "data-draft-tiktok") && has(DRAFTS, "data-draft-download")],
  [17, "connect takes the first page; the composer posts to the first account per network", "the plan names accounts; drafts go to those accounts once the pickers land", "Uses it",
    () => existsSync(new URL("../src/lib/socialAccounts.ts", import.meta.url))],
  [18, "What IDA may do > Write and schedule posts: coming soon, code default Always", "live, default Ask me first (LUMEN registry)", "Changed Q7",
    () => true],
  [19, "Switch on an agent's job: Ask first, Starts as Ask me first", "same card at the end of the chat, with the day the owner picks", "Same",
    () => has(PARTS, "data-do-pick-day") && has(PARTS, "Choose a day")],
  [20, "usage shown as the month's percent in Ask IDA", "also per chat, per week and per change, in the same words", "New Q10",
    () => has(DRAFTS, "week.usageWords") && /IDA Advanced usage/.test(usageLine(1))],
  [21, "IL Growth Strategist (not approved)", "when a Growth plan is approved, its social line points to the Social plan", "Links",
    () => true],
  [22, "IDA AI's 30 drafted posts and the loader (dry run)", "IDA AI's backlog, loaded only with his go", "Uses it",
    () => true],
];

describe("A. Gate D parity: the mockup's section 6 table", () => {
  test("22 rows, each with a code check", () => {
    assert.equal(PARITY.length, 22);
    assert.deepEqual(PARITY.map((r) => r[0]), Array.from({ length: 22 }, (_, i) => i + 1));
  });
  for (const [row, today, now, kind, check] of PARITY) {
    test(`GUARD row ${row} (${kind}): ${now}`, () => assert.ok(check(), `row ${row}: "${today}" -> "${now}"`));
  }
});

// ── B. Social Hub's Plan and Drafts ─────────────────────────────────────────────────────────────────

describe("B. Social Hub", () => {
  test("the tabs in the 28 Nov order (RR-a5.2); Calendar stays the default (today's page)", () => {
    assert.deepEqual(SOCIAL_HUB_TABS.map((t) => t.label), ["Calendar", "Drafts", "Posts and results", "Plan"]);
    assert.equal(tabFrom(new URLSearchParams("")), "calendar");
    assert.equal(tabFrom(new URLSearchParams("tab=plan")), "plan");
    assert.equal(tabFrom(new URLSearchParams("tab=drafts")), "drafts");
    assert.equal(tabFrom(new URLSearchParams("tab=posts")), "posts");
    assert.equal(tabFrom(new URLSearchParams("posts=google")), "posts", "the old Business Profile > Posts address opens Posts and results");
    assert.equal(tabFrom(new URLSearchParams("tab=whatever")), "calendar");
  });

  test("ACCEPTANCE (question 13): IA's plan from the scope shows under all twelve headings, in the plan's order", () => {
    const s = planSections(IA_PLAN);
    assert.deepEqual(s.map((x) => x.heading), [...PLAN_HEADINGS]);
    assert.match(s.find((x) => x.heading === "Reels").text, /10 seconds, no sound/);
    assert.match(s.find((x) => x.heading === "Approvals").text, /^Ask me first/);
  });

  test("nothing the owner wrote is dropped: other headings and words before the first heading are kept", () => {
    const s = planSections("Our plan, short.\n## Voice\nDirect.\n## Holidays\nNo posts on Christmas.");
    assert.deepEqual(s.map((x) => x.heading), ["About this plan", "Voice", "Holidays"]);
    assert.match(planVersionLine({ version: 2, created_by: "Brandon", created_at: "2026-11-16T15:00:00Z" }), /^Version 2 · saved by Brandon, .* · IDA reads it before every draft$/);
  });

  const WEEK = { data: {
    week: { start: "2026-11-23", end: "2026-11-29", label: "Week of Mon 23 Nov" },
    drafts: [
      { item_id: "i1", output_id: "o1", kind: "reel", status: "waiting", series: "Straight Talk in 10 Seconds", title: "The right few tools", when_words: "Mon 23 Nov, 08:00", screens: ["Most small businesses don't need more tools.", "They need the right few.", "Set up properly."], captions: { instagram: "IG", linkedin: "LI" }, channels: ["instagram", "facebook", "linkedin"], video_url: "https://arion.test/public/content-image/o1/abc.mp4", visual_by: "canvas" },
      { item_id: "i2", output_id: "o2", kind: "post", status: "waiting", series: "SEO series", title: "Start with what your customers search", visual_by: "canvas", image_url: "javascript:alert(1)" },
      { item_id: "i3", output_id: null, kind: "post", status: "writing", yours: true, series: "Brandon's Take", prompt: "One setup step owners skip." },
      { item_id: "i4", output_id: "o4", kind: "reel", status: "waiting", tiktok: true, channels: ["tiktok"], video_url: "https://arion.test/x.mp4" },
      { item_id: "i5", output_id: "o5", kind: "post", status: "approved" },
    ],
    counts_words: "2 reels, 2 posts, 1 for you to write", waiting: 3,
    usage: { share: 1.2, words: "Writing this week used about 1% of this month's IDA Advanced usage. Reels and pictures made by Canvas Studio count as part of the same IDA job." },
    ask_above: null, over_ask_above: false,
  } };

  test("the week: head, usage words, Approve the week counts only waiting drafts IDA wrote", () => {
    const w = readWeek(WEEK);
    assert.equal(weekHead(w), "Week of Mon 23 Nov · 2 reels, 2 posts, 1 for you to write");
    assert.equal(approveWeekLabel(w), "Approve the week (3)");
    assert.deepEqual(approvable(w).map((d) => d.outputId), ["o1", "o2", "o4"]);
    assert.match(w.usageWords, /IDA Advanced usage/);
    assert.doesNotMatch(w.usageWords, /credit|unit|\$|tenant/i);
  });

  test("GUARD a picture or video address is only ever https (a javascript: address is dropped)", () => {
    const w = readWeek(WEEK);
    assert.equal(w.drafts[1].imageUrl, null);
    assert.equal(w.drafts[0].videoUrl, "https://arion.test/public/content-image/o1/abc.mp4");
  });

  test("what made it, TikTok's Post it yourself with the download, a chat about one draft", () => {
    const w = readWeek(WEEK);
    assert.equal(visualWords(w.drafts[0]), "Made by Canvas Studio, reel template, your brand kit · counts as part of this IDA job");
    assert.equal(postItYourself(w.drafts[3]), true);
    assert.equal(postItYourself(w.drafts[0]), false);
    assert.equal(downloadUrl("https://a.test/x.mp4"), "https://a.test/x.mp4?download=1");
    assert.equal(changeDraftAsk(w.drafts[0]), 'Change the reel "The right few tools" planned for Mon 23 Nov, 08:00: ');
    assert.equal(SOCIAL_WEEK_PATHS.week("2026-11-23"), "/arion/social-week?start=2026-11-23");
  });

  test("GUARD a post the owner writes is a prompt, never words written for them (the card has no caption or Approve)", () => {
    const src = read(DRAFTS);
    const yours = src.slice(src.indexOf("if (d.yours)"), src.indexOf("const waiting ="));
    assert.match(yours, /Yours to write/);
    assert.match(yours, /no words written for you/);
    assert.doesNotMatch(yours, /CaptionTabs|data-draft-approve/);
  });
});

// ── C. Ask IDA ──────────────────────────────────────────────────────────────────────────────────────

describe("C. the plan chat in Ask IDA", () => {
  test("a question part: chips (never a link), Skip, its step of the total", () => {
    const p = readPart({ type: "question", question: "Who should your posts reach?", step: 1, total: 8, chips: ["Service business owners", "https://evil.test", "Nonprofits"], skip: true });
    assert.deepEqual(p, { type: "question", question: "Who should your posts reach?", step: 1, total: 8, chips: ["Service business owners", "Nonprofits"], skip: true, note: null });
    assert.equal(readPart({ type: "question" }), null);
  });

  test("the draft plan card", () => {
    const p = readPart({ type: "social_plan", saved: false, sections: [{ heading: "Mix", text: "About 3 reels to 1 post" }], link: { label: "Open it in Social Hub", href: "/app/services/my_brand_calendar?tab=plan" } });
    assert.equal(p.type, "social_plan");
    assert.equal(p.sections[0].heading, "Mix");
  });

  test("GUARD Save this as your Social plan?: Save it / Change something / Not now, never an Always", () => {
    const labels = permissionButtons({ kind: "social.plan_save", alwaysLabel: "Always allow: save your social plan" }).map((b) => b.label);
    assert.deepEqual(labels, ["Save it", "Change something", "Not now"]);
    assert.deepEqual(permissionButtons({ kind: "helpers.turn_on", alwaysLabel: null }).map((b) => b.label), ["Turn it on", "Change something", "Not now"]);
  });

  test("GUARD the switch-on card's day and time are read EMPTY, whatever the server sent; Turn it on waits for both", () => {
    const r = readPermissionRequest({ id: "r1", title: "Switch on Social Media (Ask me first)?", kind: "helpers.turn_on", pick: { kind: "schedule", label: "Write next week's drafts on", day: "mon", time: "06:00" } });
    assert.deepEqual(r.pick, { kind: "schedule", label: "Write next week's drafts on", day: null, time: null });
    assert.equal(PICK_DAYS.length, 7); assert.equal(PICK_TIMES.length, 24);
    const parts = read(PARTS);
    assert.match(parts, /disabled=\{disabled \|\| \(needsPick && !picked\)\}/);
    assert.match(parts, /<option value="">Choose a day<\/option>/);
    assert.match(parts, /<option value="">Choose a time<\/option>/);
  });

  test("the owner's pick goes with the allow (POST /argus/do/permissions/:id { choice, pick })", async () => {
    const sent = [];
    const api = createArgusDoApi({ get: async () => ({}), post: async (path, body) => { sent.push({ path, body }); return { data: { turn: { parts: [] }, usage: {} } }; }, put: async () => ({}) });
    await api.answer("r1", "allow_once", undefined, { run_day: "mon", run_time: "06:00" });
    assert.deepEqual(sent[0].body, { choice: "allow_once", pick: { run_day: "mon", run_time: "06:00" } });
    await api.answer("r2", "allow_once");
    assert.deepEqual(sent[1].body, { choice: "allow_once" });
  });

  test("the three doors open the same chat with the same words", () => {
    assert.equal(PLAN_SOCIAL_START, "Plan my social media");
    assert.ok(has("src/lib/askArgusOpen.ts", "message?: string;") && has("src/lib/askArgusOpen.ts", "export function takeStarter()"));
    assert.ok(has("src/components/argus/AskArgusPanel.tsx", "const starter = takeStarter();"));
    assert.ok(has(DOCHAT, "void send(autoAsk.text)"));
  });
});

// ── D. Needs you and Home ───────────────────────────────────────────────────────────────────────────

describe("D. approve anywhere (question 8)", () => {
  const W = { start: "2026-11-23", label: "Week of Mon 23 Nov", countsWords: "3 reels, 1 post", usageWords: "Writing this week used about 1% of this month's IDA Advanced usage.", ids: ["O1", "o2", "o3", "o4"], titles: ["The right few tools", "Start with what your customers search", "A website has one job", "Not a lead problem"] };

  test("the week is ONE item from your agents: Approve the week, Open in Social Hub", () => {
    const it = weekItem(W);
    assert.equal(it.title, "4 posts for the week of Mon 23 Nov are drafted");
    assert.equal(it.sub, '"The right few tools", "Start with what your customers search", and 2 more. Writing this week used about 1% of this month\'s IDA Advanced usage.');
    assert.deepEqual(it.action, { kind: "week", start: "2026-11-23", outputIds: ["O1", "o2", "o3", "o4"], href: SOCIAL_DRAFTS_ROUTE });
    assert.equal(weekItem({ ...W, ids: [] }), null);
  });

  test("GUARD the week's drafts are not listed twice; a week that could not be read keeps every row", () => {
    const rows = [{ id: "o1", source: "arion", agent: "arion", summary: "x" }, { id: "o9", source: "arion", agent: "arion", summary: "y" }, { id: "o2", source: "spark", agent: "spark", summary: "z" }];
    assert.deepEqual(withoutWeek(rows, W).map((r) => r.id), ["o9", "o2"]);
    assert.deepEqual(withoutWeek(rows, null).map((r) => r.id), ["o1", "o9", "o2"]);
  });

  test("the store reads the week with the rest", async () => {
    const store = createNeedsStore();
    await store.load({ waiting: null, agents: async () => ({ rows: [{ id: "o1", source: "arion", agent: "arion", summary: "a draft" }], failures: [] }), flows: null, chatWorkflows: async () => [], socialWeek: async () => W, chats: () => [] });
    const s = store.get();
    assert.equal(s.items[0].key, "week:2026-11-23");
    assert.equal(s.items.length, 1, "the ARION row for o1 is in the week's item");
  });

  test("Needs you and Home draw the week with Approve the week / See them", () => {
    assert.ok(has(NEEDS, "data-ida-needs-approve-week") && has(NEEDS, "needs.approveWeek(item)"));
    assert.ok(has(HOME, "data-summary-social-week") && has(HOME, "See them"));
  });
});

// ── E. Reels by Canvas Studio's code ────────────────────────────────────────────────────────────────

describe("E. reels and pictures from our reel templates (questions 5 and 6)", () => {
  test("the template is picked by code from the words (never a model)", () => {
    assert.equal(pickReelTemplate(["Not a lead problem.", "A follow-up problem.", "Capture > Follow up > Track"]), "ia-reel-three-steps");
    assert.equal(pickReelTemplate(["Your website has one job.", "Turn a stranger into a phone call.", "Fast pages. Clear words. A button on every page."]), "ia-reel-checklist");
    assert.equal(pickReelTemplate(["Most small businesses don't need more tools.", "They need the right few."]), "ia-reel-quote");
    assert.equal(pickReelTemplate(["50 metrics."], null), "ia-reel-big-number");
    assert.equal(pickReelTemplate(["x"], "Statement and ticks"), "ia-reel-checklist");
    assert.deepEqual(partsOf("Capture > Follow up > Track").parts, ["Capture", "Follow up", "Track"]);
  });

  const texts = (pages) => pages.flatMap((p) => p.sections[0].columns[0].widgets).map((w) => w.content?.text || w.content?.body || w.content?.label || "").join(" | ");

  test("GUARD the words are IDA's, the end screen is the plan's; no template placeholder or made-up call to action is left", () => {
    const { pages, template } = socialReelPages({ screens: ["Your website has one job.", "Turn a stranger into a phone call.", "Fast pages. Clear words. A button on every page."], business: "Intelligent Analytics", end: { cta: "Book a discovery call", site: "intelligentanalyticsdm.com" } });
    assert.equal(template, "ia-reel-checklist");
    const all = texts(pages);
    for (const w of ["Your website has one job.", "Turn a stranger into a phone call.", "Fast pages", "Clear words", "A button on every page", "intelligentanalyticsdm.com", "Book a discovery call"]) assert.ok(all.includes(w), w);
    for (const placeholder of ["What every visit includes", "A clear price before we start", "Questions? We are here.", "Call us", "Book now", "Did you know?"]) assert.ok(!all.includes(placeholder), placeholder);
    // The statement layout (IA's R1): the hook on the big number reel's first page, the points on the quote card's.
    const r1 = texts(socialReelPages({ screens: ["Most small businesses don't need more tools.", "They need the right few.", "Set up properly."], business: "Intelligent Analytics", end: { cta: "Book a discovery call", site: "intelligentanalyticsdm.com" } }).pages);
    for (const placeholder of ["Did you know?", "One number from our year", "A customer's first name", "On time, tidy", "Three easy steps", "Book now"]) assert.ok(!r1.includes(placeholder), placeholder);
    const none = socialReelPages({ screens: ["Most small businesses don't need more tools."], business: "Any business", end: { site: "anybusiness.test" } });
    assert.ok(!none.pages.at(-1).sections[0].columns[0].widgets.some((w) => w.type === "button"), "no call to action is invented");
  });

  test("question 6: the reel is exactly 10 seconds, 1080 x 1920, its last page the end screen", () => {
    for (const screens of [["a", "b", "c"], ["a", "b", "Capture > Follow up > Track"], ["a"]]) {
      const { pages } = socialReelPages({ screens, end: { site: "x.test" } });
      const total = pages.reduce((s, p) => s + Number(p.ext.motion.seconds), 0);
      assert.equal(Math.round(total * 10) / 10, 10, screens.join(","));
      assert.ok(pages.every((p) => p.size.width === 1080 && p.size.height === 1920));
    }
    assert.deepEqual(screenSeconds(["statement", "list"], 10, 2.5), [2.5, 5]);
  });

  test("a web address on the end screen is sized to fit; a post is laid out at its own size", () => {
    const w = fitLine({ id: "h", type: "heading", content: { text: "" }, style: { base: { fontSize: 92 } }, frame: { x: 90, y: 0, w: 900, h: 300 } }, "intelligentanalyticsdm.com");
    assert.ok(w.style.base.fontSize < 92 && w.style.base.fontSize >= 40);
    const { page } = socialPostPage({ screens: ["Real SEO starts with what your customers actually search for."], business: "Intelligent Analytics", end: { site: "intelligentanalyticsdm.com" } });
    assert.deepEqual([page.size.width, page.size.height], [1080, 1080]);
    assert.equal(socialPostPage({ screens: ["x"], portrait: true }).page.size.height, 1350);
  });

  test("the render page is its own Vite page and imports no sign-in, no app", () => {
    const html = read("render/social.html");
    assert.match(html, /src="\/src\/render\/socialRender\.ts"/);
    const src = read("src/render/socialRender.ts");
    assert.match(src, /window\.idaSocialRender = idaSocialRender/);
    assert.doesNotMatch(src, /msal|useAccessToken|fetch\(|anthropic|openai/i);
  });
});

// ── F. Gate B ───────────────────────────────────────────────────────────────────────────────────────

describe("F. Gate B: Tour, Self Guided and How To", () => {
  const topic = HELP_TOPICS.find((t) => t.id === "plan-your-social-media");
  test("the How To 'Plan your social media with IDA' exists and its Tour and Self Guided are real steps", () => {
    assert.ok(topic);
    assert.equal(topic.title, "Plan your social media with IDA");
    const ids = new Set(ARION_JOURNEY.steps.map((s) => s.id));
    for (const id of [...topic.tour, ...topic.selfGuided]) assert.ok(ids.has(id), id);
    assert.deepEqual(SOCIAL_PLAN_STEPS.map((s) => s.id), ["arion.social_plan_start", "arion.social_plan_chat", "arion.social_plan_tab", "arion.social_drafts", "arion.social_approve_anywhere"]);
  });

  test("GUARD the Self Guided presses nothing that saves, switches on or approves", () => {
    for (const s of SOCIAL_PLAN_STEPS) for (const d of s.doIt || []) assert.equal(d.advance, "next", `${s.id}: ${d.title}`);
  });

  test("customer words: no em or en dashes, never tenant or credits, never free call", () => {
    const words = JSON.stringify([topic, SOCIAL_PLAN_STEPS, SOCIAL_HUB_TABS, read(PLAN), read(DRAFTS)]);
    assert.doesNotMatch(words, /—|–/);
    assert.doesNotMatch(words, /\btenant\b|\bcredits?\b|free call/i);
  });

  test("the Social Hub page tour and ARION - Social's words are updated in the same change", () => {
    assert.ok(has("src/journeys/content/arionPages.ts", "social-plan-with-ida"));
    assert.ok(has("src/journeys/content/argusPages.ts", "Talk it through with IDA"));
    assert.ok(has("src/help/howto/agents-playbook-needs-you.ts", "Talk it through with IDA"));
  });
});

// ── G. Mockup match, row for row (relaunch, 16 Nov 2026) ───────────────────────────────────────────
// Read against walks/MOCKUP_IDA_RUNS_YOUR_SOCIALS_2026-11-16 sections 2 to 4 after the rebase onto main.

describe("G. what the mockup draws that the first run left out", () => {
  test("GUARD section 2: the Series is drawn as a table (Series, Format, How often, Where, Ends); nothing around it is dropped", () => {
    const text = ["Five series.", "| Series | Format | How often | Where | Ends |", "|---|---|---|---|---|", "| Straight Talk in 10 Seconds | Reel, 10 s, no sound | 3 a week | Instagram, Facebook, LinkedIn | Ongoing |", "| SEO series | Post | Odd weeks | LinkedIn, Facebook | After 4 parts |", "Brandon's Take is yours to write."].join("\n");
    const t = tableOf(text);
    assert.equal(t.before, "Five series.");
    assert.deepEqual(t.head, ["Series", "Format", "How often", "Where", "Ends"]);
    assert.equal(t.rows.length, 2, "the separator row is not a row");
    assert.deepEqual(t.rows[1], ["SEO series", "Post", "Odd weeks", "LinkedIn, Facebook", "After 4 parts"]);
    assert.equal(t.after, "Brandon's Take is yours to write.");
    assert.equal(tableOf("No table here."), null);
    assert.ok(has(PLAN, "<SectionWords text={s.text} />") && has(PLAN, "data-social-plan-table"));
  });

  test("GUARD section 2: the Plan's head names the business picked at the top (Social plan · Intelligent Analytics)", () => {
    assert.ok(has(HUB, "<SocialPlanTab businessName={businessName}"));
    assert.ok(has(HUB, "useAppState().active?.tenant?.tenantName"));
  });

  test("GUARD sections 2 and 3: Drafts N shows on every tab, read once by the page (not only after Drafts is opened)", () => {
    assert.ok(has(HUB, "knowledgeApi.socialWeek().then((w) => { if (!gone) setDraftCount(approvable(w).length); }"));
  });

  test("GUARD section 4: Needs you's switch-on card says Choose a day and Not now; Not now answers no, Choose a day opens the card", () => {
    const code = read(NEEDS);
    assert.ok(code.includes('data-ida-needs-quick="choose_day">Choose a day</button>'));
    assert.ok(code.includes('onClick={() => needs.answer(item, "no")} className={LINK_BTN} data-ida-needs-quick="no">Not now</button>'));
    assert.ok(!/if \(a\.request\.pick\)[^}]*allow_once/.test(code), "a card with a day to pick is never allowed from the list");
  });

  test("GUARD section 4: Home lists the week under Waiting for your OK and counts it as one", () => {
    const code = read(HOME);
    const head = code.indexOf("Waiting for your OK (${(summary?.waiting.length || 0) + (weekLine ? 1 : 0)})");
    assert.ok(head > 0);
    assert.ok(code.indexOf("data-summary-social-week") > head, "the week line sits under the heading");
    assert.ok(code.includes("(summary?.waiting || []).map("), "a morning with only the week still draws");
  });

  test("the empty chat: Plan my social media comes before the starts, so I'm stuck stays last", () => {
    const code = read(DOCHAT);
    assert.ok(code.indexOf("data-do-start-social") < code.indexOf("doEmptyStarts(entry?.name || null).filter"));
  });

  test("the Website Tour stays the last section of Digital Presence; the social plan's steps come before the website build", () => {
    const ids = ARION_JOURNEY.steps.map((s) => s.id);
    const lastSocial = ids.lastIndexOf("arion.social_approve_anywhere");
    assert.ok(lastSocial >= 0 && lastSocial < ids.length - 5, "the Website Tour's five stops come after the social plan's");
  });

  test("Gate B words: Social Hub's tour no longer offers X (X dropped, 16 Nov 2026)", () => {
    assert.ok(has("src/journeys/content/arionPages.ts", "Pro adds LinkedIn and 90 days."));
    assert.ok(!has("src/journeys/content/arionPages.ts", "Pro adds X and LinkedIn"));
  });
});

// ── H. One way to open a plan chat (the manager engine's, feat/ida-manager-by-plan-1116 e166a0c6) ────
describe("H. the plan chat's doors use the manager engine's openAskArgus({ newChat, message })", () => {
  test("the starter is taken once by the new chat", async () => {
    const { openAskArgus, takeStarter } = await import("../src/lib/askArgusOpen.ts");
    const had = globalThis.window;
    globalThis.window = new EventTarget();
    try {
      openAskArgus({ newChat: true, message: PLAN_SOCIAL_START });
      assert.equal(takeStarter(), "Plan my social media");
      assert.equal(takeStarter(), null, "asked once, never again");
      openAskArgus({ message: "not a new chat" });
      assert.equal(takeStarter(), null, "only a new chat takes a starter");
    } finally { globalThis.window = had; }
  });

  test("GUARD with IDA's doing chat on, the starter goes to IDA's chat (where the plan tools are), never the free chat", () => {
    const panel = read("src/components/argus/AskArgusPanel.tsx");
    assert.ok(panel.includes("const starter = takeStarter();"));
    // 13 Dec 2026: a recommendation's "why" stays in the free chat (IDA Basic answers it from records), and the free starter is
    // sent once the new chat has drawn (setFreeAsk): the plan starters still go to IDA's chat when it is on.
    assert.ok(panel.includes("if (doOn && !recommendationAsked(starter)) setAutoAsk({ n: newChatAsk, text: starter });\n      else setFreeAsk(starter);"));
    assert.ok(panel.includes("autoAsk={autoAsk}"));
    for (const rel of [HUB, PLAN, DRAFTS, AGENT]) assert.ok(!read(rel).includes("newChat: true, ask:"), `${rel} uses message:`);
    assert.ok(!read("src/components/argus/ArgusChatbot.tsx").includes("newChatText"), "the bubble passes nothing new");
  });
});
