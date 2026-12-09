// 9 Dec 2026 - Codex grading, round 2 of the three new builds (report 2026-12-09-new-builds-r2), Portal side. Each test goes red
// when its fix is reverted.
//  1  the Studio's Draft chip says a draft shows in the menu once published; New page says the page joins the menu when published
//  2  the disabled Publish says why beside it (Pages row: "No host yet"; Website Studio: "No host yet" / "Publish the home page first")
//  3  Website Studio > Page name says it is the page's title (Pages and the menu), the search title is separate
//  5  one instruction per flag: "Remove the claim, or name your source" (also for a hold stored with the old advice)
//  6  a held post's row on Ask IDA's Needs you has Edit the words, which opens the draft with its editor already open
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stateWordsFor, STATE_WORDS } from "../src/arion/sites/pagePublish.ts";
import { createPage, startingFields } from "../src/design/newPage.ts";
import { emptySite } from "../src/design/samples/blank.ts";
import { clearsWords } from "../src/lib/draftPreview.ts";
import { heldWordsOf, oneInstruction } from "../src/lib/team.ts";
import { agentItems } from "../src/lib/idaNeedsYou.ts";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
const read = (...p) => fs.readFileSync(path.join(SRC, ...p), "utf8");

test("1. a draft whose link is in the menu says it shows in the menu once published; other states keep their words", () => {
  let s = emptySite("Your Business", "Home");
  s = { ...s, header: [{ id: "h1", columns: [{ id: "h1c", widgets: [{ id: "menu", type: "nav-menu", content: { items: [{ label: "Home", link: { href: "/" } }] } }] }] }] };
  s = createPage(s, { ...startingFields(s, "Fall Aeration Special", "Your Business"), addToMenu: true }).site;
  assert.equal(stateWordsFor(s, 1, "draft"), "Draft: shows in the menu once published");
  const off = createPage(s, { ...startingFields(s, "Quiet page", "Your Business"), addToMenu: false }).site;
  assert.equal(stateWordsFor(off, 2, "draft"), STATE_WORDS.draft, "a page that is not in the menu is plainly Draft");
  assert.equal(stateWordsFor(s, 1, "live"), STATE_WORDS.live);
  assert.equal(stateWordsFor(s, 1, "changes"), STATE_WORDS.changes);
  assert.match(read("design", "ui", "DesignBuilderDoor.tsx"), /stateWordsFor\(s, idx, st\)/);
});

test("1. New page > Add it to the menu says the page joins the menu when it is published", () => {
  const d = read("design", "ui", "NewPageDialog.tsx");
  assert.match(d, /data-testid="ds-new-page-menu-note"/);
  assert.match(d, /The page joins your website's menu when you publish it\. A draft is not in the live menu\./);
});

test("2. the held Publish says why beside it: the Pages row and Website Studio", () => {
  const p = read("arion", "sites", "PlatformPages.tsx");
  assert.match(p, /data-testid="platform-page-publish-reason"[^>]*>No host yet<\/span>/);
  assert.match(p, /second === 'publish' && noHost &&/);
  const b = read("design", "ui", "DesignBuilder.tsx");
  assert.match(b, /data-testid="ds-apply-reason"/);
  assert.match(b, /disabled=\{applying \|\| !!applyReason\?\.blocks\}/);
  const door = read("design", "ui", "DesignBuilderDoor.tsx");
  assert.match(door, /\{ words: "No host yet", blocks: true \}/);
  assert.match(door, /words: "Publish the home page first", blocks: false/);
  assert.match(door, /noHostYet\(st, env\)/);
});

test("3. Website Studio > Page name says it is the page's title and how it differs from the search title", () => {
  const b = read("design", "ui", "DesignBuilder.tsx");
  assert.match(b, /data-testid="ds-page-name-hint"/);
  assert.match(b, /This is the page's title: it shows in Pages and the menu\. The search title below is what Google shows\./);
});

test("5. a claim with no source gets one instruction, in the editor's line and in a hold stored with the old advice", () => {
  assert.match(clearsWords("In the post, \"x\": it states a fact the business cannot back."), /remove the claim, or name your source/);
  assert.doesNotMatch(clearsWords("no source given"), /plain advice|names no university/);
  const old = 'Held before it went out. In the post, "NDSU says": it states a fact the business cannot back: its own practice or research or a named university or agency with no source given. Write it as general advice that names no institution and makes no claim about what the business did.';
  assert.equal(oneInstruction(old).endsWith("no source given. Remove the claim, or name your source."), true);
  assert.doesNotMatch(heldWordsOf({ held_words: old, hold_note: "" }), /general advice|names no institution/);
  assert.equal(heldWordsOf({ held_words: "Remove the claim, or name your source.", hold_note: "" }), "Remove the claim, or name your source.", "the new words pass through");
});

const row = (id, over = {}) => ({
  id, source: "arion", agent: "arion", job_key: "arion.blog", summary: `Post ${id}`, proposed_at: null, status: "proposed", product: "arion", links: [], detail: { content_type: "blog_post" },
  decide: { approve: { path: "x", label: "Approve", edits: ["title", "body"] }, skip: { path: "y", reason: "optional" } }, ...over,
});
const heldRow = (id, over = {}) => row(id, { decide: { approve: { path: "x", label: "Change the words, then approve", edits: ["body"], edits_required: true }, skip: { path: "y", reason: "optional" } }, ...over });

test("6. a held post's row has Edit the words that opens the draft with its editor open; others keep Review and approve", () => {
  const [h] = agentItems([heldRow("b1")]);
  assert.equal(h.action.href, "/app/services/argus_agent_arion?role=arion.blog&item=b1");
  assert.equal(h.action.editHref, "/app/services/argus_agent_arion?role=arion.blog&item=b1&edit=1");
  const [ok] = agentItems([row("b2")]);
  assert.equal(ok.action.editHref, undefined);
  const [mail] = agentItems([heldRow("c2", { source: "spark", agent: "spark", job_key: "spark.bulk", product: "spark", detail: { subject: "Offer" } })]);
  assert.equal(mail.action.editHref, undefined, "an email has its own editor: unchanged");
  assert.match(read("components", "ida", "IdaNeedsYou.tsx"), /data-ida-needs-edit>Edit the words<\/Link>/);
  assert.match(read("pages", "argus", "ArgusAgentPage.tsx"), /openEditor=\{params\.get\("edit"\) === "1"\}/);
  assert.match(read("components", "argus", "team", "NeedsYouList.tsx"), /openEditor=\{!!openEditor && !!onlyId && !!one\}/);
  assert.match(read("components", "argus", "team", "NeedsYouCard.tsx"), /useState\(\(\) => openEditor && !!d\.approve\?\.edits_required/);
});
