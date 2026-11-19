// test/property-maps-doc-size.test.mjs — D-PROPERTY-MAPS-DOC-OVER-1MB (HIGH, prod).
//
// Property Maps' "Add to the proposal" put each measured map into the document
// twice (props.image + props.src, ~150 KB of base64 each); four maps passed
// oliver-api's 1 MB document cap and the save stored no document at all. The
// Portal half of the fix:
//   · the map goes in ONCE, under `src` (every reader's key), as the stored
//     ADDRESS oliver-api answers for the exhibit (PUT /property-measure/:id/
//     exhibit with for_proposal: true -> { data: { url } }), else the picture;
//   · a four-map proposal by address is a few KB;
//   · a save oliver-api refuses (413 + a sentence) is printed in the builder as
//     "Could not save: <the sentence>", never "Saved.".
//
// MUTATION CHECKS (run 19 Nov 2026, each red, then restored):
//   · measuredNodes: put back `image: r.exhibit,`        → "once, under src" red
//   · proposalPicture: always answer `inline`             → "the stored address" red
//   · MeasureWorkspace: drop `for_proposal: true`          → "asks for the address" red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { measuredNodes, proposalPicture } from "../src/components/propertyMeasure/measuredNodes.ts";
import { apiErrorMessage } from "../src/lib/apiErrorMessage.ts";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const BLOB = "https://stoliveriprodcus.blob.core.windows.net/proposal-pictures/11111111-2222-4333-8444-555555555555/property-map-1.png?sv=2024-11-04&se=2046-11-19&sr=b&sp=r&sig=abc";
const INLINE = `data:image/jpeg;base64,${"A".repeat(150_000)}`;
const LINE = { name: "Parking lot", quantity: 42.3, unit_price: 12, cadence: "per_push", unit_label: "per 1,000 sq ft (42,300 sq ft measured)", offering_id: "", price_id: "" };

test("the map goes in once, under src (by address)", () => {
  const [pic] = measuredNodes({ address: "5950 NW 86th St, Johnston, IA", lines: [LINE], exhibit: BLOB });
  assert.equal(pic.kind, "image");
  assert.equal(pic.props.src, BLOB);
  assert.equal("image" in pic.props, false, "not a second time under image");
  assert.equal(pic.props.alt, "Measured map of 5950 NW 86th St, Johnston, IA");
});

test("the map goes in once, under src (inline, when storage could not keep it)", () => {
  const [pic] = measuredNodes({ address: "x", lines: [LINE], exhibit: INLINE });
  assert.equal(pic.props.src, INLINE);
  assert.equal("image" in pic.props, false);
});

test("four maps by address make a document of a few KB (was 1.23 MB inline twice)", () => {
  const widgets = [1, 2, 3, 4].flatMap((i) => measuredNodes({ address: `Property ${i}`, lines: [LINE, LINE], exhibit: BLOB.replace("-1.png", `-${i}.png`) }));
  const doc = { v: 2, sections: [{ id: "s", layout: 1, columns: [{ id: "c", widgets }] }] };
  assert.ok(JSON.stringify(doc).length < 16 * 1024, `${JSON.stringify(doc).length} chars`);
  const inline = [1, 2, 3, 4].flatMap(() => measuredNodes({ address: "p", lines: [LINE], exhibit: INLINE }));
  assert.ok(JSON.stringify(inline).length < 4 * 160_000, "inline fallback: each picture counted once");
});

test("proposalPicture: the stored address oliver-api answered, else the picture", () => {
  assert.equal(proposalPicture({ data: { measure_id: "m", has_exhibit: true, url: BLOB } }, INLINE), BLOB);
  assert.equal(proposalPicture({ measure_id: "m", url: BLOB }, INLINE), BLOB, "the unwrapped envelope too");
  assert.equal(proposalPicture({ data: { measure_id: "m", has_exhibit: true } }, INLINE), INLINE, "storage could not keep it");
  assert.equal(proposalPicture(undefined, INLINE), INLINE, "the PUT failed");
  assert.equal(proposalPicture({ data: { url: "javascript:alert(1)" } }, INLINE), INLINE, "only a web address");
});

test("Add to the proposal asks oliver-api for the address and puts THAT in the proposal", () => {
  const ws = src("src/components/propertyMeasure/MeasureWorkspace.tsx");
  const result = ws.slice(ws.indexOf("async function result("), ws.indexOf("return {", ws.indexOf("async function result(")) + 200);
  assert.match(result, /pic = proposalPicture\(await api\.put\(`\/property-measure\/\$\{id\}\/exhibit`, \{ image: pic, for_proposal: true \}\)\.catch\(\(\) => undefined\), pic\);/);
  assert.match(result, /return \{ measureId: id, address: place!\.label, lines, exhibit: pic \};/);
});

test("a save oliver-api refuses as too big is printed as its sentence, never 'Saved.'", () => {
  const sentence = "This proposal is too big to save: it comes to 1.24 MB and a proposal can hold 1 MB. Nothing was saved. Pictures take the most room: remove a picture or use a smaller one, then save again.";
  const thrown = new Error(`OLIVER API 413: ${JSON.stringify({ error: "document_too_large", message: sentence, bytes: 1290000, max_bytes: 1048576 })}`);
  assert.equal(apiErrorMessage(thrown), sentence);
  const over = new Error(`OLIVER API 413: ${JSON.stringify({ error: "too_large", status: 413, message: "That is too big to save: the most one save can carry is 2 MB. Nothing was saved." })}`);
  assert.match(apiErrorMessage(over), /^That is too big to save/);
  const studio = src("src/builder/proposal/ProposalStudio.tsx");
  assert.match(studio, /refuse\(anchor, `Could not save: \$\{apiErrorMessage\(e\)\}`\);/, "the builder's save prints it");
});
