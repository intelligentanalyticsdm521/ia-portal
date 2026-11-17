// ida-learning-grader-entry.mjs - the grader the IDA Learning night job runs (PLAN_IDA_LEARNING_OPEN_MODELS_BUILD
// 2026-11-17). scripts/ida-learning-export.mjs bundles THIS file with the answer path it imports
// (lib/idaBasic/route.ts basicRoute: the same door the bubble uses) into one ida-basic-grader.mjs the job
// reads from storage, so the job grades with IDA Basic's real code and no model.
//
//   node ida-basic-grader.mjs < questions.json > graded.json
//   in:  [{ q, expect, ... }]   expect = the How To section id the question was written FROM
//   out: [{ ...row, got, ok, sameTopic, offeredRight, options, confidence }]
//
// The grading rule is scripts/ida-basic-eval.mjs grade() for a How To question (the expected section, its `also`
// list, or an equivalent section); the export's
// --selfcheck proves both give the same verdict on every How To question in the bank. Nothing here answers a
// customer and nothing here calls any outside service.
import { readFileSync } from "node:fs";
import { basicRoute } from "../src/lib/idaBasic/route.ts";
import INDEX from "../src/help/helpIndex.json";
import EQUIV_FILE from "../test/fixtures/ida-basic-equivalents.json";

// Sections that give the same answer (test/fixtures/ida-basic-equivalents.json), as ida-basic-eval reads them.
const EQUIV = new Map();
for (const g of EQUIV_FILE.groups || []) for (const id of g) EQUIV.set(id, g.filter((x) => x !== id));

const DEPS = { index: INDEX, features: null, flowNames: [], business: "Cold Start Test Co" };

/** What the answer path did with one question, and whether it landed on the section it was written from. */
export function gradeOne(item) {
  const r = basicRoute(String(item.q || ""), item.turns || [], DEPS);
  const res = r.kind === "answer" ? r.result : null;
  let got;
  if (r.kind === "data") got = r.intent === "channel" ? "channel" : `data:${r.intent}`;
  else if (r.kind === "ticket") got = "ticket";
  else if (r.kind === "pass") got = "pass";
  else if (res.kind === "answer") got = res.doc.id;
  else if (res.kind === "trouble") got = `trouble:${res.area}`;
  else if (res.kind === "choose") got = "choose";
  else got = res.kind;
  const options = res && res.kind === "choose" ? res.options.map((d) => d.id) : [];
  const topicOf = (id) => String(id || "").split("#")[0];
  const confidence = res && typeof res.confidence === "number" ? Number(res.confidence.toFixed(3)) : null;
  // Right: the section it was written from, the ones written beside it (also), and a section that gives the same answer.
  const right = new Set([item.expect, ...(item.also || [])]);
  for (const id of [...right]) for (const e of EQUIV.get(id) || []) right.add(e);
  return { ...item, got, ok: right.has(got), sameTopic: topicOf(got) === topicOf(item.expect), offeredRight: options.some((o) => right.has(o)), options, confidence };
}

export function gradeAll(items) { return items.map(gradeOne); }

if (process.argv[1] && /ida-basic-grader\.mjs$|ida-learning-grader-entry\.mjs$/.test(process.argv[1].replace(/\\/g, "/"))) {
  const items = JSON.parse(readFileSync(0, "utf8"));
  process.stdout.write(JSON.stringify(gradeAll(Array.isArray(items) ? items : items.questions || [])));
}
