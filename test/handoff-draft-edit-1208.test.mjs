// test/handoff-draft-edit-1208.test.mjs - Edit on a held hand-off draft (Ask IDA pass 5, 8 Dec 2026).
// Codex goal "edit-clears-hold" (ease 1): Social Hub > Drafts > a ChatGPT batch's social post, off brand (0.17)
// for "unbeatable", 5 hashtags and 4 exclamation marks; the draft showed Close, Skip and Approve and NO Edit.
// Brandon hit the same: "I tried to fix it myself and re-word it and it wouldn't take the fix."
// The fix: the draft's Edit opens the same composer Needs you opens an agent's social draft in (draft mode);
// Save the draft sends the owner's words to LUMEN POST /api/v1/drafts/items/:id/version { texts, by: "person" };
// the brand check runs again on the saved words and the draft says what is still flagged, or that nothing is.
// MUTATION-CHECKED by hand: the Edit button taken out of HandoffDraftPanel -> the panel test goes red;
// editedTexts keeping the old words for a composer network -> the words test goes red; every reason said as a flag
// (the down filter dropped) -> the saved-words test goes red.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import * as H from "../src/lib/handoffBatches.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

const HELD = "Fall cleanup special! Our unbeatable crew clears every leaf, bags it and hauls it away. Book this week and save!!! #lawncare #fallcleanup #leaves #yardwork #summitlawn";

test("Edit opens the composer with the draft's own words per network", () => {
  const open = H.composerDraftOf({ texts: { instagram: HELD, facebook: HELD + " (fb)" } });
  assert.deepEqual(open.channels, ["instagram", "facebook"]);
  assert.equal(open.body, HELD);
  assert.deepEqual(open.captions, { instagram: HELD, facebook: HELD + " (fb)" });
  const one = H.composerDraftOf({ texts: { any: HELD } });
  assert.deepEqual(one, { body: HELD, captions: null, channels: [] });
});

test("Save the draft sends the owner's words for every network the draft has; a network with no composer tab keeps its words", () => {
  const before = { instagram: HELD, facebook: HELD, tiktok: "TikTok words" };
  const fixed = "Fall cleanup this week: our crew clears every leaf, bags it and hauls it away.";
  // "Customize per platform" on: each tab's words.
  assert.deepEqual(H.editedTexts(before, { body: fixed, perPlatform: { instagram: fixed + " IG", facebook: fixed, x: "", linkedin: "" } }),
    { instagram: fixed + " IG", facebook: fixed, tiktok: "TikTok words" });
  // Off: the one body on every composer network.
  assert.deepEqual(H.editedTexts(before, { body: fixed, perPlatform: {} }), { instagram: fixed, facebook: fixed, tiktok: "TikTok words" });
  assert.deepEqual(H.editedTexts({ any: HELD }, { body: ` ${fixed} `, perPlatform: {} }), { any: fixed });
});

test("after the save the draft says the check on the saved words: what is still flagged, or nothing left", () => {
  assert.equal(H.editSavedWords({ band: "on", score: 0.82, reasons: [] }), "Saved your words. IDA's brand check: On brand (0.82). Nothing left to fix. Approve it when it's ready.");
  assert.equal(H.editSavedWords({ band: "off", score: 0.41, reasons: [{ words: "5 hashtags; you use 0" }] }),
    "Saved your words. IDA's brand check: Off brand (0.41). Still flagged: 5 hashtags; you use 0. Edit again, or approve it as it is.");
  // Found clicking it on :5191 (8 Dec 2026): an On brand draft's reasons also say what it does right; only the
  // ones that pulled the score down are flags, each with its network.
  const onBrand = { band: "on", score: 0.72, reasons: [
    { words: "5 hashtags; you use 0", network: "facebook", down: true },
    { words: "Sounds like your approved posts", network: "facebook", down: false },
    { words: "Short, like your Facebook posts", network: "facebook", down: false },
  ] };
  assert.equal(H.editSavedWords(onBrand), "Saved your words. IDA's brand check: On brand (0.72). Still flagged: Facebook: 5 hashtags; you use 0. Edit again, or approve it as it is.");
  assert.equal(H.editSavedWords({ ...onBrand, reasons: onBrand.reasons.slice(1) }), "Saved your words. IDA's brand check: On brand (0.72). Nothing left to fix. Approve it when it's ready.");
  assert.equal(H.readDetail({ itemId: "x", reasons: [{ key: "hashtags", words: "w", down: true }] }).reasons[0].down, true, "the draft keeps down from LUMEN");
  assert.equal(H.historyWords([{ by: "original", note: null }, { by: "person", note: "Before your edit" }, { by: "person", note: "Before the rewrite" }]),
    "the original, before your edit, before a rewrite");
});

test("the draft (HandoffDraftPanel) has Edit beside Skip and Approve, opening the composer in draft mode on LUMEN's version route", () => {
  const panel = read("src/components/myBrand/HandoffDraftPanel.tsx");
  assert.match(panel, /data-panel-edit/, "the draft shows Edit");
  assert.match(panel, /waiting && d\.home === "social_post" && <button[^>]*onClick=\{\(\) => \{ setSaid\(null\); setEditing\(true\); \}\}/, "Edit on a waiting social draft opens the editor");
  assert.match(panel, /<SocialComposerModal[\s\S]*draft=\{\{[\s\S]*onSave: \(o\) => saveEdit/, "the editor is the composer in draft mode, and its Save is the draft's save");
  assert.match(panel, /api\.edit\(itemId, editedTexts\(d\.texts, out\)\)/);
  assert.match(panel, /setSaid\(saved\.item \? editSavedWords\(saved\.item\)/, "the draft says the check on the saved words");
  assert.match(panel, /await load\(\);/, "the draft reads again: its words, Why? and quick fixes are the saved words'");
  const hook = read("src/hooks/useHandoffDrafts.ts");
  assert.match(hook, /\/api\/v1\/drafts\/items\/\$\{encodeURIComponent\(itemId\)\}\/version`, \{ texts, by: "person" \}/, "the owner's words go to LUMEN as a person's");
  const composer = read("src/components/myBrand/SocialComposerModal.tsx");
  assert.match(composer, /draft\.subtitle \|\| "Saves the draft in Needs you/, "the composer says where the words are saved");
});

test("Gate B: the How To says how to edit a held draft, and the help index points at it", () => {
  const howto = read("src/help/howto/drafts-from-your-ai-apps.ts");
  assert.match(howto, /Steps: edit a held draft's words yourself/);
  assert.match(howto, /Press Edit, beside Skip and Approve/);
  assert.match(howto, /Press Save the draft\. Your words go on the same draft/);
  // The index points at the topic; its sections are read from the How To itself.
  assert.match(read("src/help/helpIndex.json"), /drafts-from-your-ai-apps/);
});
