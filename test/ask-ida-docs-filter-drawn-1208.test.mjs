// 8 Dec 2026, clicked on the review stack: "Clear the documents of anything approved or sent" -> IDA said "I hid 1 ...",
// the server sent the docs_filter part, but the Portal put it in the text bubble (which has no case for it), so it drew
// nothing and the Documents pane never hid. docs_filter is a card part: CardPart draws DocsFilterLine, which applies it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/components/argus/do/ArgusDoParts.tsx", import.meta.url), "utf8");

test("docs_filter is grouped as a card, and the card switch draws DocsFilterLine", () => {
  const cardList = src.slice(src.indexOf("const card = p.type"), src.indexOf("const last = groups[groups.length - 1];"));
  assert.match(cardList, /p\.type === "docs_filter"/);
  assert.match(src, /case "docs_filter":\s*\n\s*\/\/[^\n]*\n\s*return <DocsFilterLine hide=\{p\.hide\} titles=\{p\.titles\} at=\{p\.at\} scope=\{p\.scope\} \/>;/);
});
