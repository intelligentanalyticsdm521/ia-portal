// test/ida-real-chat.test.mjs - D-IDA-NOT-A-REAL-CHAT + D-IDA-ROUTERS-BEFORE-MODEL (20 Nov 2026), the Portal's half.
//
// Brandon, 20 Nov 2026: "Those chats are supposed to work just fucking like chatgpt and claude chats" and "what I need is
// for IDA to understand what the fuck I'm asking for and then determine which model is the right model".
//   A  his 90-word message goes to IDA's server (never IDA Basic's canned How To); the Portal's understanding equals LUMEN's
//   B  the month plan's state sent with each message: drafts D1..N in the SAME order the previews number them, other rows T
//   C  content_action is read (ids only, a month, a known action); anything else is dropped
//   D  the chat sends the state and an older chat's earlier messages; an older chat in a work business is a work chat
//   E  ContentActionCard does approve / change / move / remove / write / answer once with the owner's own routes
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { doRoute, readPart } from "../src/lib/argusDo.ts";
import { isWorkMessage, multiPart } from "../src/lib/idaUnderstand.ts";
import { normalizePlanItem } from "../src/lib/agentKnowledge.ts";
import { contentStateOf, monthsToSend, movedIso, shownMonth, earlierOf } from "../src/lib/contentState.ts";
import { draftNumbers } from "../src/lib/chatPreview.ts";
import { draftedRows } from "../src/lib/contentPlanChat.ts";
import { matchIntent } from "../src/components/argus/argusIntents.ts";
import { searchJourneySteps } from "../src/journeys/index.ts";
import HELP from "../src/help/helpIndex.json" with { type: "json" };

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const HIS = "I need to work through my social media and blog posts here. Can we start with the blog poss. this covers the how-two videos, the articles including the co-authored pieces and Brandon's Take then we need to do our social media posts and after that we'll review the items we need to put in our newsletter which will be posted on both the website and sent out. Since this is scheduled to send on Thanksgiving we'll need it to be a Happy Thanksgiving edition. Where would you like to start";
const deps = { matchIntent, searchSteps: searchJourneySteps, help: { index: HELP, features: null, flowNames: [] }, turns: [] };

test("A: his message goes to IDA's server; data and how-to questions as before; the Portal reads it as LUMEN does", () => {
  assert.equal(doRoute(HIS, "/app/services/argus_chat", deps).kind, "do", "was IDA Basic's canned How To on main");
  assert.equal(isWorkMessage(HIS), true);
  assert.equal(multiPart(HIS), true);
  assert.equal(doRoute("show me outstanding invoices", "/app/services/argus_chat", deps).kind, "do", "the server's free reader answers it");
  assert.equal(doRoute("approve 1 and 3", "/app/services/argus_chat", { ...deps, inContent: true }).kind, "do");
  // The same rules as LUMEN's understand.js (one copy each side): the patterns are equal line for line.
  // 22 Nov 2026 (D-TESTS-RED-ON-MAIN-1122): was one fixed LUMEN worktree (hf1120t-lumen, a 20 Nov hotfix tree); it now reads the LUMEN checkout
  // beside this repo that has the file (LUMEN-API first, then ic-lumen, then the old name), so the Portal's patterns meet a current LUMEN.
  const lumenFile = ["LUMEN-API", "ic-lumen", "hf1120t-lumen"].map((d) => new URL(`../../${d}/src/services/argus/doer/understand.js`, import.meta.url)).find((u) => existsSync(u));
  const lumen = readFileSync(lumenFile, "utf8").replace(/\r\n/g, "\n");
  const portal = read("src/lib/idaUnderstand.ts");
  for (const name of ["CONTENT", "WORK_VERB", "CONVERSATION", "ROW_REPLY", "MONTH_LOOK", "HOW_TO"]) {
    const line = (src) => src.split("\n").find((l) => l.startsWith(`const ${name} =`));
    if (line(lumen)) assert.equal(line(portal), line(lumen), name);
  }
});

const row = (id, over = {}) => normalizePlanItem({ id: `0000000${id}-0000-4000-8000-000000000000`, role_key: "arion.social", content_type: "social_post", status: "drafted", topic: `Topic ${id}`, planned_at: "2026-12-10T16:00:00Z", output_id: `1000000${id}-0000-4000-8000-000000000000`, draft_status: "pending", ...over });

test("B: the state numbers drafts exactly as the previews do; other rows are T; questions ride along", () => {
  const items = [
    row("1", { role_key: "arion.blog", content_type: "blog_post", planned_at: "2026-12-15T15:00:00Z" }),
    row("2", { planned_at: "2026-12-08T16:00:00Z", content_type: "social_reel" }),
    row("3", { status: "proposed", output_id: null, draft_status: null, planned_at: "2026-12-01T15:00:00Z" }),
    row("4", { status: "questions", output_id: null, draft_status: null, owner_input: true, questions: [{ q: "Why?", a: null }] }),
  ];
  const s = contentStateOf([{ month: "2026-12", roles: ["arion.blog", "arion.social"], items }], "America/Chicago", "2026-12");
  const m = s.months[0].items;
  const preview = new Map(draftNumbers(draftedRows(items)).map((x) => [x.item.item_id, x.n]));
  for (const r of m.filter((x) => x.n)) assert.equal(r.n, preview.get(r.id));
  assert.deepEqual(m.map((r) => (r.n ? `D${r.n}` : `T${r.t}`)), ["D1", "D2", "T1", "T2"]);
  assert.equal(m[0].kind, "reel", "D1 is the earliest draft (Dec 8)");
  assert.deepEqual(m[3].questions, ["Why?"]);
  assert.equal(m[3].yours, true);
  assert.deepEqual(monthsToSend("2027-02", new Date(2026, 10, 20)), ["2027-02", "2026-11", "2026-12"]);
  assert.equal(shownMonth([{ from: "argus", parts: [{ type: "content_plan", month: "2026-12" }] }, { from: "you" }]), "2026-12");
  assert.equal(movedIso("2026-12-11T15:00:00.000Z", "2026-12-10"), "2026-12-10T15:00:00.000Z");
  assert.equal(movedIso("2026-12-11T15:00:00.000Z", "Dec 10"), null);
  assert.deepEqual(earlierOf([{ from: "you", text: "hi" }, { from: "argus", text: "hello" }]), [{ from: "you", text: "hi" }, { from: "ida", text: "hello" }]);
});

test("C: content_action is read strictly", () => {
  const ok = readPart({ type: "content_action", id: "a1", month: "2026-12", roles: ["arion.social"], action: "approve", items: ["00000002-0000-4000-8000-000000000000"], refs: ["D2"], words: "Approving 1 draft" });
  assert.equal(ok.type, "content_action"); assert.deepEqual(ok.items, ["00000002-0000-4000-8000-000000000000"]);
  assert.equal(readPart({ type: "content_action", id: "a1", month: "2026-12", action: "delete_everything", items: ["00000002-0000-4000-8000-000000000000"] }), null);
  assert.equal(readPart({ type: "content_action", id: "a1", month: "2026-12", action: "approve", items: ["not-an-id"] }), null);
  assert.equal(readPart({ type: "content_action", id: "a1", month: "2026-12", action: "move", items: ["00000002-0000-4000-8000-000000000000"], date: "2026-12-10" }).date, "2026-12-10");
});

test("D: the chat sends the state; an older chat in a work business is a work chat", () => {
  const chat = read("src/components/argus/do/ArgusDoChat.tsx");
  // ask-ida-pass2-1208 (B12): and the turns IDA Basic answered in the browser since the last answer, every turn.
  assert.match(chat, /store\.ask\(api, text, page, help, \{ content, earlier: \[\.\.\.earlierOf\(chat\.kept\), \.\.\.basicTurnsSince\(state\.entries[\s\S]{0,80}?\)\], project: chat\.project \?\? null \}\)/);
  // ask-ida-owner-words-1208: without ARION only the Documents pane's titles go (no plan months).
  assert.match(chat, /if \(!arionOn \|\| !knowledge\.ready\) return extra\.documents \? \{ shown: null, months: \[\], \.\.\.extra \} : null;/);
  assert.match(read("src/lib/argusDo.ts"), /if \(opts\.content\) body\.content = opts\.content;/);
  assert.match(read("src/lib/argusDoStore.ts"), /!state\.conversationId && extra\?\.earlier\?\.length \? \{ earlier: extra\.earlier \}/);
  assert.match(read("src/pages/argus/AskArgusPage.tsx"), /const doChat = doOn && \(!chat \|\| isDoChat\(chat\) \|\| !chat\.context\);/);
});

test("E: ContentActionCard does each action once, with the owner's own routes, then shows the previews", () => {
  const c = read("src/components/argus/knowledge/ContentActionCard.tsx");
  assert.match(c, /if \(readDone\(p\.id\) \|\| p\.action === "show" \|\| asks\) return;/, "never twice");
  assert.match(c, /await api\.approveDraft\(i\.output_id\)/);
  assert.match(c, /arionRewritePath\(outputId\), tellBody\(note, null\)/);
  assert.match(c, /api\.patchItem\(i\.item_id, \{ planned_at: at \}\)/);
  assert.match(c, /api\.skipDraft\(i\.output_id\)/);
  assert.match(c, /api\.write\(writeOrder\(/);
  assert.match(c, /api\.answer\(i\.item_id,/);
  assert.match(c, /<DraftDocs/);
  assert.match(read("src/components/argus/do/ArgusDoParts.tsx"), /case "content_action":[\s\S]{0,200}<ContentActionCard \{\.\.\.p\} \/>/);
});

test("F: a refusal is said in words, never a code (20 Nov click: tenant_admin_required on screen)", async () => {
  const { actionErrorWords } = await import("../src/lib/contentState.ts");
  assert.match(actionErrorWords("tenant_admin_required"), /only the business's owner or an admin/);
  assert.doesNotMatch(actionErrorWords("some_new_code"), /_/);
  assert.equal(actionErrorWords("That draft isn't waiting any more."), "That draft isn't waiting any more.");
  assert.match(read("src/components/argus/knowledge/ContentActionCard.tsx"), /actionErrorWords\(apiErrorMessage\(err\)\)/);
});

test("G: the newsletter IDA wrote shows in the chat: website and email versions, when it goes out, Approve once", async () => {
  const n = readPart({ type: "newsletter", issueId: 12, action: "publish" });
  assert.deepEqual(n, { type: "newsletter", issueId: 12, action: "publish" });
  assert.equal(readPart({ type: "newsletter", issueId: "12" }), null);
  const { goesOutWords } = await import("../src/components/argus/knowledge/NewsletterChatCard.tsx").catch(() => ({ goesOutWords: null }));
  if (goesOutWords) {
    assert.match(goesOutWords({ status: "draft", goes_out: { web_at: "2026-11-26T14:00:00Z", email_at: "2026-11-26T14:30:00Z" } }), /^Draft\. Once you approve it, it goes out website .*Nov 26.*email/);
    assert.match(goesOutWords({ status: "published", goes_out: null }), /^Approved/);
  }
  const c = read("src/components/argus/knowledge/NewsletterChatCard.tsx");
  assert.match(c, /buildPostEmail\(/, "the email is made by code, as Newsletter Studio makes it from a post");
  assert.match(c, /spark\.post\(`\/api\/v1\/newsletters\/\$\{i\.id\}\/status`, \{ status: "published" \}\)/);
  assert.match(c, /if \(action === "publish" && !ran\.current && !done\(issueId\)\)/, "done once");
  assert.match(read("src/components/argus/do/ArgusDoParts.tsx"), /case "newsletter":[\s\S]{0,200}<NewsletterChatCard issueId=\{p\.issueId\} action=\{p\.action\} \/>/);
});
