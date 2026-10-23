// test/no-credits-on-screen.test.mjs — customers never see credits
// (SCOPE_USAGE_POOL_AGENTS_SALES_ADDON_2026-10-21 section 2, agreed with
// Brandon 21 Oct 2026: "The screen shows a meter, '62% used this month' ...
// Credits stay as our internal unit").
//
// The screens swept on 21 Oct 2026 may not put the word "credit" in any string
// a customer reads. Comments, identifiers and the server's own field names
// (credits_charged, insufficient_credits) are not on screen and are left out:
// only quoted text and JSX text are checked.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { costLine } from "../src/arion/utils/siteBuilderCopy.ts";
import { usageChipLabel } from "../src/lib/usageChip.ts";

const SWEPT = [
  "src/arion/utils/siteBuilderCopy.ts",
  "src/arion/pages/business/BusinessReviews.tsx",
  "src/builder/adapters/mybrand/StudioBuilder.tsx",
  "src/builder/proposal/ProposalBuilder.tsx",
  "src/components/myBrand/BrandActivityCallout.tsx",
  "src/lib/usageChip.ts",
  "src/pages/myBrand/ImageStudioPage.tsx",
  // The AI Writer page is gone (23 Oct 2026); its writing is Write with AI in the composers.
  "src/components/spark/AiWriteAssist.tsx",
  "src/lib/aiWriter.ts",
  "src/journeys/content/argusPages.ts",
  "src/config/serviceCatalog.ts",
  "src/lib/argusSettings.ts",
];

/** The customer-facing text of a source file: string literals and JSX text, comments stripped. */
export function screenText(src) {
  const noComments = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
  const out = [];
  for (const m of noComments.matchAll(/"([^"\\\n]*(?:\\.[^"\\\n]*)*)"|'([^'\\\n]*(?:\\.[^'\\\n]*)*)'|`([^`]*)`/g)) out.push(m[1] ?? m[2] ?? m[3] ?? "");
  // JSX text: words between tags, on a line (a TypeScript generic such as useState<X>(null) is code, not text).
  // Runs between a tag or an expression and the next one: "{n} credits</span>" is text too.
  for (const m of noComments.matchAll(/[>}]([^<>{}();=\n]+)(?=[<{\n])/g)) out.push(m[1]);
  return out;
}

// What a string may say about credits without being on screen: the server's field and error names.
// An identifier-shaped string (an underscore, a dot or a slash in it, or camelCase) is a name, not a sentence;
// a bare word such as "credits" between tags IS on screen.
const NOT_ON_SCREEN = /^(?:[\w]*_[\w]*|[\w./-]*[./][\w./-]*|[a-z]+[A-Z]\w*)$/;

test("no screen swept on 21 Oct 2026 says credit to a customer (MUTATION guard)", () => {
  for (const f of SWEPT) {
    const hits = screenText(fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8"))
      .filter((t) => /credit/i.test(t) && !NOT_ON_SCREEN.test(t.trim()));
    assert.deepEqual(hits, [], `${f} says credit on screen`);
  }
});

test("the builders' cost line names the usage, never a number of credits; a free action is included", () => {
  assert.equal(costLine(6), "This uses your AI and agent usage.");
  assert.equal(costLine(0), "This one is included.");
  assert.equal(costLine(null), null);
});

test("the My Brand callout says the share used (from 80%) or used up, never a credit count", () => {
  assert.equal(usageChipLabel({ remaining: 60, used_percent: 85 }), "AI and agent usage: 85% used this month");
  assert.equal(usageChipLabel({ remaining: 300, used_percent: 25 }), null, "below the line: nothing to say");
  assert.match(usageChipLabel({ remaining: 0, used_percent: 100 }), /used up; work waits until the 1st/);
  assert.equal(usageChipLabel({ remaining: 0 }), null, "an old answer without the percentage says nothing");
  assert.equal(usageChipLabel(null), null);
});
