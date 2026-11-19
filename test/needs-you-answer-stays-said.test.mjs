// D-IDA-NEEDS-YOU-ANSWER-VANISHES (found clicking "IDA works in a client business", Request 1, 19 Nov 2026, on
// :5194 as Harbor Point Coffee's owner): Ask IDA > Needs you > the consultant's card > Approve. The database had it
// right (Sam Lee active, approved by Dana, one crew app invite), but the screen said nothing: the list read itself
// again, the answered card left it, and the words IDA answered with ("Sam Lee is active, and the crew app invite
// went to ...") were drawn only under that card, so they left with it. The answer now stays said at the top of the
// list (the panel and the full page) after its card has gone.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { answeredGone } from "../src/lib/idaNeedsYou.ts";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src");

test("an answer whose card has left the list is kept; one whose card is still there is said under the card", () => {
  const state = {
    items: [{ key: "chat:b" }],
    said: { "chat:a": { ok: true, words: "Sam Lee is active, and the crew app invite went to sam@example.com." }, "chat:b": { ok: false, words: "Not yet." } },
  };
  assert.deepEqual(answeredGone(state), [{ key: "chat:a", ok: true, words: "Sam Lee is active, and the crew app invite went to sam@example.com." }]);
  assert.deepEqual(answeredGone({ items: [], said: {} }), []);
});

test("both lists draw them", () => {
  const src = fs.readFileSync(path.join(SRC, "components", "ida", "IdaNeedsYou.tsx"), "utf8");
  const n = (src.match(/answeredGone\(state\)\.map\(\(a\) => <Said key=\{a\.key\} words=\{a\} \/>\)/g) || []).length;
  assert.equal(n, 2, "the panel list and the full page");
});
