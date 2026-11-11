// test/argus-do-tutorials.test.mjs - Gate B for ARGUS does it (scope
// SCOPE_ARGUS_DOES_IT_2026-11-06): "Ask ARGUS to do it" and "What ARGUS may
// do" each have a Tour, a Self Guided and a How To, Ask ARGUS answers both, and
// they say what the screens say.
//
//   1  the topics are in Help with their three ways in, and in the help index
//   2  every place the Tours and Self Guided point at is drawn by the screens
//   3  the practice never allows, saves or sends anything
//   4  the How To says the screens' own words
//
// Mutation-checked: scripts/dev/argus-do-mutation-check.mjs (G1 to G3).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { topicById } from "../src/help/topics.ts";
import { ALL_JOURNEYS } from "../src/journeys/index.ts";
import { ARGUS_DO_STEPS, ARGUS_DO_SECTION } from "../src/journeys/argusDoJourney.ts";
import { ARGUS_PAGES } from "../src/journeys/content/argusPages.ts";
import {
  DO_CHANGE_PLACEHOLDER, permissionButtons, PERMISSIONS_TITLE, MODE_LABELS, REFUND_NOTE, LIMIT_WORDS,
} from "../src/lib/argusDo.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const INDEX = JSON.parse(read("src/help/helpIndex.json"));
const SCREENS = [
  "src/components/argus/do/ArgusDoParts.tsx", "src/components/argus/do/ArgusDoChat.tsx", "src/components/argus/AskArgusPanel.tsx",
  "src/components/IconRail.tsx", "src/components/ida/IdaParts.tsx",
  "src/components/argus/do/ArgusDailySummary.tsx", "src/pages/argus/ArgusPermissionsPage.tsx", "src/pages/argus/AskArgusPage.tsx",
  "src/components/argus/ArgusChatbot.tsx", "src/components/argus/do/ArgusDoCards.tsx",
].map(read).join("\n");
const steps = (journeyProduct, id) => ALL_JOURNEYS.find((j) => j.product === journeyProduct).steps.find((s) => s.id === id);

/** Every hook a selector names: [data-tour="x"], [data-rule="k"] [data-rule-select], a[href='...']. */
function hooks(selector) {
  return selector.split(",").map((s) => s.trim()).flatMap((one) => [...one.matchAll(/\[([a-z-]+)(?:="([^"]+)")?\]/g)].map((m) => ({ attr: m[1], value: m[2] ?? null })));
}
function drawn({ attr, value }) {
  // The proposal job's cards draw data-tour="argus-do-card-<kind>" from the card's kind (ArgusDoCards.tsx).
  if (attr === "data-tour" && value && value.startsWith("argus-do-card-")) {
    return SCREENS.includes("data-tour={`argus-do-card-${card.kind}`}") && read("src/lib/argusDo.ts").includes(`"${value.slice("argus-do-card-".length)}"`);
  }
  if (attr === "data-rule" && value) return /data-rule=\{rule\.kind\}/.test(SCREENS);
  if (value) return SCREENS.includes(`${attr}="${value}"`);
  return SCREENS.includes(attr);
}

describe("1. the topics and their three ways in", () => {
  test("Ask IDA to do it: the section of Ask IDA's walkthrough (11 Nov 2026), Tour and Self Guided", () => {
    const t = topicById("ask-argus-do-it");
    // ARGUS runs the business (9 Nov 2026): Make a proposal by asking ARGUS is its second stop.
    assert.deepEqual(t.tour, ["argusdo.ask", "argusdo.proposal"]);
    assert.deepEqual(t.selfGuided, ["argusdo.ask", "argusdo.proposal"]);
    const p = steps("ida", "argusdo.proposal");
    assert.ok(p, "the proposal step is in Ask IDA's journey");
    assert.equal(p.sectionLabel, ARGUS_DO_SECTION);
    assert.ok(p.onPage.length >= 4 && p.doIt.length >= 3);
    assert.deepEqual(topicById("quotes-proposals").tour.includes("argusdo.proposal"), true, "the Proposals How To tours it too");
    const s = steps("ida", "argusdo.ask");
    assert.ok(s, "the step is in Ask IDA's journey");
    assert.equal(s.sectionLabel, ARGUS_DO_SECTION);
    assert.ok(s.onPage.length >= 5 && s.doIt.length >= 3);
  });
  test("What IDA may do: its Settings row is its own step, with a Tour and a Self Guided", () => {
    const t = topicById("argus-permissions");
    assert.deepEqual(t.tour, ["settings.argus_permissions"]);
    const s = steps("settings", "settings.argus_permissions");
    assert.ok(s, "the Settings walkthrough has the row");
    assert.equal(s.route, "/app/services/argus_settings?view=permissions");
    assert.ok(s.onPage.length >= 3 && s.doIt.length >= 3);
    assert.equal(ARGUS_PAGES.argus_permissions.title, PERMISSIONS_TITLE);
  });
  test("both are in the help index as topics, with Open going to their page", () => {
    for (const [id, route] of [["ask-argus-do-it", "/app/services/argus_chat?view=new"], ["argus-permissions", "/app/services/argus_settings?view=permissions"]]) {
      const e = INDEX.entries.find((x) => x.id === `topic:${id}`);
      assert.ok(e, id);
      assert.equal(e.route, route);
    }
  });
});

describe("2. every place they point at is on the screens", () => {
  test("each Tour stop and Self Guided step's hook is drawn by the screens", () => {
    const all = [...ARGUS_DO_STEPS, steps("settings", "settings.argus_permissions")];
    const missing = [];
    for (const s of all) {
      for (const stop of [...(s.onPage || []), ...(s.doIt || [])]) {
        const hs = hooks(stop.targetSelector || "");
        if (!hs.length) continue;
        // A list of fallbacks is fine when its first choice is drawn.
        const first = hooks(stop.targetSelector.split(",")[0]);
        for (const h of first) if (!drawn(h)) missing.push(`${s.id}: ${stop.title}: ${h.attr}${h.value ? `="${h.value}"` : ""}`);
      }
    }
    assert.deepEqual(missing, []);
  });
});

describe("3. the practice never allows, saves or sends", () => {
  test("no Self Guided step waits for a click on Allow, Always, No, Do it, Turn it on, Undo or Save", () => {
    const all = [...ARGUS_DO_STEPS, steps("settings", "settings.argus_permissions")].flatMap((s) => s.doIt || []);
    const clicks = all.filter((d) => d.advance === "click").map((d) => d.targetSelector);
    assert.deepEqual(clicks, ['[data-tour="argus-do-send"]', '[data-tour="argus-do-send"]'], "only Send, after typing (a question; the proposal ask)");
    // The proposal practice stops at the first card: nothing is added, made or sent.
    assert.match(ARGUS_DO_STEPS[1].doIt.at(-1).body, /presses nothing, so no customer is added and no proposal is made/);
    for (const d of ARGUS_DO_STEPS[1].doIt) assert.doesNotMatch(d.targetSelector, /data-card-|argus-do-card-/);
    for (const d of all) assert.doesNotMatch(d.targetSelector, /data-do-choice|data-do-suggest|data-do-undo|data-rule-save|data-summary-allow/);
    assert.match(ARGUS_DO_STEPS[0].doIt.at(-1).body, /presses none of them/);
    assert.match(steps("settings", "settings.argus_permissions").doIt.at(-1).body, /saves nothing/);
  });
});

describe("4. the How To says the screens' words", () => {
  const words = (id) => topicById(id).sections.flatMap((s) => [...(s.text || []), ...(s.steps || [])]).join(" ");
  test("Ask IDA to do it", () => {
    const w = words("ask-argus-do-it");
    // 9 Nov 2026: every Ask ARGUS is a new chat; Start over is gone (replace means delete).
    // 11 Nov 2026: the chat is Ask IDA (approved mockup); its lists name the chats, newest first.
    for (const say of ["Ask IDA", "IDA Basic", "IDA Advanced", ...permissionButtons({ kind: "send.campaign", alwaysLabel: "x" }).filter((b) => b.key !== "always").map((b) => b.label), "Send the change", "Show me first", "Do it", "Turn it on", "Open it", "Undo (until it sends)", "+ New chat", "IDA, this morning", "Or tell me what to change", "Nothing was done"]) {
      assert.ok(w.includes(say), `the How To says "${say}"`);
    }
    assert.ok(!w.includes("Start over") && !w.includes("same conversation"), "the old one-conversation words are gone");
    assert.ok(DO_CHANGE_PLACEHOLDER.startsWith("Or tell me what to change"));
    for (const say of ["Send the change", "Show me first", "Turn it on", "IDA, this morning"]) assert.ok(SCREENS.includes(say) || read("src/lib/argusDo.ts").includes(say), `the screens say "${say}"`);
    assert.ok(read("src/lib/askIda.ts").includes('NEW_CHAT_LABEL = "+ New chat"'), "the screens say + New chat");
  });
  test("What IDA may do (plan 1.9, 11 Nov 2026: was What ARGUS may do)", () => {
    const w = words("argus-permissions");
    for (const say of [PERMISSIONS_TITLE, MODE_LABELS.always, MODE_LABELS.ask, MODE_LABELS.never, REFUND_NOTE, "Kind of work", "IDA may", "Limit", "Saved.", "Default", LIMIT_WORDS.maxRecipients.before, "a day"]) {
      assert.ok(w.includes(say), `the How To says "${say}"`);
    }
  });
});
