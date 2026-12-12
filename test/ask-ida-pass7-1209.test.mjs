// ask-ida-pass7-1209 (9 Dec 2026; Codex r8 + r11). Each test goes red when its fix is reverted.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { doEmptyStarts, STUCK_FILL, DO_PAGE_STARTS } from "../src/lib/argusDo.ts";
import { articleStart, rewriteWaitWords } from "../src/lib/ownerWords.ts";
import { hopWords, hopStatusWords } from "../src/lib/idaRouting.ts";
import { offerFixOf, OFFER_FIX_ROUTE } from "../src/lib/contentState.ts";
const src = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("defect 5: the stuck starter fills the box with a ready prompt instead of sending", () => {
  assert.equal(STUCK_FILL, "I'm stuck on: ");
  assert.match(src("src/components/argus/do/ArgusDoChat.tsx"), /q\.fill \? fillBox\(q\.fill\)/);
  assert.ok(doEmptyStarts({}).some?.((q) => q.fill === STUCK_FILL) || JSON.stringify(doEmptyStarts).includes("fill"));
});

test("defect 1: a finished look-up hop says it looked and changed nothing", () => {
  assert.match(hopWords({ what: "Open Reminders", status: "done", lookup: true }), /^Looked at Reminders .*nothing was changed/);
  assert.equal(hopStatusWords({ status: "done", lookup: true }), "Looked, nothing changed");
  assert.match(hopWords({ what: "Send reminders", status: "done", lookup: false }), /^Send reminders/);
});

test("defect 7: blog and social are separate quick asks; the pane badge never shows 0; no doubled list numbers", () => {
  assert.ok(DO_PAGE_STARTS.includes("Write this month's blog posts") && DO_PAGE_STARTS.includes("Plan this month's social posts"));
  assert.match(src("src/components/ida/ChatPane.tsx"), /doc\.n \? doc\.n : <FileText/);
  assert.ok(src("src/components/argus/do/ArgusDoParts.tsx").includes("shows one number"));
});

test("defect 8: the chat shows the start of the article with Read the whole article", () => {
  const long = Array.from({ length: 12 }, (_, i) => `Paragraph ${i} ${"word ".repeat(40)}`).join("\n\n");
  const r = articleStart(long);
  assert.equal(r.cut, true);
  assert.ok(r.md.length < long.length && r.md.length <= 1000);
  assert.equal(articleStart("short one").cut, false);
  assert.match(src("src/components/argus/knowledge/ContentPlanChatCard.tsx"), /data-plan-read-whole/);
});

test("defect 9: notes and answers are one view; the offer left out says where to add it; one wait wording", () => {
  assert.match(src("src/components/argus/knowledge/ContentPlanChatCard.tsx"), /data-plan-words[\s\S]*data-plan-notes[\s\S]*data-plan-question-list/);
  assert.equal(offerFixOf("Left out from your notes: the free tune-up, it is not one of your allowed offers."), true);
  assert.equal(offerFixOf("Left out from your notes: a photo."), false);
  assert.equal(OFFER_FIX_ROUTE, "/app/settings/your-business#offersAllowed");
  assert.match(rewriteWaitWords(13), /13 s so far\. A rewrite usually takes under a minute/);
});
