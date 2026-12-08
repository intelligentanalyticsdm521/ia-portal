// ask-ida-pass2-1208 (8 Dec 2026, Ask IDA second pass; test bank ASKIDA_TESTBANK_2026-12-08, Codex 2026-12-08-askida-general-before).
//   B1  a correction goes to IDA's server with the question before it (never IDA Basic's canned troubleshooting),
//       unless IDA Basic's last answer was troubleshooting
//   B2  a where/how question about the business goes to IDA; one that names a page or setting stays free
//   B12 the turns IDA Basic answered in the browser since the last server answer ride with the next turn
//   B17 "who owes me money" on the free path is the number (Invoices > Who to chase), never a How To
//   Codex "I'm stuck" asks in the chat first, the ticket is the second choice; the rules column says an Always's limit;
//         Panel docks the open chat (the side panel opens with its list folded)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { doRoute, basicTurnsSince, businessWhereAsk, followsServerAnswer, CORRECTION, STUCK_ASK, STUCK_TICKET } from "../src/lib/argusDo.ts";
import { dataIntentOf, answerData } from "../src/lib/askArgusData.ts";
import { rulesFollowed } from "../src/lib/idaWork.ts";
import { dockOpenChat, takeDockChat } from "../src/lib/askIda.ts";

const INDEX = JSON.parse(readFileSync(new URL("../src/help/helpIndex.json", import.meta.url), "utf8"));
const deps = (turns = []) => ({ matchIntent: () => ({ intent: null, score: 0 }), searchSteps: () => [], help: { index: INDEX, features: null, flowNames: [] }, turns });

test("B1: corrections go to IDA with the question before them", () => {
  const turns = [{ from: "you", text: "How much did I invoice this month?" }, { from: "ida", text: "$45.00 this month.", basic: null }];
  for (const q of ["No, I meant last month, not this month", "That doesn't look right", "Scratch that, I meant the Smith job", "No I meant last week", "That's wrong", "I meant the other one"]) {
    assert.ok(CORRECTION.test(q), q);
    assert.deepEqual(doRoute(q, "/app/overview", deps(turns)), { kind: "do" }, q);
  }
  for (const q of ["no", "Now show me December", "Not sure where to start"]) assert.equal(CORRECTION.test(q), false, q);
});

test("B1 (bank k02, m05): 'Not Avery, the other one' is a correction; a follow-up to the server's answer goes back to it", () => {
  const afterServer = [{ from: "you", text: "Who owes me money?" }];
  assert.deepEqual(doRoute("Not Avery, the other one with the big invoice.", "/app/overview", deps(afterServer)), { kind: "do" });
  assert.deepEqual(doRoute("How does that compare to the month before?", "/app/overview", deps([{ from: "you", text: "How much did I invoice this month?" }])), { kind: "do" });
  assert.equal(followsServerAnswer("How does that compare to the month before?", [{ from: "you", text: "q" }, { from: "ida", text: "a", basic: null }]), false, "after IDA Basic's own answer it stays IDA Basic's");
});

test("B1: after IDA Basic's troubleshooting, 'that didn't work' stays IDA Basic's next step", () => {
  const turns = [{ from: "you", text: "my invoices are not sending" }, { from: "ida", text: "Try this first ...", basic: { trouble: { area: "invoices", step: 1, of: 3 } } }];
  assert.equal(doRoute("that didn't work", "/app/overview", deps(turns)).kind, "free");
});

test("B2: a where/how question about the business is IDA's; one naming a page or setting stays free", () => {
  for (const q of ["Where are my leads coming from?", "Where is my money going?", "How are my sales doing this month?"]) {
    assert.equal(businessWhereAsk(q), true, q);
    assert.deepEqual(doRoute(q, "/app/overview", deps()), { kind: "do" }, q);
  }
  for (const q of ["Where do I find my leads?", "Where is the invoice logo setting?", "How do I change my invoice template?"]) assert.equal(businessWhereAsk(q), false, q);
});

test("Codex im-stuck: I'm stuck asks what is wrong here; the ticket is a button; a question after it is routed as itself", () => {
  const r = doRoute("I'm stuck", "/app/overview", deps());
  assert.deepEqual(r, { kind: "free", route: { kind: "answer", message: { text: STUCK_ASK, suggestions: [STUCK_TICKET] } } });
  assert.match(STUCK_ASK, /^What are you stuck on\?/);
  assert.deepEqual(doRoute(STUCK_TICKET, "/app/overview", deps()), { kind: "free", route: { kind: "ticket" } });
  assert.deepEqual(doRoute("I'm stuck, where is my money going?", "/app/overview", deps()), { kind: "do" });
});

test("B12: IDA Basic's turns since the last server answer, newest last, marked basic", () => {
  const entries = [
    { from: "you", text: "old question" }, { from: "argus", parts: [] },
    { from: "you", text: "how do I change my logo" }, { from: "help", message: { text: "Settings > OLIVER > Business Setup > Logo." } },
  ];
  assert.deepEqual(basicTurnsSince(entries), [
    { from: "you", text: "how do I change my logo", basic: true },
    { from: "ida", text: "Settings > OLIVER > Business Setup > Logo.", basic: true },
  ]);
  assert.deepEqual(basicTurnsSince([{ from: "you", text: "a" }, { from: "argus", parts: [] }]), []);
});

test("B17: who owes me money is the owed number on the free path, biggest customers first, never a How To", async () => {
  assert.equal(dataIntentOf("Who owes me money?")?.intent, "owed");
  assert.equal(dataIntentOf("show me unpaid invoices")?.intent, "owed");
  assert.equal(dataIntentOf("show only customers with overdue invoices"), null, "a how-to about the list is not the number");
  const got = [];
  const src = { features: null, products: null, lumenGet: async () => null, oliverGet: async (p) => { got.push(p); return { data: { owed: 5436.39, overdue: 3494.34, invoice_count: 5, customers: [
    { label: "Marlowe Marsh", owed: 1032.55 }, { label: "Northgate Property Group (Quinn Ortega)", owed: 2691.05 }, { label: "Meadowlark Dental (Avery Rasmussen)", owed: 1712.79 }, { label: "Small Co", owed: 0.0 },
  ] } }; } };
  const a = await answerData("owed", "Who owes me money?", src, INDEX);
  assert.deepEqual(got, ["/invoices/owed"]);
  const lines = a.text.split("\n");
  assert.equal(lines[0], "4 customers owe you $5,436.39 on 5 open invoices ($3,494.34 of it past due).");
  assert.deepEqual(lines.slice(1, 4), ["- Northgate Property Group (Quinn Ortega): $2,691.05", "- Meadowlark Dental (Avery Rasmussen): $1,712.79", "- Marlowe Marsh: $1,032.55"]);
});

test("Codex chase-late-invoices: an Always with a limit says the limit in Rules IDA followed", () => {
  const [line] = rulesFollowed(["send.invoice_reminder"], [{ kind: "send.invoice_reminder", label: "Send payment reminders", mode: "always", limit: { maxPerDay: 10 }, setBy: null, setAt: null, default: true }]);
  assert.equal(line.words, "Send payment reminders: Always, up to 10 a day");
});

test("Codex follow-up-correction: Panel docks the open chat once (the panel folds its list so the chat shows)", () => {
  assert.equal(takeDockChat(), false);
  dockOpenChat();
  assert.equal(takeDockChat(), true);
  assert.equal(takeDockChat(), false, "read once");
  const page = readFileSync(new URL("../src/pages/argus/AskArgusPage.tsx", import.meta.url), "utf8");
  assert.match(page, /const shrink = \(\) => \{ dockOpenChat\(\); chatSize\.set\("panel"\); navigate\(pageBeforeChat\(\)\); \};/);
  const panel = readFileSync(new URL("../src/components/argus/AskArgusPanel.tsx", import.meta.url), "utf8");
  assert.match(panel, /if \(size === "panel" && takeDockChat\(\)\) setListHidden\(true\);/);
});
