// test/ask-ida-panel-path.test.mjs - the question bank graded on the path the Ask IDA panel really takes
// (D-ASK-IDA-PANEL-MISSES-QUESTIONS-THE-BANK-PASSES, stage-1 pre-walk 27 Nov 2026, :5173 Summit Lawn, Invoicing &
// Administration > Dashboard > Ask IDA: 3 of 10 questions wrong while the bank check passed all three).
//
// test/ida-basic-checker.test.mjs grades lib/idaBasic/route.ts basicRoute: IDA Basic alone. The panel (ArgusDoChat send)
// asks lib/argusDo.ts doRoute FIRST. On a business IDA works for (IDA Advanced/Ultra, Summit), doRoute sends every
// question that does not start like "how do I" / "where is" (FREE_HELP) to IDA's AI (POST /argus/do); the AI answers
// from the help pieces that go with it (lib/idaHelpContext.ts helpExcerptsFor). Until this fix those pieces came from
// the older help-index word search, not IDA Basic's engine: "someone booked online where do i see it" carried NO piece
// and the AI said "I don't have the steps"; "change the billing date on a subscription" carried Plan & Pricing.
// Measured on the bank before the fix: 3,646 of 4,892 section questions go to the AI on this path, and only 657 of them
// carried their own section; 2,350 that IDA Basic answers right went without it.
//
// The front door itself (which questions go to the AI) is the held IDA chat redesign (D-IDA-RULES-FRONT-DOOR); this file
// does not change it, it grades what the panel does with it. Pure: no outside service, no LUMEN.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { doRoute } from "../src/lib/argusDo.ts";
import { helpExcerptsFor, HELP_EXCERPTS_MAX, HELP_EXCERPT_CHARS } from "../src/lib/idaHelpContext.ts";
import { grade, INDEX } from "../scripts/ida-basic-eval.mjs";
import { loadBank, equivalents } from "../scripts/train-ida-basic.mjs";
import { buildCorpus } from "../src/lib/idaBasic/corpus.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const corpus = buildCorpus();
// Where he opened the panel.
const PANEL_PATH = "/app/services/oliver_dashboard";
const deps = () => ({ matchIntent: () => ({ intent: null, score: 0, smalltalk: null }), searchSteps: () => [], help: { index: INDEX, features: null, flowNames: [] }, business: "Summit Lawn & Landscape", turns: [] });
const EQUIV = equivalents();
const titleOf = (id) => { const d = corpus.byId.get(id); return d ? `${d.topicTitle}: ${d.heading}` : null; };

/** What the panel does with one question: IDA Basic's answer here, or IDA's AI with these help pieces. */
function panel(q) {
  const r = doRoute(q, PANEL_PATH, deps());
  return r.kind === "do" ? { to: "ai", help: helpExcerptsFor(q, INDEX) } : { to: "basic", route: r.route };
}

describe("1. the pre-walk's three questions, on the panel's path", () => {
  test("'someone booked online where do i see it' goes to IDA's AI WITH Where bookings go", () => {
    const p = panel("someone booked online where do i see it");
    assert.equal(p.to, "ai", "the front door (held redesign) sends it to the AI; if this changes, grade the IDA Basic answer instead");
    const want = titleOf("booking-customer-portal#where-bookings-go");
    assert.ok(want, "the section exists");
    assert.ok(p.help.some((h) => h.title === want), `help sent: ${p.help.map((h) => h.title).join(" | ") || "(none)"}`);
    assert.match(p.help.find((h) => h.title === want).text, /Service Requests/);
  });
  test("'change the billing date on a subscription' goes to IDA's AI WITH the customer subscription steps, first", () => {
    const p = panel("change the billing date on a subscription");
    assert.equal(p.to, "ai");
    const want = titleOf("invoices-getting-paid#steps-pause-skip-change-or-cancel-a-customer-s-subscription");
    assert.equal(p.help[0]?.title, want, `help sent: ${p.help.map((h) => h.title).join(" | ")}`);
    assert.match(p.help[0].text, /Reschedule next billing/);
  });
  test("'where do requests from my customer portal land' (IDA Basic's own 'Do you mean' miss, the engine's to fix)", { todo: "engine: offers what-they-are / which-is-which, not confirm-move-or-decline (register entry, for the redesign)" }, () => {
    const p = panel("where do requests from my customer portal land");
    assert.equal(p.to, "basic");
    const g = grade({ q: "where do requests from my customer portal land", expect: "booking-customer-portal#steps-confirm-move-or-decline-a-booking-or-a-service-request", intent: "whereis", strict: true });
    assert.ok(g.ok, `got ${g.got} (${g.options.join(", ")})`);
  });
});

describe("2. the whole bank, on the panel's path (IDA Advanced/Ultra business)", () => {
  const bank = loadBank().filter((b) => b.expect.includes("#") && !(b.turns && b.turns.length));
  const rows = bank.map((b) => {
    const p = panel(b.q);
    if (p.to === "basic") return { b, to: "basic", ok: grade(b).ok };
    // The right sections as the checker grades them: expect, also, and the sections that give the same answer.
    const ids = [b.expect, ...(b.also || [])];
    const want = new Set(ids.flatMap((id) => [id, ...(EQUIV.get(id) || [])]).map(titleOf).filter(Boolean));
    return { b, to: "ai", carried: p.help.some((h) => want.has(h.title)), basicOk: grade(b).ok, help: p.help };
  });
  const ai = rows.filter((r) => r.to === "ai");
  const carried = ai.filter((r) => r.carried).length / Math.max(1, ai.length);
  const dropped = ai.filter((r) => r.basicOk && !r.carried);
  test(`a question sent to the AI carries its own How To section at least 92% of the time (now ${(100 * carried).toFixed(1)}% of ${ai.length}; 18.0% before the fix)`, () => {
    assert.ok(carried >= 0.92, `${(100 * carried).toFixed(1)}%`);
  });
  test(`a question IDA Basic answers right never reaches the AI without that section (now ${dropped.length})`, () => {
    assert.equal(dropped.length, 0, dropped.slice(0, 10).map((r) => `${r.b.q} -> ${r.b.expect} | sent: ${r.help.map((h) => h.title).join(" | ")}`).join("\n"));
  });
  test("the pieces stay within what LUMEN reads (count and size)", () => {
    for (const r of ai.slice(0, 400)) {
      assert.ok(r.help.length <= HELP_EXCERPTS_MAX);
      for (const h of r.help) assert.ok(h.text.length <= HELP_EXCERPT_CHARS && h.title && h.path, h.title);
    }
  });
});

describe("3. the panel sends the meaning it already has", () => {
  test("ArgusDoChat passes IDA Basic's meaning map to the help that goes to the AI", () => {
    const chat = read("src/components/argus/do/ArgusDoChat.tsx");
    assert.match(chat, /helpExcerptsFor\(helpQueryOf\(text, lastAsked\), HELP_INDEX, meaning, pathname\)/); // ask-ida-pass3-1208
    assert.match(chat, /ask\(text, semanticMap\(near\)\)/);
  });
});
