// Agents that know the business and learn: the Portal (scope
// SCOPE_AGENT_KNOWLEDGE_AND_LEARNING_2026-10-26 §3.3). Set up ARION, a role's
// Playbook and Learnings, Plan next month, and a planned draft in Needs you.
// The pure readers are driven; the screens are source checks (the repo's way).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  ARION_PLAN_PATHS, KNOWLEDGE_PATHS, confirmBody, evidenceLines, formatInZone, hasKnowledge, interviewAnswers, interviewText,
  isoToZoneInput, markdownBlocks, markdownInline, nextMonth, normalizeConfirmAnswer, normalizeKnowledge, normalizePlanItems,
  normalizeProposal, normalizeQuestions, plannedDraftOf, planProgress, settingsLines, unwrap, writableIds, zoneInputToIso, acceptsSourceFile,
} from "../src/lib/agentKnowledge.ts";

const read = (p) => fs.readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const platformApi = read("lib/platformApi.ts");
const arionApi = read("lib/arionApi.ts");
const setup = read("components/argus/knowledge/ArionSetupPanel.tsx");
const knowledgeModal = read("components/argus/knowledge/RoleKnowledgeModal.tsx");
// The month plan is the Plan tab of the Blog and Social role pages (31 Oct 2026, SCOPE_ARGUS_NAVIGATION).
const planModal = read("components/argus/knowledge/ContentPlanPanel.tsx");
const page = read("pages/argus/ArgusAgentPage.tsx");
const card = read("components/argus/team/NeedsYouCard.tsx");
const banner = read("components/argus/team/RoleBanner.tsx");

// ── the routes ──────────────────────────────────────────────────────────────

test("platform routes are the scope's §3.1 paths, by role key (an old job key reads as its role)", () => {
  assert.equal(KNOWLEDGE_PATHS.knowledge("arion.blog_posts"), "/me/team/arion.blog/knowledge");
  assert.equal(KNOWLEDGE_PATHS.playbook("arion.social"), "/me/team/arion.social/playbook");
  assert.equal(KNOWLEDGE_PATHS.decide("arion.blog", "D1", "approve"), "/me/team/arion.blog/knowledge/D1/approve");
  assert.equal(KNOWLEDGE_PATHS.decide("arion.blog", "D1", "reject"), "/me/team/arion.blog/knowledge/D1/reject");
  assert.equal(KNOWLEDGE_PATHS.questions("arion"), "/me/agents/arion/setup/questions");
  assert.equal(KNOWLEDGE_PATHS.confirm("arion"), "/me/agents/arion/setup/confirm");
});

test("platform calls: PUT playbook { body_md }, POST decision, POST confirm with a long wait", () => {
  assert.match(platformApi, /KNOWLEDGE_PATHS\.playbook\(params\.role\), \{ method: 'PUT', body: \{ body_md: params\.bodyMd \} \}/);
  assert.match(platformApi, /KNOWLEDGE_PATHS\.decide\(params\.role, params\.documentId, params\.which\), \{ method: 'POST'/);
  assert.match(platformApi, /KNOWLEDGE_PATHS\.confirm\(params\.agentKey\), \{ method: 'POST', body: params\.body, timeoutMs: 90_000 \}/);
});

test("ARION routes: /arion/… first, the scope's /api/v1 spelling only when the route is not there", () => {
  assert.equal(ARION_PLAN_PATHS.setupRead, "/arion/agent-setup/read");
  assert.equal(ARION_PLAN_PATHS.propose, "/arion/content-plan/propose");
  assert.equal(ARION_PLAN_PATHS.list("2026-11", "arion.social"), "/arion/content-plan?month=2026-11&roleKey=arion.social");
  assert.equal(ARION_PLAN_PATHS.item("a b"), "/arion/content-plan/a%20b");
  assert.equal(ARION_PLAN_PATHS.write, "/arion/content-plan/write");
  assert.match(arionApi, /err\.status !== 404\) throw err/);
  assert.match(arionApi, /error === 'not_found'/);
  assert.match(arionApi, /path: `\$\{ARION_SCOPE_PREFIX\}\$\{params\.path\}`/);
  // replace: true only from Plan again (D-IDA-CONTENT-PLAN-NOT-IN-CHAT, 20 Nov 2026).
  assert.match(arionApi, /body: \{ roleKey: params\.roleKey, month: params\.month, \.\.\.\(params\.replace \? \{ replace: true \} : \{\}\) \}, timeoutMs: SLOW_MODEL_MS/);
  assert.match(arionApi, /method: 'PATCH', body: params\.patch/);
  assert.match(arionApi, /body: \{ itemIds: params\.itemIds, \.\.\.\(params\.asked \? \{ asked: true \} : \{\}\) \}/); // asked: Ask IDA's own write (pass 3, 8 Dec)
  assert.match(arionApi, /ARION_PLAN_PATHS\.setupRead, method: 'POST', body, timeoutMs: SLOW_MODEL_MS/);
});

test("only Blog Posts and Social Media plan a month and read a written playbook (every role has the Playbook and Learnings tabs)", () => {
  assert.equal(hasKnowledge("arion.blog"), true);
  assert.equal(hasKnowledge("arion.social_posts"), true);
  assert.equal(hasKnowledge("arion.reviews"), false);
  assert.equal(hasKnowledge("spark.bulk"), false);
});

// ── envelopes ───────────────────────────────────────────────────────────────

test("every reader takes { data } or the bare answer", () => {
  assert.deepEqual(unwrap({ data: [1] }), [1]);
  assert.deepEqual(unwrap([1]), [1]);
  const bare = normalizeQuestions({ questions: ["What do you write?"] });
  const wrapped = normalizeQuestions({ data: { questions: [{ key: "what", question: "What do you write?", hint: "e.g. how-tos" }] } });
  assert.equal(bare[0].text, "What do you write?");
  assert.equal(wrapped[0].key, "what");
  assert.equal(wrapped[0].hint, "e.g. how-tos");
  const plan = [{ item_id: "1", role_key: "arion.blog", planned_at: "2026-11-03T16:00:00Z", topic: "T" }];
  assert.equal(normalizePlanItems({ data: { items: plan } }).length, 1);
  assert.equal(normalizePlanItems({ data: plan }).length, 1);
  assert.equal(normalizePlanItems(plan).length, 1);
});

// ── a role's knowledge ──────────────────────────────────────────────────────

test("knowledge: active, proposed (with settings and evidence parsed from JSON) and history", () => {
  const k = normalizeKnowledge({
    playbook: {
      active: { document_id: "A", version: 2, status: "active", body_md: "# Blog", source: "document" },
      proposed: [{ document_id: "P", version: 3, status: "proposed", body_md: "# Blog v3", source: "agent", reason: "Tuesdays did better",
        settings_json: '{"run_day":"tue","posts_per_week":2}', evidence_json: '{"sample_size":12,"period":"Aug to Oct"}' }],
    },
    learnings: { active: null, proposed: [] },
    history: [{ version: 2, status: "active", source: "document", created_at: "2026-10-26T00:00:00Z" }],
  });
  assert.equal(k.playbook.active.version, 2);
  assert.equal(k.playbook.proposed[0].settings.run_day, "tue");
  assert.deepEqual(settingsLines(k.playbook.proposed[0].settings), ["Post day: Tuesday", "Posts a week: 2"]);
  assert.deepEqual(evidenceLines(k.playbook.proposed[0].evidence), ["Based on 12 posts", "Period: Aug to Oct"]);
  assert.equal(k.learnings.active, null);
  assert.equal(k.history.length, 1);
});

test("Playbook panel: edit saves, proposed changes show reason and evidence with Approve / Not now", () => {
  assert.match(knowledgeModal, /api\.savePlaybook\(role, draft\)/);
  assert.match(knowledgeModal, /api\.decide\(role, doc\.document_id, which\)/);
  assert.match(knowledgeModal, /onDecide\("approve"\)[^]*>Approve</);
  assert.match(knowledgeModal, /onDecide\("reject"\)[^]*>Not now</);
  assert.match(knowledgeModal, /\{doc\.reason && <p[^>]*data-proposed-reason/);
  assert.match(knowledgeModal, /\{evidence\.length > 0 && \(/);
  assert.match(knowledgeModal, /data-playbook-versions/);
  assert.match(knowledgeModal, /<MarkdownView markdown=\{active\?\.body_md\}/);
});

// ── Set up ARION ────────────────────────────────────────────────────────────

test("setup: .md and .txt are read in the browser; anything else is refused before reading", () => {
  assert.equal(acceptsSourceFile("IA_Content_Agent_Process_v1.md"), true);
  assert.equal(acceptsSourceFile("notes.TXT"), true);
  assert.equal(acceptsSourceFile("plan.docx"), false);
  assert.match(setup, /accept="\.md,\.markdown,\.txt,text\/markdown,text\/plain"/);
  assert.match(setup, /setText\(await file\.text\(\)\)/);
});

test("setup: the interview's answers go as text and as answers; blank answers are left out", () => {
  const qs = [{ key: "a", text: "What do you write?", hint: null }, { key: "b", text: "How often?", hint: null }];
  const ans = { a: "How-tos for homeowners", b: "  " };
  assert.equal(interviewText(qs, ans), "What do you write?\nHow-tos for homeowners");
  assert.deepEqual(interviewAnswers(qs, ans), [{ key: "a", question: "What do you write?", answer: "How-tos for homeowners" }]);
  // ARION's questions, or one role's (31 Oct 2026: every role that reads its Playbook has the setup).
  assert.match(setup, /api\.questions\(agentKey, asGiven \? role : null\)/);
  assert.match(setup, /api\.readSetup\(body\)/);
});

test("setup: the proposal is read; a blanked business detail is not sent; the confirm carries the edited roles", () => {
  const p = normalizeProposal({ data: {
    profile: { description: "Lawn care in Tulsa", targetAudience: "Homeowners" },
    roles: { "arion.blog": { playbook_md: "# Blog\n- 2 a week", settings: { posts_per_week: 2, run_day: "tue", run_time: "09:00", mode: "review" } } },
    understood: ["You post twice a week"], missing: [{ question: "Which categories?" }],
  } });
  assert.equal(p.roles["arion.blog"].settings.posts_per_week, 2);
  assert.deepEqual(p.missing, ["Which categories?"]);
  p.profile.targetAudience = "  ";
  p.roles["arion.blog"].playbook_md = "# Blog (edited)";
  const body = confirmBody({ sourceText: "doc", filename: "x.md", source: "document", proposal: p });
  assert.deepEqual(body.profile, { description: "Lawn care in Tulsa" });
  assert.equal(body.roles["arion.blog"].playbook_md, "# Blog (edited)");
  assert.equal(body.sourceText, "doc");
  assert.equal(body.filename, "x.md");
});

test("setup: the confirm's answer is shown as what was written and what was left", () => {
  const a = normalizeConfirmAnswer({ data: { written: ["description", { field: "arion.blog", words: "Blog Posts playbook" }], left: [{ field: "targetAudience", reason: "already saved" }] } }, (k) => (k === "description" ? "About the business" : k === "targetAudience" ? "Who you serve" : k));
  assert.deepEqual(a.written, ["About the business", "Blog Posts playbook"]);
  assert.deepEqual(a.left, ["Who you serve (already saved)"]);
  assert.match(setup, /What I wrote/);
  assert.match(setup, /What I left as it was/);
  assert.match(setup, /Save and switch on/);
});

test("setup: a working state while the model reads, and the note that only blank details are filled", () => {
  assert.match(setup, /\{step === "reading" && \(/);
  assert.match(setup, /30 to 90 seconds/);
  assert.match(setup, /Only details that are blank on Your business are filled in/);
  assert.match(setup, /data-setup-mode=\{v\}/);
  assert.match(setup, /Ask me first/);
});

// ── the month plan ──────────────────────────────────────────────────────────

test("next month is YYYY-MM, across the year end", () => {
  assert.equal(nextMonth(new Date(2026, 9, 26)), "2026-11");
  assert.equal(nextMonth(new Date(2026, 11, 5)), "2027-01");
});

test("plan dates read and write in the business's time zone", () => {
  // 16:00Z on 3 Nov 2026 is 10:00 in Chicago (CST, after the clocks change).
  assert.equal(isoToZoneInput("2026-11-03T16:00:00Z", "America/Chicago"), "2026-11-03T10:00");
  assert.equal(zoneInputToIso("2026-11-03T10:00", "America/Chicago"), "2026-11-03T16:00:00.000Z");
  assert.equal(zoneInputToIso("2026-10-27T10:00", "America/Chicago"), "2026-10-27T15:00:00.000Z");
  assert.match(formatInZone("2026-11-03T16:00:00Z", "America/Chicago"), /Tue, Nov 3, 10:00/);
});

test("plan rows: channels and website settings parsed; removed rows drop out of what is written", () => {
  const items = normalizePlanItems({ items: [
    { item_id: "2", role_key: "arion.blog", planned_at: "2026-11-10T16:00:00Z", topic: "B", status: "proposed", channels_json: '["website"]', website_json: '{"category":"How-To","tags":["lawn","spring"]}' },
    { item_id: "1", role_key: "arion.blog", planned_at: "2026-11-03T16:00:00Z", topic: "A", status: "removed" },
    { item_id: "3", role_key: "arion.social", planned_at: "2026-11-04T16:00:00Z", topic: "S", status: "proposed" },
  ] }, "arion.blog");
  assert.deepEqual(items.map((i) => i.item_id), ["1", "2"]);
  assert.deepEqual(items[1].channels, ["website"]);
  assert.equal(items[1].website.category, "How-To");
  assert.deepEqual(items[1].website.tags, ["lawn", "spring"]);
  assert.deepEqual(writableIds(items), ["2"]);
});

test("progress is done only when every row sent is drafted or failed", () => {
  const rows = (s) => s.map((status, i) => ({ item_id: String(i), status }));
  assert.equal(planProgress(rows(["drafted", "drafting"]), ["0", "1"]).done, false);
  const done = planProgress(rows(["drafted", "drafted"]), ["0", "1"]);
  assert.equal(done.done, true);
  assert.match(done.words, /waiting for you in Needs you/);
  assert.match(planProgress(rows(["drafted", "failed"]), ["0", "1"]).words, /1 couldn't be written/);
});

test("Plan next month: propose, edit / remove by PATCH, write the kept ids, poll until done", () => {
  assert.match(planModal, /api\.propose\(role, month\)/);
  assert.match(planModal, /api\.patchItem\(item\.item_id, change\)/);
  assert.match(planModal, /onRemove=\{\(\) => void patch\(i, \{ remove: true \}\)\}/);
  assert.match(planModal, /const ids = writableIds\(items\);[^]*api\.write\(ids\)/);
  assert.match(planModal, /setInterval\(\(\) => \{[^]*read\(\)/);
  assert.match(planModal, /if \(!writing \|\| pollDone\) return;/);
  assert.match(planModal, /zoneInputToIso\(when, tz\)/);
  assert.match(planModal, /const blog = roleIsBlog\(role\);/);
  assert.match(planModal, /\{blog && \(item\.website\.category \|\| item\.website\.tags\.length > 0\) && \(/);
});

// ── the page and the cards ──────────────────────────────────────────────────

test("ARION's Blog and Social pages (31 Oct 2026): the setup is the banner's How it learns, Playbook / Learnings / Plan are tabs", () => {
  // How it learns your business: the two ways in open the setup panel at that way.
  // 31 Oct 2026: on every role that reads its Playbook, not only Blog and Social (test/argus-every-role-setup.test.mjs).
  assert.match(page, /onSetup=\{offersSetup\(roleKey, standing\) \? \(way\) => setSetup\(way\) : null\}/);
  assert.match(page, /<ArionSetupPanel start=\{setup\} onClose=\{\(\) => setSetup\(null\)\}/);
  assert.match(banner, /data-setup-way="document"[^]*Add your process document|BANNER_WORDS\.addDocument/);
  assert.match(setup, /const \[step, setStep\] = useState<Step>\(start \|\| "choose"\);/);
  // The month plan is the Plan tab of the roles that plan; the Playbook and Learnings are every role's
  // tabs (test/argus-every-role-playbook-learnings.test.mjs draws them for all 12).
  const plannedRole = /const plannedRole = hasKnowledge\(roleKey\);/;
  assert.match(page, plannedRole);
  assert.match(page, /tab === "playbook"[^]*knowledgePanel && <RoleKnowledgePanel role=\{roleKey\} roleName=\{label\} tab="playbook"/);
  assert.match(page, /tab === "learnings"[^]*knowledgePanel && <RoleKnowledgePanel role=\{roleKey\} roleName=\{label\} tab="learnings"/);
  assert.match(page, /tab === "plan"[^]*plannedRole \? \(\s*<ContentPlanPanel role=\{roleKey\}/);
  // The old windows are gone (replace means delete).
  assert.equal(fs.existsSync(new URL("../src/components/argus/knowledge/ContentPlanModal.tsx", import.meta.url)), false);
  const code = page.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
  assert.doesNotMatch(code, /Plan next month|knowledgeButtons|data-open-plan/);
});

// ── Needs you: a planned draft ──────────────────────────────────────────────

test("a planned draft's fields are read where the row carries them; an older draft reads as none", () => {
  assert.equal(plannedDraftOf({ detail: { subject: "Old draft", body: "…" } }), null);
  const p = plannedDraftOf({ detail: { plan: { planned_at: "2026-11-03T16:00:00Z", label: "How-To", channels: ["facebook", "instagram"], website: { category: "Lawn", tags: ["spring"] } }, featured_image_url: "https://x.blob.core.windows.net/a.png" } });
  assert.equal(p.plannedAt, "2026-11-03T16:00:00Z");
  assert.equal(p.label, "How-To");
  assert.deepEqual(p.channels, ["facebook", "instagram"]);
  assert.equal(p.category, "Lawn");
  assert.deepEqual(p.tags, ["spring"]);
  assert.equal(p.imageUrl, "https://x.blob.core.windows.net/a.png");
  // Only ARION's rows are read as planned drafts.
  assert.equal(plannedDraftOf({ source: "spark", detail: { plan: { planned_at: "2026-11-03T16:00:00Z" } } }), null);
  assert.notEqual(plannedDraftOf({ source: "arion", detail: { plan: { planned_at: "2026-11-03T16:00:00Z" } } }), null);
  // An image address that is not a web or data picture is not drawn.
  assert.equal(plannedDraftOf({ featured_image_url: "javascript:alert(1)", planned_at: "2026-11-03T16:00:00Z" }).imageUrl, null);
});

test("Needs you card: each planned line renders only when present; the go-out time defaults to the planned time", () => {
  assert.match(card, /const plan = plannedDraftOf\(row\);/);
  assert.match(card, /\{plan\.plannedAt && <span[^>]*data-planned-when/);
  assert.match(card, /\{plan\.channels\.length > 0 && <p[^>]*data-planned-channels/);
  assert.match(card, /\{\(plan\.category \|\| plan\.tags\.length > 0\) && \(/);
  assert.match(card, /\{plan\.imageUrl && \(/);
  assert.match(card, /plan\?\.plannedAt \? isoToZoneInput\(plan\.plannedAt, null\) : ""\) \|\| tomorrowAtTen\(\)/);
  assert.match(card, /\{plan && <PlannedDraftLines plan=\{plan\} outputId=\{String\(row\.id\)\} \/>\}/);
});

// ── markdown, safely ────────────────────────────────────────────────────────

test("markdown: headings, lists, tables; a javascript: link stays words", () => {
  const b = markdownBlocks("# Title\n\nSome **bold** words.\n\n- one\n- two\n\n| A | B |\n|---|---|\n| 1 | 2 |");
  assert.deepEqual(b.map((x) => x.type), ["heading", "para", "list", "table"]);
  assert.deepEqual(b[3].rows, [["A", "B"], ["1", "2"]]);
  assert.ok(!markdownInline("[x](javascript:alert(1))").some((t) => t.type === "link"));
  assert.equal(markdownInline("[site](https://a.com)")[0].type, "link");
  assert.doesNotMatch(read("components/argus/knowledge/MarkdownView.tsx"), /dangerouslySetInnerHTML/);
});

// 27 Oct 2026, Brandon: the screens call it the Playbook ("the agent's knowledge base"); "How I work" is gone.
test("the screens say Playbook, never How I work", () => {
  const dir = new URL("../src/components/argus/knowledge/", import.meta.url);
  for (const f of fs.readdirSync(dir)) {
    const src = fs.readFileSync(new URL(f, dir), "utf8")
      .split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    // Visible text: JSX text between > and <, and quoted sentences.
    const visible = [...src.matchAll(/>([^<>{}]*)</g)].map((m) => m[1]).join(" ");
    assert.doesNotMatch(visible, /\bhow I work\b/i, `${f} still says How I work`);
  }
});

test("every setting the reader can propose has a label in words (no tone_linkedin on screen)", () => {
  const lib = fs.readFileSync(new URL("../src/lib/agentKnowledge.ts", import.meta.url), "utf8");
  for (const k of ["tone_blog", "tone_facebook", "tone_instagram", "tone_google", "tone_linkedin", "post_time"]) {
    assert.match(lib, new RegExp(`${k}: "`), `${k} has a label`);
  }
  const panel = fs.readFileSync(new URL("../src/components/argus/knowledge/ArionSetupPanel.tsx", import.meta.url), "utf8");
  assert.match(panel, /FIELD_LABELS\[k\] \|\| settingLabel\(k\)/);
});

test("a row that could not be written can be tried again; a written one cannot", async () => {
  const { writableIds } = await import("../src/lib/agentKnowledge.ts");
  const rows = [
    { item_id: "a", status: "proposed", output_id: null },
    { item_id: "b", status: "failed", output_id: null },
    { item_id: "c", status: "failed", output_id: "x" },
    { item_id: "d", status: "drafted", output_id: "y" },
    { item_id: "e", status: "removed", output_id: null },
  ];
  assert.deepEqual(writableIds(rows), ["a", "b"]);
  const modal = fs.readFileSync(new URL("../src/components/argus/knowledge/ContentPlanPanel.tsx", import.meta.url), "utf8");
  assert.match(modal, /onlyRetries \? "Try these again" : "Write these drafts"/);
});

test("a planned blog draft with no picture offers Make the picture (ARION's own route, by the draft's id)", () => {
  const card = fs.readFileSync(new URL("../src/components/argus/team/NeedsYouCard.tsx", import.meta.url), "utf8");
  assert.match(card, /!plan\.imageUrl && outputId && plan\.channels\.length > 0 && <MakePicture outputId=\{outputId\} \/>/);
  assert.match(card, /<PlannedDraftLines plan=\{plan\} outputId=\{String\(row\.id\)\} \/>/);
  const paths = fs.readFileSync(new URL("../src/lib/agentKnowledge.ts", import.meta.url), "utf8");
  assert.match(paths, /image: \(outputId: string\) => `\/arion\/content-plan\/output\/\$\{enc\(outputId\)\}\/image`/);
});

test("a draft's check notes show on the card before the buttons", () => {
  const card = fs.readFileSync(new URL("../src/components/agents/AgentApprovalCard.tsx", import.meta.url), "utf8");
  assert.match(card, /row\.detail\.check_notes\.length > 0[\s\S]*Look at this before you approve: [\s\S]*check_notes\.join\(" "\)/);
});

test("a plan with rows not written yet can be planned again", () => {
  const modal = fs.readFileSync(new URL("../src/components/argus/knowledge/ContentPlanPanel.tsx", import.meta.url), "utf8");
  // Plan again is the owner's own press, so it replaces (replace: true; D-IDA-CONTENT-PLAN-NOT-IN-CHAT, 20 Nov 2026).
  assert.match(modal, /items\.some\(\(i\) => i\.status === "proposed"\) && !planning[\s\S]*onClick=\{\(\) => void propose\(true\)\}[\s\S]*data-plan-again>Plan again</);
});
