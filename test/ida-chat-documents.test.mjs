// test/ida-chat-documents.test.mjs - the approved Ask IDA model (walks/MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20.html,
// decisions 3 and 6), first applied to content chats.
//
// Brandon, 20 Nov 2026, on his December posts in chat "IA Articles": "I see IDA is done now and this is where I'd expect
// the documents to show what was done and what I can view ... I just need the article to be like this is done preview it
// and it pulls up a preview this is unreadable". And: "Most people don't care about the how she did this so that right
// pane can be multi-purpose."
//   A  a written draft is a document: number, title, type, date, status in his words
//   B  the month line: "12 written, 3 approved, 9 waiting"
//   C  Back / Next step through the chat's documents; one list across every card, no doubles
//   D  the middle draws compact cards (Preview, Approve) and never a full preview inline
//   E  the right pane: Documents (default) | How IDA did this | Hide, in every Ask IDA chat; full screen on a phone
//   F  Gate D: everything the inline preview could do is in the right-pane reader
//   G  Change it puts the owner's words back in the chat's box
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizePlanItem } from "../src/lib/agentKnowledge.ts";
import { PANE_WORDS, changeStarter, draftDoc, draftDocKey, draftDocStatus, mergeDocs, monthSummary, paneState, placeWords, stepDoc } from "../src/lib/chatDocuments.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const row = (id, over = {}) => normalizePlanItem({ id, role_key: "arion.social", content_type: "social_post", status: "drafted", topic: `Topic ${id}`, planned_at: "2026-12-04T15:00:00Z", output_id: `0000000${id}-0000-0000-0000-000000000000`, draft_status: "pending", draft_title: `Title ${id}`, draft_body: `Words ${id}`, channels: ["facebook"], ...over });

test("A: a written draft is a document with its number, type, date and status in his words", () => {
  const d = draftDoc(row("1", { role_key: "arion.blog", content_type: "blog_post" }), 3, "America/Chicago");
  assert.equal(d.key, "draft:1"); assert.equal(d.n, 3); assert.equal(d.title, "Title 1"); assert.equal(d.type, "Blog post");
  assert.equal(d.status, "Written, waiting for your yes"); assert.equal(d.tone, "wait");
  assert.match(d.sub, /Dec 4/);
  assert.equal(draftDocStatus(row("2", { draft_status: "approved" }), "America/Chicago").words, "Approved, goes out Dec 4");
  assert.equal(draftDocStatus(row("2", { draft_status: "approved" }), "America/Chicago").tone, "ok");
  assert.equal(draftDoc(row("3", { content_type: "social_reel", label: "Take" }), 1, null).type, "Reel · Take");
  assert.equal(draftDocKey(row("9")), "draft:9");
  // No system words on the card.
  for (const s of ["pending", "drafted", "escalated", "output"]) assert.ok(!d.status.includes(s));
});

test("B: the month line", () => {
  const drafts = [...Array(9)].map((_, i) => row(String(i + 1))).concat([...Array(3)].map((_, i) => row(`a${i}`, { draft_status: "approved" })));
  assert.equal(monthSummary(drafts), "12 written, 3 approved, 9 waiting");
  assert.equal(monthSummary([row("1", { draft_status: "approved" })]), "1 written, 1 approved");
  assert.equal(monthSummary([]), "0 written");
});

test("C: one list across the cards, Back and Next", () => {
  const a = draftDoc(row("1"), 1, null); const b = draftDoc(row("2"), 2, null);
  const b2 = draftDoc(row("2", { draft_status: "approved" }), 2, null);
  const nl = { key: "newsletter:7", title: "The Brief", type: "Newsletter", sub: "", status: "Draft", tone: "wait" };
  const m = mergeDocs([{ owner: "plan", docs: [a, b] }, { owner: "act", docs: [b2] }, { owner: "nl", docs: [nl] }]);
  assert.deepEqual(m.docs.map((d) => d.key), ["draft:1", "draft:2", "newsletter:7"]);
  assert.equal(m.docs[1].status, b2.status, "the newest state of a draft two cards show");
  assert.equal(m.ownerOf["draft:2"], "act"); assert.equal(m.ownerOf["draft:1"], "plan");
  assert.equal(stepDoc(m.docs, "draft:1", 1), "draft:2"); assert.equal(stepDoc(m.docs, "draft:1", -1), null);
  assert.equal(stepDoc(m.docs, "newsletter:7", 1), null); assert.equal(stepDoc(m.docs, "gone", 1), null);
  assert.equal(placeWords(m.docs, "draft:2"), "2 of 3");
  assert.equal(paneState({ hidden: true, openKey: "x", docs: 1 }), "hidden");
  assert.equal(paneState({ hidden: false, openKey: null, docs: 0 }), "list");
  assert.equal(paneState({ hidden: false, openKey: "draft:1", docs: 2 }), "reading");
});

test("D: the middle draws compact document cards, never a full preview inline", () => {
  const plan = read("src/components/argus/knowledge/ContentPlanChatCard.tsx");
  const act = read("src/components/argus/knowledge/ContentActionCard.tsx");
  const news = read("src/components/argus/knowledge/NewsletterChatCard.tsx");
  for (const [name, src] of [["plan card", plan], ["action card", act]]) {
    assert.match(src, /<DraftDocs\b/, `${name} lists its drafts as documents`);
    assert.doesNotMatch(src, /<PlanDraftPreview\b|<DraftPreview\b|<ScaledFrame\b/, `${name} draws no inline preview`);
  }
  assert.match(plan, /monthSummary\(/);
  assert.match(news, /<DocCard\b/); assert.match(news, /useChatDoc\(/);
  const card = read("src/components/ida/ChatPane.tsx");
  assert.match(card, /PANE_WORDS\.preview/); assert.match(card, /PANE_WORDS\.approve/);
  assert.match(card, /data-doc-card/);
  // The old inline preview component is gone (replace means delete).
  assert.throws(() => read("src/components/argus/knowledge/PlanDraftPreview.tsx"));
});

test("E: the right pane is multi-purpose in every Ask IDA chat", () => {
  assert.equal(PANE_WORDS.docs, "Documents"); assert.equal(PANE_WORDS.how, "How IDA did this"); assert.equal(PANE_WORDS.hide, "Hide");
  assert.equal(PANE_WORDS.all, "All documents");
  const pane = read("src/components/ida/ChatPane.tsx");
  for (const k of ["PANE_WORDS.docs", "PANE_WORDS.how", "PANE_WORDS.hide", "PANE_WORDS.all", "PANE_WORDS.back", "PANE_WORDS.next"]) assert.ok(pane.includes(k), k);
  assert.match(pane, /useState<PaneTab>\("docs"\)/, "Documents is the default tab");
  assert.match(pane, /data-chat-pane/); assert.match(pane, /data-pane-tab/);
  // A phone: the pane is the whole screen while it is open, and shut otherwise.
  assert.match(pane, /absolute inset-0 z-20/);
  const page = read("src/pages/argus/AskArgusPage.tsx");
  assert.match(page, /<ChatPaneProvider\b/); assert.match(page, /<ChatPaneColumn\b/);
  assert.match(page, /how=\{<HowIdaColumn\b/, "How IDA did this is the pane's second tab, unchanged inside");
  assert.doesNotMatch(page, /\{!planView && <HowIdaColumn\b/, "the right column is no longer only How IDA did this");
});

test("F: Gate D, the reader keeps everything the inline preview had", () => {
  const reader = read("src/components/argus/knowledge/DraftReader.tsx");
  // The website's own design (Show the preview) and the device widths, behind a small toggle.
  assert.match(reader, /<DraftPreview\b/); assert.match(reader, /loadPreview/);
  assert.match(reader, /Screen sizes/);
  // A readable article first: the pane's own width, no shrinking.
  assert.match(reader, /articleDocument\(/); assert.match(reader, /data-reader="article"/);
  // Social: per network, the reel plays, the carousel swipes, a reel with no video shows its screens.
  assert.match(reader, /reelScreens\(/);
  assert.match(reader, /homeOf\(/, "Open in Website Studio / Social Hub stays, as a small link");
  // Approve, Change it, Back and Next.
  for (const k of ["PANE_WORDS.approve", "PANE_WORDS.change"]) assert.ok(reader.includes(k), k);
  const dp = read("src/components/argus/team/DraftPreview.tsx");
  assert.match(dp, /Show the preview/); assert.match(dp, /PREVIEW_DEVICES/);
});

test("G: Change it goes back to the chat in his words", () => {
  assert.equal(changeStarter({ n: 3, title: "Winter tips", type: "Blog post" }), "Change draft 3 (Winter tips): ");
  assert.equal(changeStarter({ title: "The Brief", type: "Newsletter" }), 'Change the newsletter "The Brief": ');
  const chat = read("src/components/argus/do/ArgusDoChat.tsx");
  assert.match(chat, /useComposerFill\(/, "the chat's box takes words from a document's Change it");
});

// Brandon, 20 Nov 2026: "Also, we don't have to show the model and the what this chat used. It just uses IDA and they get
// the model they pay for."
test("H: IDA is just IDA: no model, plan or usage lines in a chat", () => {
  const work = read("src/components/ida/IdaWork.tsx");
  assert.doesNotMatch(work, /data-ida-work-block="used"|data-ida-used|data-ida-chat-share|USED_HEAD/);
  const page = read("src/pages/argus/AskArgusPage.tsx");
  assert.doesNotMatch(page, /function Meter\(|data-chat-meter|This month by agent and role|usage this month:/);
  assert.match(page, /function UsageOut\(/, "only the used-up notice stays under the box");
  const intro = read("src/lib/argusDo.ts").match(/export const DO_INTRO = "([^"]+)"/)[1];
  assert.doesNotMatch(intro, /IDA Basic|IDA Advanced|AI usage/);
  // The phone: one thing at a time (the conversation, or Your chats).
  assert.match(page, /data-ida-phone-chats/);
});
