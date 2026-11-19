// D-IDA-NEEDS-YOU-WAITING-ON-HIDDEN (found clicking "IDA works in a client business", Request 1, 19 Nov 2026, on
// :5193 as the consultant): in the chat that sent it, the consultant's own row in Needs you read "From this chat"
// and lost "Waiting on Dana", so nothing said who it waits for (scope click list step 2: "Needs you shows Waiting
// on (owner) with Take it back"). A row that waits on the owner keeps its "Waiting on" words in its own chat too.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src");

test("the panel row says who it waits on, then that it is from this chat", () => {
  const src = fs.readFileSync(path.join(SRC, "components", "ida", "IdaNeedsYou.tsx"), "utf8");
  assert.match(src, /\{mine \? \(it\.action\.kind === "permission" && it\.action\.waitingOn \? `\$\{it\.source\} · from this chat` : "From this chat"\) : it\.source\}/);
});
