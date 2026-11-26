// Pre-walk 26 Nov 2026 (consulting client walk step 9): "what needs me in consulting" asked in Ask IDA on a business where
// IDA does work went to IDA's AI ("I can't see your Consulting items from this chat"). The walk says a plain answer from
// Consulting Home, no AI cost. Same carve-out as the hand-off questions in doRoute.
import test from "node:test";
import assert from "node:assert/strict";

test("where IDA does work, the consulting questions are answered from Consulting Home (no AI)", async () => {
  const { doRoute } = await import("../src/lib/argusDo.ts");
  const deps = { index: { topics: [], sections: [] }, features: null, flowNames: [], searchSteps: () => [], turns: [] };
  for (const q of ["what needs me in consulting", "What is my agency working on", "what's waiting on me from my agency"]) {
    const r = doRoute(q, "/app/consulting/access", deps);
    assert.equal(r.kind, "free", q);
    assert.equal(r.route.kind, "data", q);
    assert.equal(r.route.intent, "consulting", q);
  }
});
