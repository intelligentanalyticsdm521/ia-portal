// test/help-improve-ida.test.mjs - Account menu > Business settings > Help improve IDA and the
// paste count every editor sends (Brandon, 16 Nov 2026: "get our terms updated ... and then the
// other changes for our training"; Terms "Help improve IDA").
//
// Run: node --test --test-force-exit --import ./scripts/test-ts-loader.mjs test/help-improve-ida.test.mjs
//
// MUTATION CHECKS (run by hand when written; each went red):
//   - setIdaTraining sending { opt_in }                         -> "the save sends exactly { optIn }"
//   - the menu item removed from Business settings              -> "one menu item, under Business settings"
//   - the social composer no longer sending text_entry         -> "every editor sends the paste count"
//   - addPaste not raising largestPaste                         -> "one big paste is remembered"
//   - the Self Guided ticking the switch (advance: "click")     -> "the Self Guided never ticks it"
import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  HELP_IMPROVE_WORDS, TERMS_ANCHOR, changeLine, statusLine, termsHref, getIdaTraining, setIdaTraining,
} from "../src/lib/idaTraining.ts";
import { addPaste, addTyped, emptyEntry, entryForSave } from "../src/lib/textEntry.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";
import { ACCOUNT_STEPS } from "../src/journeys/content/accountPages.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const allWords = () => [HELP_IMPROVE_WORDS.title, HELP_IMPROVE_WORDS.description, HELP_IMPROVE_WORDS.switchLabel, HELP_IMPROVE_WORDS.agree,
  ...HELP_IMPROVE_WORDS.points, HELP_IMPROVE_WORDS.separate, HELP_IMPROVE_WORDS.ownerOnly, HELP_IMPROVE_WORDS.neverChanged].join("\n");

describe("the words", () => {
  test("say what the Terms say: off until an owner or admin turns it on, never a consultant, never pasted text", () => {
    const w = allWords();
    assert.match(w, /Off unless you turn it on/);
    assert.match(w, /owner or admin/);
    assert.match(w, /consultant or agency can't turn it on/);
    assert.match(w, /text pasted in from somewhere else as one block/);
    assert.match(w, /AI drafts nobody changed/);
    assert.match(w, /taken out first/);
    assert.match(w, /every training run that starts after you turn it off/);
    assert.match(HELP_IMPROVE_WORDS.agree, /agree to the Help improve IDA part of the Terms/);
  });
  test("keep the screen rules: no dashes, no vendor names, never tenant or credits", () => {
    const w = allWords();
    assert.doesNotMatch(w, /[–—]/);
    assert.doesNotMatch(w, /Claude|Anthropic|OpenAI|ChatGPT|Gemini|Google/);
    assert.doesNotMatch(w, /tenant|\bcredits?\b/i);
  });
  test("the status line and each change in words", () => {
    assert.equal(statusLine(null), HELP_IMPROVE_WORDS.neverChanged);
    assert.equal(statusLine({ optIn: false, changedAt: null, changedBy: null }), "Off. Nobody has turned it on.");
    assert.match(statusLine({ optIn: true, changedAt: "2026-11-16T20:00:00Z", changedBy: "Pat Owner" }), /^Turned on by Pat Owner on Nov 1[56], 2026\.$/);
    assert.match(changeLine({ optIn: false, at: "2026-11-16T20:00:00Z", by: null }), /^Turned off by someone on your team on /);
  });
  test("the Terms link opens the Help improve IDA section, on the brand's own Terms page", () => {
    assert.equal(TERMS_ANCHOR, "help-improve-ida");
    assert.equal(termsHref("https://getida.ai/terms/"), "https://getida.ai/terms/#help-improve-ida");
    assert.equal(termsHref("https://intelligentanalyticsdm.com/terms-and-conditions/#x"), "https://intelligentanalyticsdm.com/terms-and-conditions/#help-improve-ida");
  });
});

describe("the calls", () => {
  const p = { baseUrl: "https://platform.example/", bearerToken: "t", tenantId: "biz-1" };
  test("the save sends exactly { optIn } to PUT /me/ida-training with the business key", async () => {
    let seen = null;
    const fetchFn = async (url, init) => { seen = { url, init }; return new Response(JSON.stringify({ optIn: true, changedAt: null, changedBy: null, termsVersion: "2026-11-16", history: [] }), { status: 200 }); };
    const s = await setIdaTraining(p, true, fetchFn);
    assert.equal(seen.url, "https://platform.example/me/ida-training");
    assert.equal(seen.init.method, "PUT");
    assert.deepEqual(JSON.parse(seen.init.body), { optIn: true });
    assert.equal(seen.init.headers["x-tenant-key"], "biz-1");
    assert.equal(s.optIn, true);
  });
  test("a refusal is shown in the server's own words, never as a success", async () => {
    const fetchFn = async () => new Response(JSON.stringify({ error: "Only an owner or admin of this business can change this." }), { status: 403 });
    await assert.rejects(setIdaTraining(p, true, fetchFn), /Only an owner or admin/);
    const fetch503 = async () => new Response("", { status: 503 });
    await assert.rejects(getIdaTraining(p, fetch503), /Request failed \(503\)/);
  });
});

describe("the screen", () => {
  test("one menu item, under Business settings, and its page", () => {
    const menu = read("src/components/AccountMenu.tsx");
    const business = menu.slice(menu.indexOf('<MenuSection label="Business settings">'), menu.indexOf("</MenuSection>", menu.indexOf('<MenuSection label="Business settings">')));
    assert.match(business, /to="\/app\/settings\/help-improve-ida" icon=\{<HeartHandshake className="h-4 w-4" \/>\} label="Help improve IDA"/);
    assert.equal((menu.match(/help-improve-ida/g) || []).length, 1);
    assert.match(read("src/App.tsx"), /<Route path="settings\/help-improve-ida" element=\{<HelpImproveIdaSettingsPage \/>\} \/>/);
    assert.match(read("src/pages/settings/SettingsRoutes.tsx"), /<HelpImproveIdaPanel \/>/);
  });
  test("the panel saves what is ticked, shows the stored answer, the Terms link and the owner-only note", () => {
    const panel = read("src/components/ida/HelpImproveIdaPanel.tsx");
    assert.match(panel, /checked=\{!!setting\?\.optIn\}/, "the box shows what the server stored");
    assert.match(panel, /setIdaTraining\(p, optIn\)/);
    assert.match(panel, /setting\.mayChange === false/);
    assert.match(panel, /termsHref\(LEGAL_LINKS\.terms\)/);
    assert.doesNotMatch(panel, /localStorage/);
  });
});

describe("the paste count", () => {
  test("one big paste is remembered; typing adds up; nothing typed or pasted claims nothing", () => {
    let e = emptyEntry();
    e = addTyped(e, 12);
    e = addPaste(e, 400);
    e = addPaste(e, 30);
    assert.deepEqual(e, { typed: 12, pasted: 430, largestPaste: 400 });
    assert.equal(entryForSave(emptyEntry()), undefined);
    assert.deepEqual(addPaste(e, 0), e);
    assert.deepEqual(addTyped(e, -5), e);
  });
  test("every editor counts paste, drop and typing, and sends the count with its save", () => {
    const social = read("src/components/myBrand/SocialComposerModal.tsx");
    assert.match(social, /\{\.\.\.textEntry\.capture\}/);
    assert.match(social, /text_entry: textEntry\.read\(\)/, "social composer: new post");
    assert.match(social, /textEntry: textEntry\.read\(\),\n\s*\}\);/, "social composer: an agent draft");
    const drafts = read("src/components/argus/team/DraftEditor.tsx");
    assert.match(drafts, /data-blog-draft-editor \{\.\.\.textEntry\.capture\}/, "blog draft editor");
    assert.match(drafts, /text_entry: typedOrPasted/);
    assert.match(drafts, /\{\.\.\.emailEntry\.capture\}/, "agent email draft");
    assert.match(drafts, /textEntry \? \{ text_entry: textEntry \}/, "social draft passes it to ARION");
    const posts = read("src/arion/sites/PostsHub.tsx");
    assert.match(posts, /data-testid="post-editor" \{\.\.\.textEntry\.capture\}/, "Website Studio posts");
    assert.match(posts, /textEntry: typedOrPasted/);
    const email = read("src/components/spark/SparkCampaignComposerModal.tsx");
    assert.match(email, /\{\.\.\.textEntry\.capture\}/, "email composer");
    assert.match(email, /payload\.text_entry = typedOrPasted/);
    const hook = read("src/lib/textEntry.ts");
    for (const h of ["onPasteCapture", "onDropCapture", "onBeforeInputCapture"]) assert.match(hook, new RegExp(h));
  });
});

describe("Gate B", () => {
  test("the How To is in Help, under the menu path, with the settings Tour and Self Guided stop", () => {
    const t = HELP_TOPICS.find((x) => x.id === "help-improve-ida");
    assert.ok(t, "the How To is listed");
    assert.deepEqual(t.path, ["Account menu (top right)", "Business settings", "Help improve IDA"]);
    assert.deepEqual(t.tour, ["settings.settings_help_improve_ida"]);
    assert.deepEqual(t.selfGuided, ["settings.settings_help_improve_ida"]);
    assert.equal(t.open.route, "/app/settings/help-improve-ida");
    const how = JSON.stringify(t);
    assert.doesNotMatch(how, /[–—]|Claude|OpenAI|Gemini|tenant/);
  });
  test("the Self Guided never ticks the switch: every practice step is Next", () => {
    const s = ACCOUNT_STEPS.find((x) => x.id === "settings.settings_help_improve_ida");
    assert.ok(s, "the tour stop exists");
    assert.equal(s.route, "/app/settings/help-improve-ida");
    assert.ok(s.doIt?.length >= 2);
    for (const d of s.doIt) assert.equal(d.advance, "next", d.title);
  });
  test("How IDA learns points to the separate yes", () => {
    const t = HELP_TOPICS.find((x) => x.id === "how-ida-learns");
    assert.match(JSON.stringify(t), /Help improve IDA/);
  });
  test("the help index carries the page", () => {
    assert.match(read("src/help/helpIndex.json"), /help-improve-ida/);
  });
});
