// D-ASK-IDA-OWED-ANSWERS-HOWTO (14 Dec 2026, found on UAT, Prairie Edge, IDA Ultra, IDA_TIERS on), the Portal half:
//   "Which customers owe me the most money and what should I do about it this week?" -> the Who to chase How To, no names
//   "Who owes me money?"                                -> today's list ("11 invoices are past due ($2,385)"), no names
//   "How do I add a new customer?"                      -> a needless "... or read your Growth scorecard?" first
// The Portal's in-browser IDA Basic answered; LUMEN was never called. Brandon's design: IDA Basic answers from the
// business's own data and the How Tos, no outside model; IDA Advanced / Ultra send data and do questions to IDA's do path
// (LUMEN, whose owed reader names the customers); a How To only for "how do I"; canned cards only when they fit.
//
//   1. owedAskOf reads every wording of money owed TO the business, and none of the look-alikes
//   2. IDA Basic: those questions are the owed reader (never today's list, never the How To)
//   3. the owed reader: named customers, amounts, the part past due, as the question asked, and the next step
//   4. IDA Advanced / Ultra: those questions go to the do path, also right after an IDA Basic answer
//   5. a clear word match is answered, never "Do you mean ... or read your Growth scorecard?"
//   6. the panel: a chat that started on the free path is a work chat where IDA does work (as the full page)
//
// Run: node --import ./scripts/test-ts-loader.mjs --test --test-force-exit test/ask-ida-owed-answers-1214.test.mjs
//
// MUTATION CHECKS (run by hand when this was written, each went red, then restored):
//   - engine.ts TODAY given its old owed words back ("who owes (me|us)", "what am i owed")           -> 1 red
//     ...and route.ts's `if (owedAskOf(t)) return { kind: "data", intent: "owed" ... }` removed too  -> 1 and 2 red
//     (that line alone removed stays green: the owed data reader still answers once TODAY lets go; it keeps owed first
//     if TODAY ever takes owed words again)
//   - argusDo.ts doRoute: the `if (owedAskOf(t)) return { kind: "do" }` line removed               -> 4 red
//   - AskArgusPanel.tsx: `|| !chat.context` taken out of doChat                                       -> 6 red
//   - askArgusData.ts owedAnswer: the per-customer past-due words dropped                             -> 3 red
// and in this file: the clear-job rule switched off (setDecide clearJob 0) brings the Growth scorecard choice back (5).
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { owedAskOf } from "../src/lib/owedAsk.ts";
import { dataIntentOf, answerData, owedNextStep } from "../src/lib/askArgusData.ts";
import { basicRoute } from "../src/lib/idaBasic/route.ts";
import { idaBasic, intentOf, setDecide, TODAY } from "../src/lib/idaBasic/engine.ts";
import { routeBubble } from "../src/lib/askArgusBubble.ts";
import { doRoute } from "../src/lib/argusDo.ts";

const INDEX = JSON.parse(readFileSync(new URL("../src/help/helpIndex.json", import.meta.url), "utf8"));
const DEPS = { index: INDEX, features: null, flowNames: [], business: "Prairie Edge" };
const bubbleDeps = (turns = []) => ({ matchIntent: () => ({ intent: null, score: 0 }), searchSteps: () => [], help: { index: INDEX, features: null, flowNames: [] }, turns });
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

const UAT_MOST = "Which customers owe me the most money and what should I do about it this week?";
const UAT_WHO = "Who owes me money?";
const UAT_ADD = "How do I add a new customer?";

// Money owed TO the business, in the owner's words (the test bank's own and the ones the UAT pass asked).
const OWED = [
  UAT_MOST, UAT_WHO, "who owes me money", "Who owes us?", "who still owes me", "What am I owed?", "how much am I owed", "how much are we still owed",
  "What's overdue?", "whats late", "what is past due", "unpaid invoices", "show me overdue invoices", "any unpaid invoices?", "my outstanding invoices",
  "which customers owe me the most", "which customer owes me the most money", "who owes me the most money?", "top 3 customers who owe me",
  "who hasn't paid me yet?", "who hasn't paid", "which clients are behind on their payments?", "who is late paying me?", "who should I chase this week?",
  "who do I need to chase?", "what's my accounts receivable?", "show me my receivables", "who are my late payers", "how much money is outstanding?",
  "which customers are past due?", "ok so who owes me money", "Who owes me? What should I do about it?", "what's still owed to me",
  "How much does Avery Rasmussen owe me?", "which invoices are overdue and what should I do", "who's in arrears",
];
// Look-alikes that are NOT a look-up of who owes the business.
const NOT_OWED = [
  UAT_ADD, "how do I see who owes me", "where do I see who owes me the most money", "how do I send a payment reminder", "how do I chase an overdue invoice",
  "send reminders to everyone who owes me", "chase my late invoices", "remind Avery about the overdue invoice", "can you chase the late ones",
  "show only customers with overdue invoices", "who owes me money report", "ask who owes me money", "how much do I owe my crew this week",
  "what do I owe my suppliers", "do I owe sales tax", "track what i owe vendors", "which bills are overdue", "invoice still shows unpaid but they paid",
  "what does overdue mean on my invoices", "subscription says past due", "what should I work on today", "what campaigns are scheduled",
  "who owes me money and also plan my social posts", "what does customers owe you mean on the oliver dashboard",
];

describe("1. owedAskOf: every wording of money owed to the business, none of the look-alikes", () => {
  test("the owner's wordings are owed questions", () => {
    for (const q of OWED) assert.ok(owedAskOf(q), q);
  });
  test("how-do-I, where-is, work on it, money the business owes and other subjects are not", () => {
    for (const q of NOT_OWED) assert.equal(owedAskOf(q), null, q);
  });
  test("how the owner wants the list: what to do, the late ones only, biggest or oldest, top N, one customer, invoices", () => {
    assert.deepEqual(owedAskOf(UAT_MOST), { sort: "amount", limit: null, action: true, pastDueOnly: false, kind: "customer", name: null });
    assert.deepEqual(owedAskOf(UAT_WHO), { sort: null, limit: null, action: false, pastDueOnly: false, kind: "customer", name: null });
    assert.equal(owedAskOf("who should I chase this week?").action, true);
    assert.equal(owedAskOf("who should I chase this week?").pastDueOnly, true);
    assert.equal(owedAskOf("who has been late the longest?")?.sort ?? owedAskOf("which customers are the most days overdue?").sort, "days");
    assert.equal(owedAskOf("top 3 customers who owe me").limit, 3);
    assert.equal(owedAskOf("How much does Avery Rasmussen owe me?").name, "Avery Rasmussen");
    assert.equal(owedAskOf("show me overdue invoices").kind, "invoice");
    assert.equal(owedAskOf("What's overdue?").pastDueOnly, true);
  });
  test("the data reader names it owed, never today's list; TODAY no longer holds money owed", () => {
    for (const q of OWED) {
      assert.equal(dataIntentOf(q)?.intent, "owed", q);
      assert.ok(!TODAY.test(q), `${q}: still read as today's list`);
      assert.equal(intentOf(q).intent, "data", q);
    }
    for (const q of ["what should I work on today", "what needs my attention", "plan my day", "where do I start"]) assert.ok(TODAY.test(q), q);
  });
});

describe("2. IDA Basic: an owed question is the owed reader, never today's list or the How To", () => {
  test("the three UAT questions", () => {
    assert.deepEqual(basicRoute(UAT_MOST, [], DEPS), { kind: "data", intent: "owed", asked: UAT_MOST });
    assert.deepEqual(basicRoute(UAT_WHO, [], DEPS), { kind: "data", intent: "owed", asked: UAT_WHO });
    const add = basicRoute(UAT_ADD, [], DEPS);
    assert.equal(add.kind, "answer");
    assert.equal(add.result.kind, "answer");
    assert.equal(add.result.doc.id, "oliver-basics#steps-add-or-fix-a-customer-and-their-service-addresses");
    assert.doesNotMatch(add.message.text, /Growth scorecard|Do you mean/);
  });
  test("every wording, through the bubble's routing too (IDA Basic's own door)", () => {
    for (const q of OWED) {
      assert.equal(basicRoute(q, [], DEPS).kind === "data" && basicRoute(q, [], DEPS).intent, "owed", q);
      const b = routeBubble(q, "/app/overview", bubbleDeps());
      assert.equal(b.kind === "data" && b.intent, "owed", `${q}: bubble ${b.kind} ${b.intent || b.message?.text?.slice(0, 60)}`);
    }
  });
  test("an owed question after an IDA Basic How To is still the owed reader", () => {
    const turns = [{ from: "you", text: UAT_ADD }, { from: "ida", text: "Add or fix a customer ...", basic: { objects: ["contact"], action: "add", section: "oliver-basics#steps-add-or-fix-a-customer-and-their-service-addresses" } }];
    assert.equal(basicRoute(UAT_WHO, turns, DEPS).intent, "owed");
  });
  test("a how-do-I about chasing stays the How To", () => {
    const r = basicRoute("how do I send a payment reminder", [], DEPS);
    assert.equal(r.kind, "answer");
  });
});

// GET /invoices/owed as OLIVER answers it (lib/owedInvoices.js owedByCustomer): one row per customer.
const OWED_BODY = { data: {
  owed: 5436.39, overdue: 2385, invoice_count: 9,
  customers: [
    { label: "Marlowe Marsh", owed: 1032.55, overdue: 0, late_count: 0, oldest_days_late: 0, invoice_count: 1 },
    { label: "Northgate Property Group (Quinn Ortega)", owed: 2691.05, overdue: 1500, late_count: 2, oldest_days_late: 34, invoice_count: 3 },
    { label: "Meadowlark Dental (Avery Rasmussen)", owed: 1712.79, overdue: 885, late_count: 1, oldest_days_late: 61, invoice_count: 4 },
    { label: "Small Co", owed: 0, overdue: 0, invoice_count: 1 },
  ],
  invoices: [
    { invoice_number: "INV-1001", balance_due: 900, is_late: true, days_late: 34, customer_label: "Northgate Property Group (Quinn Ortega)" },
    { invoice_number: "INV-1002", balance_due: 600, is_late: true, days_late: 12, customer_label: "Northgate Property Group (Quinn Ortega)" },
    { invoice_number: "INV-0990", balance_due: 885, is_late: true, days_late: 61, customer_label: "Meadowlark Dental (Avery Rasmussen)" },
    { invoice_number: "INV-1010", balance_due: 1032.55, is_late: false, days_late: 0, customer_label: "Marlowe Marsh" },
  ],
} };
const src = (body = OWED_BODY, got = []) => ({ features: null, products: null, lumenGet: async () => null, oliverGet: async (p) => { got.push(p); return body; } });

describe("3. the owed reader: named customers, amounts, the part past due, and the next step", () => {
  test("UAT: which customers owe the most and what to do this week", async () => {
    const got = [];
    const a = await answerData("owed", UAT_MOST, src(OWED_BODY, got), INDEX);
    assert.deepEqual(got, ["/invoices/owed"], "one read, OLIVER's own list, no model");
    const lines = a.text.split("\n");
    assert.equal(lines[0], "4 customers owe you $5,436.39 on 9 open invoices ($2,385.00 of it past due).");
    assert.deepEqual(lines.slice(1, 4), [
      "- Northgate Property Group (Quinn Ortega): $2,691.05, $1,500.00 past due (34 days late)",
      "- Meadowlark Dental (Avery Rasmussen): $1,712.79, $885.00 past due (61 days late)",
      "- Marlowe Marsh: $1,032.55",
    ]);
    assert.match(a.text, /\nWhat to do this week: send a payment reminder to the 2 customers past due, starting with Northgate Property Group \(Quinn Ortega\) \(\$1,500\.00 past due, 34 days late\)\. Open Invoicing & Administration → Billing → Invoices and click Who to chase, click the customer and press Send a reminder/);
    assert.ok(a.pages.length >= 1, "the Invoices card");
    assert.doesNotMatch(a.text, /today, most pressing first|invoices are past due \(\$/, "never today's list");
  });
  test("Who owes me money: the names and amounts, with the next step", async () => {
    const a = await answerData("owed", UAT_WHO, src(), INDEX);
    assert.match(a.text, /^4 customers owe you \$5,436\.39/);
    assert.match(a.text, /- Northgate Property Group \(Quinn Ortega\): \$2,691\.05, \$1,500\.00 past due/);
    assert.match(a.text, /\nNext step: send a payment reminder to the 2 customers past due, starting with Northgate/);
  });
  test("as the question asked: the late ones only, the oldest first, top N, one customer, the invoices", async () => {
    const late = (await answerData("owed", "who should I chase this week?", src(), INDEX)).text;
    assert.doesNotMatch(late, /Marlowe Marsh/, "only the late ones");
    assert.match(late, /- Northgate[^\n]*\n- Meadowlark/, "the most money past due first");
    const oldest = (await answerData("owed", "which customers are the most days overdue?", src(), INDEX)).text;
    assert.match(oldest, /- Meadowlark[^\n]*61 days late\)\n- Northgate/);
    const top1 = (await answerData("owed", "top 1 customer who owes me", src(), INDEX)).text;
    assert.equal(top1.split("\n").filter((l) => l.startsWith("- ")).length, 1);
    const one = (await answerData("owed", "How much does Avery Rasmussen owe me?", src(), INDEX)).text;
    assert.match(one, /^Meadowlark Dental \(Avery Rasmussen\) owes you \$1,712\.79 on 4 open invoices, \$885\.00 past due \(61 days late\)\.\nNext step: /);
    const nobody = (await answerData("owed", "How much does Jordan Pike owe me?", src(), INDEX)).text;
    assert.match(nobody, /^Jordan Pike doesn't owe you anything right now/);
    const inv = (await answerData("owed", "show me overdue invoices", src(), INDEX)).text;
    assert.match(inv, /- Invoice INV-0990, Meadowlark Dental \(Avery Rasmussen\): \$885\.00, 61 days late/);
    assert.doesNotMatch(inv, /INV-1010/, "the late ones only");
  });
  test("nothing open, nothing late: said plainly", async () => {
    assert.equal((await answerData("owed", UAT_WHO, src({ data: { owed: 0, overdue: 0, invoice_count: 0, customers: [] } }), INDEX)).text, "Nobody owes you anything right now: no invoice is open.");
    const calm = { data: { owed: 400, overdue: 0, invoice_count: 1, customers: [{ label: "Marlowe Marsh", owed: 400, overdue: 0, invoice_count: 1 }] } };
    const asked = (await answerData("owed", UAT_MOST, src(calm), INDEX)).text;
    assert.match(asked, /\nWhat to do this week: nothing is past due yet, so there is nobody to chase\./);
    const plain = (await answerData("owed", UAT_WHO, src(calm), INDEX)).text;
    assert.doesNotMatch(plain, /Next step|What to do/, "no step when nothing is late and none was asked for");
  });
  test("owedNextStep: from the rows; a total past due with no per-customer split still points at the Late filter", () => {
    assert.equal(owedNextStep([], 0, false), null);
    assert.match(owedNextStep([{ label: "A", owed: 10 }], 10, false), /^Next step: send a payment reminder to the customers past due \(the Late filter on Who to chase shows them\)/);
  });
});

describe("4. IDA Advanced / Ultra: owed questions go to the do path (LUMEN's owed reader), never the in-browser answer", () => {
  test("every wording, on a new chat", () => {
    for (const q of OWED) assert.deepEqual(doRoute(q, "/app/overview", bubbleDeps()), { kind: "do" }, q);
  });
  test("also right after an IDA Basic How To in the same chat", () => {
    const turns = [{ from: "you", text: UAT_ADD }, { from: "ida", text: "Add or fix a customer ...", basic: { objects: ["contact"], action: "add", section: "oliver-basics#steps-add-or-fix-a-customer-and-their-service-addresses" } }];
    for (const q of [UAT_MOST, UAT_WHO, "What am I owed?", "unpaid invoices"]) assert.deepEqual(doRoute(q, "/app/overview", bubbleDeps(turns)), { kind: "do" }, q);
  });
  test("other data questions go to the do path too; a how-do-I stays the How To, with no needless choice", () => {
    for (const q of ["what should I work on today", "who should I call today", "how did my business do last month"]) assert.deepEqual(doRoute(q, "/app/overview", bubbleDeps()), { kind: "do" }, q);
    const add = doRoute(UAT_ADD, "/app/overview", bubbleDeps());
    assert.equal(add.kind, "free");
    assert.match(add.route.message.text, /^Add or fix a customer/);
    assert.equal(add.route.message.suggestions, undefined, "no Do you mean buttons");
  });
});

describe("5. a clear word match is answered, never a needless \"Do you mean\"", () => {
  const A = "oliver-basics#steps-add-or-fix-a-customer-and-their-service-addresses";
  const G = "growth-scorecard#steps";
  // The meaning model's nearness as LUMEN can answer it (the Growth scorecard's "new customers" near the question): each
  // of these gave "Do you mean add or fix a customer, and their service addresses, or read your Growth scorecard?".
  const MAPS = [{ [G]: 0.8, [A]: 0.6 }, { [A]: 0.45, [G]: 0.45 }];
  const ASKS = [UAT_ADD, "how do i add a customer"];
  test("the add-a-customer steps, with or without the meaning model", () => {
    for (const m of [null, ...MAPS]) for (const q of ASKS) {
      const r = idaBasic(q, [], { meaning: m ? new Map(Object.entries(m)) : null });
      assert.equal(r.kind, "answer", `${q} ${JSON.stringify(m)}: ${r.text}`);
      assert.equal(r.doc.id, A, `${q} ${JSON.stringify(m)}`);
    }
  });
  test("two sections that both name the job still ask (the rule only drops a choice that names no such job)", () => {
    const r = idaBasic("how do I add a second location", [], { meaning: null, here: null });
    assert.ok(r.kind === "answer" || r.kind === "choose");
    const s = read("src/lib/idaBasic/engine.ts");
    assert.match(s, /const clearJob = !!\(D\.clearJob && T\.meaning > 0 && o\.meaning && o\.meaning\.size && asked && second && actsMatch\(top\) && objMatch\(top\) && !second\.doc\.actions\.length && !pageRunnerUp\);/);
  });
  test("MUTATION: with the clear-job rule off, the UAT Growth scorecard choice comes back", () => {
    try {
      setDecide({ clearJob: 0 });
      for (const m of MAPS) {
        const r = idaBasic(UAT_ADD, [], { meaning: new Map(Object.entries(m)) });
        assert.equal(r.kind, "choose", JSON.stringify(m));
        assert.match(r.text, /^Do you mean add or fix a customer, and their service addresses, or read your Growth scorecard\?$/);
      }
    } finally {
      setDecide(null);
    }
  });
});

describe("6. the panel: where IDA does work, a chat that started on the free path is a work chat (as the full page)", () => {
  test("AskArgusPanel and AskArgusPage decide a work chat the same way", () => {
    const panel = read("src/components/argus/AskArgusPanel.tsx");
    const page = read("src/pages/argus/AskArgusPage.tsx");
    assert.match(panel, /const doChat = doOn && \(!chat \|\| isDoChat\(chat\) \|\| !chat\.context\);/);
    assert.match(page, /const doChat = doOn && \(!chat \|\| isDoChat\(chat\) \|\| !chat\.context\);/);
    assert.doesNotMatch(panel, /const doChat = doOn && \(!chat \|\| isDoChat\(chat\)\);/, "the 14 Dec UAT rule: a free chat stayed free on Ultra");
  });
});
