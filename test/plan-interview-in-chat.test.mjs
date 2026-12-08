// test/plan-interview-in-chat.test.mjs - THE 2027 PLAN INTERVIEW IS A NORMAL ASK IDA CHAT (approved by Brandon 20 Nov
// 2026, walks/MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20.html: "This definitely looks better and more like what I approved
// previously." / "yes approved. then you always need to make sure that things are built easy to use designs.").
//   1  one chat per strategy and year ("2027 plan: Digital Brand"); the plan page's button opens it; nothing is sent
//   2  he answers by typing; chips fill the box; Skip is a chip; ONE "Right now: ..." line; no cards with system talk
//   3  the brief, Where you are today and the plan are documents in the right pane, sections as tabs, Download
//   4  plan cards show the text IDA wrote: Use it / Change it / Skip
//   5  answers and the goal carry over; the brief is written when the OWNER presses
//   E  the easy-to-use check, as words that must not be in the owner's view
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  SKIP_CHIP, answeredWithAQuestion, cardButtons, cardReplyWords, chipsOf, docFileName, docHtml, docsToCome, flowChatDoc, goalOffer, hintOf, progressNote, replyKind, rightNow,
  sectionLabel, smallLine, stageOf, targetFromReply,
} from "../src/lib/planInterview.ts";
import { goalLine } from "../src/lib/planInterview.ts";
import { CHAT_PIECES, FLOW_PIECES, FLOW_STARTER, FLOW_STARTER_FOR, findStrategyChat, strategyChatTitle, strategyStarterOf } from "../src/lib/strategyFlow.ts";
import { markStrategyChat, newChat } from "../src/lib/askArgus.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const card = (seq, over = {}) => ({ key: `k${seq}`, seq, question: `Question ${seq}?`, why: "It sets the voice of your posts.", feeds: "", data: [], draft: null, examples: ["Honest work, no surprises", "Local, friendly, fast"], status: "waiting", answer: null, decidedBy: null, decidedAt: null, ...over });
const flow = (over = {}) => ({
  enabled: true, piece: "arion", year: 2027, name: "Digital Brand Strategy",
  discover: { total: 12, answered: 1, withData: 3, done: false, currentKey: "k2", cards: [card(1, { status: "changed", answer: "More calls and online booking" }), card(2)] },
  brief: null, documents: [], assess: null, goal: null, plan: null, track: null, written: null, ...over,
});
const DONE = { total: 12, answered: 12, withData: 3, done: true, currentKey: null, cards: [card(1, { status: "changed", answer: "More calls and online booking" })] };

test("1: one chat per strategy and year, opened by the plan page's button; a starter is never sent", () => {
  assert.equal(strategyChatTitle(2027, "Digital Brand Strategy"), "2027 plan: Digital Brand");
  assert.deepEqual(strategyStarterOf("Let's do my 2027 business plan"), { piece: "arion", year: 2027 });
  assert.deepEqual(strategyStarterOf("let’s do my 2027 business plan please"), { piece: "arion", year: 2027 });
  assert.deepEqual(strategyStarterOf("Let's do my Digital Brand Strategy for 2028"), { piece: "arion", year: 2028 });
  assert.equal(strategyStarterOf("What is my 2027 business plan?"), null);
  assert.equal(strategyStarterOf(FLOW_STARTER(2027)).year, 2027);
  // The chat marked for it; else the older chat the interview was started in (its history is kept).
  const ref = { piece: "arion", year: 2027 };
  let s = newChat({ chats: [], projects: [] }, { id: "old", now: "2026-11-20T14:00:00Z", doer: true, title: "Let's do my 2027 business plan" });
  assert.equal(findStrategyChat(s.chats, ref, "Digital Brand Strategy").id, "old");
  s = markStrategyChat(s, "old", ref, strategyChatTitle(2027, "Digital Brand Strategy"), "2026-11-20T21:00:00Z");
  assert.equal(s.chats[0].title, "2027 plan: Digital Brand");
  assert.deepEqual(s.chats[0].strategy, ref);
  assert.equal(findStrategyChat(s.chats, { piece: "arion", year: 2028 }, "Digital Brand Strategy"), null, "another year is another chat");
  assert.equal(findStrategyChat(s.chats, { piece: "spark", year: 2027 }, "Growth Strategy"), null, "another strategy is another chat");
  const made = newChat({ chats: [], projects: [] }, { id: "n", now: "2026-11-20T21:00:00Z", doer: true, title: "2027 plan: Digital Brand", strategy: ref });
  assert.deepEqual(made.chats[0].strategy, ref);

  const page = read("src/pages/argus/AskArgusPage.tsx");
  assert.match(page, /const openStrategyChat = \(/);
  assert.match(page, /onInterview=\{openInterview\}/, "the plan page's button opens the chat");
  assert.match(page, /strategy=\{chat\?\.strategy \?\? null\}/);
  // D-SBP-START-INTERVIEW-SENT-TWICE: opening the interview sends nothing; a typed starter opens the interview instead.
  // Since 22 Nov 2026 (D-SBP-LOST-IN-SEPARATE-CHATS, D-SBP-PHONE-START-SENDS-STARTER) it opens INSIDE the plan: no
  // chat is made and nothing is sent, whether or not the doing chat is on (test/sbp-plan-page F holds the rest).
  const open = page.slice(page.indexOf("const openStrategyChat = ("), page.indexOf("const openInterview = "));
  assert.doesNotMatch(open, /setAutoAsk\(|send\(|askInPlan\(|newChat\(|claimDraft/, "no starter is sent and no chat is made");
  // 7 Dec 2026: on the plan screen (pills + seven tabs) it opens in the Ask IDA panel; the old page keeps its address.
  // 8 Dec 2026: planHere is the plan's address, with ?old=1 kept while the old page is walked beside the tabs.
  assert.match(open, /planWorkRoute\(planHere, ref\.piece, ref\.year\) : planTabsRoute\(ref\.piece, "strategy", \{ panel: "interview"/);
  const chat = read("src/components/argus/do/ArgusDoChat.tsx");
  assert.match(chat, /const starter = onStrategy \? strategyStarterOf\(text\) : null;\n\s*if \(starter\) \{ setInput\(""\); onStrategy!\(starter\); return; \}/);
  assert.match(page, /setAutoAsk\(null\);/, "an asked starter is spent");
  assert.match(read("src/lib/businessPlan.ts"), /go: "Continue the interview"/);
  assert.match(read("src/pages/ida/StrategicBusinessPlanPage.tsx"), /onInterview \? onInterview\(r, year\)/);
});

test("2: typed replies, chips that fill the box, Skip as a chip, one Right now line", () => {
  const c = card(1, { data: [
    { text: "Website form leads: 1 in the last 90 days", source: null, measured: true },
    { text: "Google profile, a month on average: 0 calls", source: null, measured: true },
    { text: "Followers: not measured yet", source: null, measured: false },
    { text: "A third measured line", source: null, measured: true },
  ] });
  assert.equal(rightNow(c), "Right now: website form leads: 1 in the last 90 days; Google profile, a month on average: 0 calls.");
  assert.equal(rightNow(card(2)), null);
  assert.equal(smallLine(card(2)), "It sets the voice of your posts.", "with no data, why IDA asks");
  assert.deepEqual(chipsOf(card(2)), ["Honest work, no surprises", "Local, friendly, fast", "Skip"]);
  assert.equal(SKIP_CHIP, "Skip");
  // An answer is saved; a question for IDA is left to the chat.
  assert.equal(replyKind("More calls and online booking"), "answer");
  assert.equal(replyKind("Why do you ask?"), "ask");
  assert.equal(replyKind("what does that mean"), "ask");
  assert.equal(replyKind("Homeowners nearby; they picked us for our reviews"), "answer");
  // Production click, 20 Nov 2026 (IDA business, question 8 "What would a customer ask ChatGPT right before hiring someone
  // like you?"): the answer IS a question; it was sent to IDA and never saved. Where the examples are questions, only
  // words plainly said to IDA count as asking her.
  const q8 = card(8, { examples: ["Who is the best [service] near me?", "How much does [service] cost?"] });
  assert.equal(answeredWithAQuestion(q8), true); assert.equal(answeredWithAQuestion(card(2)), false);
  assert.equal(replyKind("What is the best software to run a small business", true), "answer");
  assert.equal(replyKind("Who is the best plumber near me?", true), "answer");
  assert.equal(replyKind("Why do you ask?", true), "ask");
  assert.equal(replyKind("what does that mean", true), "ask");
  assert.equal(replyKind("What is the best software to run a small business"), "answer", "no question mark, not said to IDA: an answer");
  assert.equal(replyKind("Is that realistic?"), "ask");
  assert.equal(replyKind("Facebook: my customers are there. Who else would be there?"), "answer", "an answer that ends with a question is still an answer");
  assert.equal(stageOf(flow()), "question");
  assert.equal(progressNote(flow(), "question"), "question 2 of 12");
  assert.equal(hintOf("question"), "Reply to IDA…");
  assert.equal(hintOf("goal"), "Type a different goal, or ask why…");
  assert.equal(hintOf("card"), "Or tell IDA what to change…");

  const ui = read("src/components/ida/PlanInterview.tsx");
  assert.match(ui, /onClick=\{\(\) => fill\?\.\(e\)\} data-action="fill-chip"/, "a chip fills the box; nothing is saved by the tap");
  assert.match(ui, /data-action="skip-question"/);
  assert.match(ui, /decideCard\(a, piece, year, c\.key, t\.toLowerCase\(\) === SKIP_CHIP\.toLowerCase\(\) \? \{ action: "skip" \} : \{ action: "change", answer: t \}\)/);
  const chat = read("src/components/argus/do/ArgusDoChat.tsx");
  assert.match(chat, /if \(strategyRef && interview\.reply\(text\)\) \{ setInput\(""\); return; \}/, "the typed reply is the answer");
  assert.match(chat, /<InterviewHistory/); assert.match(chat, /<InterviewCurrent \/>/);
});

test("3: three documents in the right pane, sections as tabs, Download", () => {
  const brief = { key: "brief", type: "Document", title: "Digital Brand brief, 2027", kicker: "Written by IDA from your interview answers", at: null, sections: [{ heading: "What you want", paragraphs: ["More calls & bookings."], bullets: [] }, { heading: "Limits", paragraphs: [], bullets: ["No paid ads", "<b>No videos</b>"] }] };
  const d = flowChatDoc("arion", 2027, brief);
  assert.deepEqual([d.key, d.title, d.type, d.sub], ["flow:arion:2027:brief", "Digital Brand brief, 2027", "Document", "from your answers"]);
  assert.equal(flowChatDoc("arion", 2027, { ...brief, key: "where", type: "Report", title: "Where you are today", kicker: "10 checks" }).sub, "10 checks");
  assert.equal(flowChatDoc("arion", 2027, { ...brief, key: "plan" }).status, "Waits for your approval");
  assert.equal(sectionLabel({ heading: null }, 0), "Brief");
  assert.equal(docFileName(brief), "digital-brand-brief-2027.html");
  const html = docHtml(brief, "Intelligent Analytics");
  assert.match(html, /<h1>Digital Brand brief, 2027<\/h1>/); assert.match(html, /<h2>What you want<\/h2>/);
  assert.match(html, /More calls &amp; bookings\./); assert.match(html, /&lt;b&gt;No videos&lt;\/b&gt;/, "text only, never markup from the words");
  // What is still to come, said plainly in the pane.
  assert.deepEqual(docsToCome(flow()), ["Your brief shows here after question 12.", "Your 2027 Digital Brand plan shows here once the plan cards are decided."]);
  assert.deepEqual(docsToCome(flow({ documents: [brief, { ...brief, key: "plan" }] })), []);
  const ui = read("src/components/ida/PlanInterview.tsx");
  assert.match(ui, /data-reader-sections/); assert.match(ui, /data-reader-download/); assert.match(ui, /PANE_WORDS\.download/);
  assert.match(ui, /useChatDocs\(chatDocs\)/, "the documents are the pane's documents (All documents, Back, Next)");
  assert.match(ui, /s\.docs\.preview\(<FlowDocReader/);
});

test("4: plan cards show the text itself: Use it / Change it / Skip", () => {
  assert.deepEqual(cardButtons({ column: "you", kind: "draft", draft: "We help small businesses." }, false).map((b) => b.label), ["Use it", "Change it", "Skip"]);
  assert.deepEqual(cardButtons({ column: "you", kind: "draft", draft: null }, false).map((b) => b.label), ["Write it", "Skip"], "never a yes to a promise: the text first");
  assert.deepEqual(cardButtons({ column: "ida", kind: "action" }, false).map((b) => b.label), ["Yes, go ahead", "Change it", "Skip"]);
  assert.deepEqual(cardButtons({ column: "consultant", kind: "action" }, false).map((b) => b.label), ["Ask IDA about this", "Skip"], "no agency linked: IDA");
  assert.deepEqual(cardButtons({ column: "consultant", kind: "action" }, false, "Northside Marketing").map((b) => b.label), ["Ask Northside Marketing about this", "Skip"], "an agency linked: its name, from the plan");
  assert.deepEqual(cardButtons({ column: "consultant", kind: "action" }, true).map((b) => b.label), ["I'll do it", "Change it", "Skip"], "on IA's own business the consultant is the owner");
  assert.equal(cardReplyWords({ status: "approved", change: null, reason: null }), "Use it");
  assert.equal(cardReplyWords({ status: "approved", change: null, reason: null, column: "you", kind: "draft", text: "We help." }), "Use it");
  assert.equal(cardReplyWords({ status: "approved", change: null, reason: null, column: "you", kind: "action" }), "I'll do it", "the words of the button that was pressed");
  assert.equal(cardReplyWords({ status: "approved", change: null, reason: null, column: "ida", kind: "action" }), "Yes, go ahead");
  // A goal that names itself is not named twice, set or still on offer.
  assert.equal(goalLine(2026, "Your revenue goal for 2026: $150,000").lead, "");
  assert.equal(goalLine(2027, "Website quote requests: from 1 a quarter to 5 a quarter").lead, "Your 2027 goal: ");
  assert.equal((read("src/components/ida/PlanInterview.tsx").match(/goalLine\(year, /g) || []).length, 2, "both the decided goal and the offer");
  assert.equal(cardReplyWords({ status: "skipped", change: null, reason: "Not now" }), "Skip: Not now");
  const base = flow({ discover: DONE, brief: { text: "x", source: "ida", written: true }, goal: { status: "accepted", headline: "h" } });
  assert.equal(stageOf({ ...base, plan: { watchOnly: false, watchKept: false, current: { key: "c" }, decided: 0, total: 13, cards: [] } }), "card");
  assert.equal(progressNote({ ...base, plan: { decided: 0, total: 13 } }, "card"), "plan card 1 of 13");
  const ui = read("src/components/ida/PlanInterview.tsx");
  assert.match(ui, /\{c\.kind === "draft" && c\.draft && <Quote>\{c\.draft\}<\/Quote>\}/);
  assert.match(ui, /action: "redraft", text: words/, "Change it, in his words, writes it again");
  // The text is written as the next step of what the owner just decided, never on a plain open of the chat.
  assert.match(ui, /if \(!needsText \|\| !acted \|\| busy/);
});

test("5: answers carry over; the brief waits for the owner's press; one thing at a time", () => {
  const unwritten = flow({ discover: DONE, brief: { text: null, source: "code", written: false, canWrite: true }, goal: { status: "open", headline: "h", needsTarget: true, suggested: { perQuarter: 3, why: "About 3 times today's 1 a quarter." }, target: null, inputs: [], paths: [] }, assess: { oneLine: "x", tiles: [] } });
  assert.equal(stageOf(unwritten), "brief", "Intelligent Analytics today: 12 answers saved, Write my brief offered");
  assert.equal(progressNote(unwritten, "brief"), "all 12 answered");
  assert.equal(stageOf(unwritten, true), "goal", "Go on without it");
  // His goal was accepted on the old cards before the brief was ever written: Write my brief is still what waits.
  const ia = { ...unwritten, goal: { ...unwritten.goal, status: "accepted" }, plan: { watchOnly: false, watchKept: false, current: { key: "c" }, decided: 0, total: 9, cards: [] } };
  assert.equal(stageOf(ia), "brief", "the 12 answers and the accepted goal carry over, and Write my brief is offered");
  assert.equal(stageOf(ia, true), "card");
  const written = { ...unwritten, brief: { text: "b", source: "ida", written: true } };
  assert.equal(stageOf(written, false, false), "read", "the brief is read first");
  assert.equal(stageOf(written, false, true), "goal");
  assert.deepEqual(goalOffer(written), { value: 3, label: "Use 3 a quarter", words: "3 quote requests a quarter", why: "About 3 times today's 1 a quarter.", set: false });
  assert.equal(targetFromReply("5 a quarter"), 5); assert.equal(targetFromReply("$250k"), 250000); assert.equal(targetFromReply("no idea"), null);
  // An accepted goal stays accepted: the chat goes straight on to the plan.
  const accepted = { ...written, goal: { ...written.goal, status: "accepted" }, plan: { watchOnly: true, watchKept: false, cards: [], current: null } };
  assert.equal(stageOf(accepted, false, false), "watch");
  assert.equal(stageOf({ ...accepted, plan: { watchOnly: true, watchKept: true, cards: [], current: null }, track: { set: false } }), "track");
  assert.equal(stageOf({ ...accepted, plan: { watchOnly: true, watchKept: true }, track: { set: true } }), "write");
  assert.equal(stageOf({ ...accepted, plan: { watchOnly: true, watchKept: true }, track: { set: true }, written: { planId: "p" } }), "done");
  assert.equal(stageOf(null), "loading"); assert.equal(stageOf({ enabled: true, locked: true, lockedWords: "x" }), "off");
  const ui = read("src/components/ida/PlanInterview.tsx");
  assert.match(ui, /onClick=\{\(\) => void s\.act\(\(a\) => writeBriefAgain\(a, piece, year\)\)\} data-action="write-brief"/, "his own press");
  // Opening the chat only READS the flow.
  const hook = ui.slice(ui.indexOf("export function usePlanInterview("), ui.indexOf("/* ── bubbles"));
  const onLoad = hook.slice(hook.indexOf("useEffect(() => {\n    setView(null)"), hook.indexOf("const act = useCallback"));
  assert.match(onLoad, /getFlow\(api, piece, year\)/);
  assert.doesNotMatch(onLoad, /writeBriefAgain|decide|writePlan|\.post\(/, "nothing is written by opening the chat");
});

test("E: easy to use: no system talk in the owner's view", () => {
  const ui = read("src/components/ida/PlanInterview.tsx");
  const lib = read("src/lib/planInterview.ts");
  for (const [name, src] of [["PlanInterview.tsx", ui], ["planInterview.ts", lib]]) {
    const shown = src.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    assert.doesNotMatch(shown, /AI usage|The math is code|Closes:|Know it by|No AI used|credits?\b/i, `${name}: no usage or system labels`);
    assert.doesNotMatch(shown, /<Usage\b|view\.usage/, `${name}: the old cards' AI usage lines are not drawn`);
  }
  // The old chat card is gone (replace means delete); the strategy page keeps its tabs.
  const flowFile = read("src/components/ida/StrategyFlow.tsx");
  assert.doesNotMatch(flowFile, /export function StrategyFlowChatCard/);
  assert.match(flowFile, /export function StrategyFlowStep/);
  // The plan page's start box says it plainly too.
  const sbp = read("src/pages/ida/StrategicBusinessPlanPage.tsx");
  assert.doesNotMatch(sbp.slice(sbp.indexOf("function StartBox(")), /AI usage:<\/b> This page calls no AI/);
});

// Growth on the same chat design (the brief: "After Digital Brand ships on the new design, turn Growth on using the same
// chat design"). Its questions and goal are LUMEN's (approved 20 Nov 2026, scope 4.2 / 4.5 / 4.6: goals worded as goals).
test("G: Growth's interview opens in its own chat, with a revenue goal", () => {
  assert.deepEqual([...CHAT_PIECES].slice(0, 2), ["arion", "spark"]);
  assert.deepEqual([...FLOW_PIECES], ["arion"], "the Growth Strategy PAGE keeps its own tabs (Gate D: nothing dropped)");
  assert.equal(FLOW_STARTER_FOR(2027, { piece: "spark", name: "Growth Strategy" }), "Let's do my Growth Strategy for 2027");
  assert.deepEqual(strategyStarterOf("Let's do my Growth Strategy for 2027"), { piece: "spark", year: 2027 });
  assert.deepEqual(strategyStarterOf("Let's do my Operations Strategy for 2027"), { piece: "oliver", year: 2027 }, "open since 22 Nov 2026 (test/plan-interview-ops-fin)");
  assert.equal(strategyChatTitle(2027, "Growth Strategy"), "2027 plan: Growth");
  const chats = [{ id: "a", title: "2027 plan: Digital Brand", strategy: { piece: "arion", year: 2027 } }, { id: "g", title: "Let's do my Growth Strategy for 2027" }];
  assert.equal(findStrategyChat(chats, { piece: "spark", year: 2027 }, "Growth Strategy").id, "g");
  // The goal is revenue, worded as a goal; IDA's suggestion comes from the business's own invoices.
  const g = flow({ piece: "spark", name: "Growth Strategy", discover: DONE, brief: { text: "b", source: "ida", written: true },
    goal: { status: "open", headline: "Your revenue goal for 2027: set your goal", needsTarget: true, target: null, ask: "What's your revenue goal for 2027, in dollars?", entry: { value: 120000, prefix: "$", min: 1 }, suggested: { value: 120000, words: "$120,000", why: "About a fifth above the $100,000 your paid invoices show for the last 12 months." }, inputs: [], paths: [] }, assess: { oneLine: "x", tiles: [] } });
  assert.deepEqual(goalOffer(g), { value: 120000, label: "Use $120,000", words: "$120,000", why: "About a fifth above the $100,000 your paid invoices show for the last 12 months.", set: false });
  const said = { ...g, goal: { ...g.goal, needsTarget: false, target: { goalCents: 25000000, source: "you_said" }, headline: "Your revenue goal for 2027: $250,000", entry: { value: 250000, prefix: "$", min: 1 }, suggested: null } };
  assert.deepEqual(goalOffer(said), { value: 250000, label: "Use $250,000", words: "Your revenue goal for 2027: $250,000", why: null, set: true });
  assert.equal(targetFromReply("$300k"), 300000);
  assert.equal(progressNote(flow({ piece: "spark", name: "Growth Strategy" }), "question"), "question 2 of 12");
  assert.deepEqual(docsToCome(flow({ piece: "spark", name: "Growth Strategy" })), ["Your brief shows here after question 12.", "Your 2027 Growth plan shows here once the plan cards are decided."]);
  const ui = read("src/components/ida/PlanInterview.tsx");
  assert.match(ui, /v\.path && FLOW_PIECES\.includes\(piece\) &&/, "Open the full view only where the page has the five steps");
});
