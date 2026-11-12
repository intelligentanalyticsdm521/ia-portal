// test/ai-write-assist-modes.test.mjs — two faults found clicking Write with
// AI in Email Studio (23 Oct 2026, private Vite 5176, Summit Lawn):
//   1. the panel floated 320px wide out of the narrow inspector and was cut
//      off: Email Studio opens it "inline", in the flow, as wide as its column;
//   2. on a new Text block (placeholder "Write something your customers want
//      to read.") it started on Rewrite, and the AI's answer "I don't see an
//      email body to edit..." went INTO the email. A box with words now offers
//      Rewrite mine / Write new, and under 12 words it starts on Write new;
//      writing over words keeps "Put mine back".
//
// MUTATIONS RUN (edit -> this test -> restore):
//   M1 words >= 12 -> words >= 0 (a placeholder starts on Rewrite again) -> RED
//   M2 EmailStudio: drop align="inline" on the text assist                -> RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");

test("a short box starts on Write new; Rewrite mine and Write new are both offered", () => {
  const a = strip(read("src/components/spark/AiWriteAssist.tsx"));
  assert.match(a, /\(mode \?\? \(words >= 12 \? "rewrite" : "write"\)\) === "rewrite"/);
  assert.match(a, /\[\["rewrite", "Rewrite mine"\], \["write", "Write new"\]\]/);
  // Writing over words can be undone too.
  assert.equal((a.match(/if \(has\) setPrev\(value\);/g) || []).length, 3, "email, social, text");
});

test("Email Studio opens the panel inline, inside its narrow inspector", () => {
  const s = strip(read("src/design/ui/EmailStudio.tsx"));
  assert.match(s, /tour="email-studio-ai-subject" align="inline"/);
  assert.match(s, /tour="email-studio-ai-text" align="inline"/);
  const a = strip(read("src/components/spark/AiWriteAssist.tsx"));
  assert.match(a, /align === "inline" \? "relative w-full"/);
});

// 23 Oct 2026 (Brandon via the coordinator): a social post's Write with AI is
// Creative Studio's, on Social Hub's key, through its own LUMEN door
// (POST /api/v1/my-brand/ai-draft), so an ARION business with Creative Studio
// has it without SPARK. Mutation M3: gateKey always AI_WRITER_KEY -> RED.
test("a social post is gated on Social Hub's key and calls its own door", () => {
  const a = strip(read("src/components/spark/AiWriteAssist.tsx"));
  assert.match(a, /const featureKey = kind === "social" \? SOCIAL_AI_KEY : AI_WRITER_KEY;/);
  assert.match(a, /const gateKey = \[featureKey, AI_FEATURES_KEY\]\.find\(\(k\) => planWallLocks\(k, ctx, false\)\) \?\? featureKey;/);
  assert.match(a, /if \(kind === "social"\) \{\s*const r = await socialDraft\(post, rewrite \? \{ body: value, style, limit \} : \{ prompt: brief, limit \}\);/);
  const lib = strip(read("src/lib/aiWriter.ts"));
  assert.match(lib, /export const SOCIAL_AI_KEY = "my_brand_calendar";/);
  assert.match(lib, /export const SOCIAL_AI_ROUTE = "\/api\/v1\/my-brand\/ai-draft";/);
  assert.match(strip(read("src/components/myBrand/SocialComposerModal.tsx")), /<AiWriteAssist kind="social"/);
});

// Clicked 23 Oct 2026 (Bluebird Dental, Social Studio (now Social Hub) > New post > Write with
// AI): the refusal showed as raw JSON ("SPARK API 402: {...}") because the
// reader looked for e.body, which the SPARK client never sets. Mutation M4:
// drop the JSON read from the message -> RED.
test("a refusal from the SPARK client reads as its sentence, never raw JSON", async () => {
  const { aiWriterMessage } = await import("../src/lib/aiWriter.ts");
  const said = "AI features come with a Pro plan, so this was not done and nothing was charged. Move up to Pro under Settings -> Plan & Pricing.";
  assert.equal(aiWriterMessage(new Error(`SPARK API 402: ${JSON.stringify({ error: "insufficient_credits", message: said, balance: 0 })}`)), said);
  assert.equal(aiWriterMessage(new Error('SPARK API 503: {"error":"ai_writer_not_configured"}')), "Writing is not switched on for this environment yet, so nothing was sent.");
  assert.doesNotMatch(aiWriterMessage(new Error('SPARK API 500: {"error":"AI writer error","details":"x"}')), /^SPARK API|\{"/);
});
