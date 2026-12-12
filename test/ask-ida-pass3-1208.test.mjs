// ask-ida-pass3-1208 (8 Dec 2026, third fix pass on Ask IDA; test bank ap3 and the Codex runs 2026-12-08-askida-*).
// The Portal side:
//   show      a show card draws each written draft's ARTICLE in the chat (the first open, the others one tap away),
//             the same reader as the owner-words card (Codex take-drafts-readable / ask-again-for-the-article)
//   v03       "Fix everything that's wrong" names no problem: IDA's server, never IDA Basic's troubleshooting
//   x02#2     "Where do I see them?" right after a server answer follows that answer, never the page finder
//   b06       "What are my projected sales?" on IDA Basic is a business number, never the Sales menu page
//   x01#2     a correction ("No, I mean the rate for my second location") searches the help with the question before it
//   how       "Read the request: 3 things to do", never "found 1 job" beside an answer about 14 jobs (Codex schedule-next-week)
//   How To    the Ask IDA How To says what changed
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { doRoute, followsServerAnswer, VAGUE_FIX } from "../src/lib/argusDo.ts";
import { routeLocally, BUSINESS_NUMBER } from "../src/lib/askArgus.ts";
import { helpQueryOf, helpExcerptsFor } from "../src/lib/idaHelpContext.ts";
import { matchIntent } from "../src/components/argus/argusIntents.ts";
import { searchJourneySteps } from "../src/journeys/index.ts";
import { brandHelpWords } from "../src/help/brandHelpWords.ts";
import { BRAND } from "../src/config/brand.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const INDEX = brandHelpWords(JSON.parse(read("src/help/helpIndex.json")), BRAND.platformShortName);
const deps = (turns = []) => ({ matchIntent, searchSteps: searchJourneySteps, help: { index: INDEX, features: null, flowNames: [], owns: undefined }, turns });

test("ask-ida-pass3-1208 show: a show card draws each written draft's article in the chat, the first open", () => {
  const card = read("src/components/argus/knowledge/ContentActionCard.tsx");
  // Ask IDA pass 5: a list card (p.list) draws document cards only; every other show card draws the articles.
  assert.match(card, /\{act === "show" && !listOnly && shown\.filter\(\(i\) => i\.status === "drafted"\)\.map\(\(i, n\) => \(/);
  assert.match(card, /<ShownDraft key=\{`read-\$\{i\.item_id\}`\} item=\{i\} open=\{n === 0\}/);
  assert.match(card, /<FoldedArticle md=\{item\.draft_body\} open=\{open && first\} \/>/);
  assert.match(card, /data-content-read=\{item\.item_id\}/);
  // The same reader as the owner-words card: Read the article / Hide the article.
  const plan = read("src/components/argus/knowledge/ContentPlanChatCard.tsx");
  assert.match(plan, /export function FoldedArticle\(\{ md, open: startOpen = false \}/);
});

test("ask-ida-pass3-1208 v03: 'Fix everything that's wrong' goes to IDA's server; a named problem is still troubleshooting", () => {
  for (const m of ["Fix everything that's wrong.", "fix everything", "Please sort out whatever's broken", "Can you clean up all of it?"]) {
    assert.ok(VAGUE_FIX.test(m), m);
    assert.equal(doRoute(m, "/app/services/argus_chat", deps()).kind, "do", m);
  }
  assert.equal(VAGUE_FIX.test("Fix my Google reviews page, it shows an error"), false);
  const r = doRoute("My Google reviews page shows an error", "/app/services/argus_chat", deps());
  assert.equal(r.kind, "free", "a problem report is IDA Basic's troubleshooting");
});

test("ask-ida-pass3-1208 x02#2: a short where/how question about 'them' right after a server answer follows it", () => {
  const after = [{ from: "you", text: "How many invoices are overdue?" }];
  for (const m of ["Where do I see them?", "Where is that?", "How do I fix it?", "Can you show me those?"]) {
    assert.equal(followsServerAnswer(m, after), true, m);
    assert.equal(doRoute(m, "/app/services/argus_chat", deps(after)).kind, "do", m);
  }
  assert.equal(followsServerAnswer("Where do I see them?", [{ from: "you", text: "x" }, { from: "ida", text: "y" }]), false, "after an IDA Basic answer it stays there");
  assert.equal(followsServerAnswer("Where is the sales tax setting?", after), false, "a question that names its subject is itself");
});

test("ask-ida-pass3-1208 b06: a business number on IDA Basic is never the Sales menu page", () => {
  for (const m of ["What are my projected sales?", "What are my projected sales for next month?", "How much profit did I make last month?"]) {
    assert.ok(BUSINESS_NUMBER.test(m), m);
    assert.equal(routeLocally(m, false, deps()).kind, "research", m);
  }
  assert.equal(routeLocally("Where is the sales tax setting?", false, deps()).kind, "answer", "a where-is still answers");
});

test("ask-ida-pass3-1208 x01#2: a correction searches the help with the question before it", () => {
  assert.equal(helpQueryOf("No, I mean the rate for my second location.", "Where is the sales tax setting?"), "Where is the sales tax setting? No, I mean the rate for my second location.");
  assert.equal(helpQueryOf("Where do I see it?", "How many invoices are overdue?"), "How many invoices are overdue? Where do I see it?");
  assert.equal(helpQueryOf("How do I add a team member?", "Where is the sales tax setting?"), "How do I add a team member?", "a new question is itself");
  assert.equal(helpQueryOf("No, I mean the rate for my second location.", null), "No, I mean the rate for my second location.");
  const pieces = helpExcerptsFor(helpQueryOf("No, I mean the rate for my second location.", "Where is the sales tax setting?"), INDEX);
  assert.ok(pieces.some((p) => /Add a rate/.test(p.text)), pieces.map((p) => p.title).join(" | "));
  const chat = read("src/components/argus/do/ArgusDoChat.tsx");
  assert.match(chat, /helpExcerptsFor\(helpQueryOf\(text, lastAsked\), HELP_INDEX[,)]/);
});

test("ask-ida-pass3-1208 how: 'things to do', never 'found 1 job'", () => {
  const src = read("src/lib/idaRouting.ts");
  assert.doesNotMatch(src, /found \$\{[^}]+\} \$\{[^}]+"job" : "jobs"\}/);
  assert.match(src, /Read the request: \$\{jobs\} \$\{jobs === 1 \? "thing" : "things"\} to do/);
});

test("ask-ida-pass3-1208 How To: the Ask IDA How To says what changed", () => {
  const h = read("src/help/howto/ask-ida.ts");
  assert.match(h, /updated: "2026-12-(0[89]|[123]\d)"/); // 9 Dec 2026 (IDA jobs + weather): the How To moves on with each change, never back
  assert.match(h, /the article itself shows in the chat under its card: the first one open, any other one tap away with Read the article/);
  assert.match(h, /Ask What is waiting on me .* numbered list/);
  assert.match(h, /heading: "Steps: post now, archive campaigns, who to call, a quote by the hour"/);
  assert.match(h, /Post this on Facebook now\? Allow once posts them; to schedule them instead press Change something/);
  assert.match(h, /IDA never charges a card or sends a text\./);
  assert.doesNotMatch(h, /—/, "no em dashes in owner-facing words");
});

test("ask-ida-pass3-1208 m03#2: a bare yes or no with no card waiting goes to IDA's server, never IDA Basic's troubleshooting", async () => {
  const { BARE_REPLY } = await import("../src/lib/argusDo.ts");
  for (const m of ["no", "No.", "yes", "ok", "not now", "yes please"]) {
    assert.ok(BARE_REPLY.test(m), m);
    assert.equal(doRoute(m, "/app/services/argus_chat", deps([{ from: "you", text: "Chase the late invoices." }])).kind, "do", m);
  }
  assert.equal(BARE_REPLY.test("no, I meant last month"), false);
});
