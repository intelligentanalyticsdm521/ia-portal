// {{business name}} is the RECIPIENT's business; {{my business name}} is the sender's.
// The picker says so in plain words, and the composer warns when {{business name}}
// has no fallback. Brandon, 21 Oct 2026.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_MERGE_TAGS, mergeTagToUserFriendlyToken, renderMergeTagPreview } from "../src/components/spark/MergeTagPicker.tsx";
import { businessNameLacksFallback, BUSINESS_NAME_FALLBACK_WARNING } from "../src/lib/mergeTagWarnings.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(HERE, "..", f), "utf8");

test("the picker offers Business name (the recipient's) and My business name (your own)", () => {
  const biz = DEFAULT_MERGE_TAGS.find((t) => t.label === "Business name");
  const mine = DEFAULT_MERGE_TAGS.find((t) => t.label === "My business name");
  assert.ok(biz && mine);
  assert.equal(mergeTagToUserFriendlyToken(biz), "{{business name}}");
  assert.equal(mergeTagToUserFriendlyToken(mine), "{{my business name}}");
  assert.match(biz.example, /recipient's business/);
  assert.match(mine.example, /your own business/);
  assert.equal(mine.category, "Your business");
  for (const t of DEFAULT_MERGE_TAGS) assert.ok(!/tenant/i.test(`${t.label} ${t.description || ""} ${t.example || ""} ${t.category}`), `"tenant" on screen: ${t.label}`);
});

test("the preview fills them with different businesses", () => {
  const out = renderMergeTagPreview("{{business name}} / {{my business name}}", { "business name": "Acme Snow", "my business name": "Rolling In It" });
  assert.equal(out, "Acme Snow / Rolling In It");
});

test("the warning fires for {{business name}} with no fallback, not with one", () => {
  assert.equal(businessNameLacksFallback("Hi {{business name}}"), true);
  assert.equal(businessNameLacksFallback("Hi {{ Business_Name }}"), true);
  assert.equal(businessNameLacksFallback("Hi {{business name|your business}}"), false);
  assert.equal(businessNameLacksFallback("Hi {{my business name}}", "", null), false);
  assert.match(BUSINESS_NAME_FALLBACK_WARNING, /Add a fallback for people with no business name, e\.g\. \{\{business name\|your business\}\}/);
});

test("the composer hands each field's text to the hint", () => {
  const code = read("src/components/spark/SparkCampaignComposerModal.tsx");
  assert.equal((code.match(/<MergeTagHint[^>]*texts=\{/g) || []).length, 3);
  assert.match(read("src/components/spark/MergeTagHint.tsx"), /businessNameLacksFallback/);
});

test("Email Studio's preview fills the two tags differently", async () => {
  // The old email builder's preview is deleted; Email Studio's preview fills
  // {{business name}} from the recipient sample and {{my business name}} from
  // the sender's own Business Profile (businessSample).
  const { fillPreview } = await import("../src/design/email/mergeTags.ts");
  const { businessSample } = await import("../src/design/email/newsletterStart.ts");
  const sample = businessSample({ business_name: "Rolling In It" });
  assert.equal(fillPreview("{{business name}} / {{my business name}}", sample), "Acme Supply / Rolling In It");
  assert.match(read("src/design/ui/EmailStudio.tsx"), /const sample = useMemo\(\(\) => businessSample\(biz\), \[biz\]\);/);
  assert.match(read("src/design/ui/EmailStudio.tsx"), /previewSample=\{sample\}/);
});
