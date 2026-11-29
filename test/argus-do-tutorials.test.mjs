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
import { IDA_AGENTS, IDA_PRODUCTS, OWNER_ALWAYS_NOTE, idaTabRoute } from "../src/lib/idaSettings.ts";
import {
  DO_CHANGE_PLACEHOLDER, permissionButtons, PERMISSIONS_TITLE, MODE_LABELS,
} from "../src/lib/argusDo.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const INDEX = JSON.parse(read("src/help/helpIndex.json"));
const SCREENS = [
  "src/components/argus/do/ArgusDoParts.tsx", "src/components/argus/do/ArgusDoChat.tsx", "src/components/argus/AskArgusPanel.tsx",
  "src/components/IconRail.tsx", "src/components/ida/IdaParts.tsx",
  "src/components/argus/do/ArgusDailySummary.tsx", "src/pages/ida/IdaPermissionsView.tsx", "src/pages/ida/IdaSettingsPage.tsx", "src/pages/argus/AskArgusPage.tsx",
  "src/components/argus/ArgusChatbot.tsx", "src/components/argus/do/ArgusDoCards.tsx",
  // PLAN_IDA_WORK 7.6 (16 Nov 2026): the website change card.
  "src/components/argus/do/WebsiteChangeCard.tsx",
  // 17 Nov 2026 ("Your IDA, working in a client's business", Request 1): the consultant's cards, the owner's card and Needs you.
  "src/components/ida/InClientCards.tsx", "src/components/ida/IdaNeedsYou.tsx",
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
  if (attr === "data-rule" && value) return /data-rule=\{line\.kind\}/.test(SCREENS);
  // Settings > IDA (11 Nov 2026): a product block's toggle is drawn from its list.
  if (attr === "data-ida-product-toggle" && value) return SCREENS.includes("data-ida-product-toggle={block.product}") && IDA_PRODUCTS.includes(value);
  // 12 Nov 2026: no tab strip; the Settings menu draws each page's row (SubNav data-subnav-group={sid ...}).
  if (attr === "data-subnav-group" && value) return read("src/components/SubNav.tsx").includes("data-subnav-group={sid || group.label || undefined}") && value === "settings_ida";
  if (attr === "data-ida-job" && value) return SCREENS.includes("data-ida-job={c.key}");
  // 29 Nov 2026: the agent cards draw data-ida-agent={a} over IDA_AGENTS (the Business Manager card is the literal "ida").
  if (attr === "data-ida-agent" && value && value !== "ida") return SCREENS.includes("data-ida-agent={a}") && IDA_AGENTS.includes(value);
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
  test("What IDA may do: Settings > IDA's row is its own step, with a Tour and a Self Guided (11 Nov 2026)", () => {
    const t = topicById("argus-permissions");
    assert.equal(t.title, PERMISSIONS_TITLE);
    assert.deepEqual(t.tour, ["settings.ida_settings"]);
    assert.deepEqual(t.selfGuided, ["settings.ida_settings"]);
    const s = steps("settings", "settings.ida_settings");
    assert.ok(s, "the Settings walkthrough has the row");
    assert.equal(s.route, "/app/services/argus_settings?view=ida&tab=do");
    assert.ok(s.onPage.length >= 5 && s.doIt.length >= 3);
    assert.equal(ARGUS_PAGES.argus_permissions, undefined, "the old row's copy is gone with the row");
    // The agents: Settings > IDA > Agents is its own step too.
    const a = steps("settings", "settings.ida_agents");
    assert.ok(a && a.route === "/app/services/argus_settings?view=ida&tab=agents" && a.onPage.length >= 2 && a.doIt.length >= 1);
  });
  test("both are in the help index as topics, with Open going to their page", () => {
    for (const [id, route] of [["ask-argus-do-it", "/app/services/argus_chat?view=new"], ["argus-permissions", "/app/services/argus_settings?view=ida&tab=do"]]) {
      const e = INDEX.entries.find((x) => x.id === `topic:${id}`);
      assert.ok(e, id);
      assert.equal(e.route, route);
    }
  });
});

describe("2. every place they point at is on the screens", () => {
  test("each Tour stop and Self Guided step's hook is drawn by the screens", () => {
    const all = [...ARGUS_DO_STEPS, steps("settings", "settings.ida_settings"), steps("settings", "settings.ida_agents")];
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
    const all = [...ARGUS_DO_STEPS, steps("settings", "settings.ida_settings"), steps("settings", "settings.ida_agents")].flatMap((s) => s.doIt || []);
    const clicks = all.filter((d) => d.advance === "click").map((d) => d.targetSelector);
    // Send, after typing (a question; the proposal ask; the website change ask, 7.6; the consultant's question in a client's
    // business, 17 Nov 2026); on Settings > IDA only opening ARION, the What IDA did row and a job's page.
    assert.deepEqual(clicks, ['[data-tour="argus-do-send"]', '[data-tour="argus-do-send"]', '[data-tour="argus-do-send"]', '[data-tour="argus-do-send"]', '[data-ida-product-toggle="arion"]', `a[href='${idaTabRoute("log")}']`, '[data-ida-job="arion.social"] a']);
    for (const d of all) assert.doesNotMatch(d.targetSelector, /data-rule-mode-button|data-rule-seg\]|data-rule-max/, "the practice never picks a mode or types a limit");
    // The proposal practice stops at the first card: nothing is added, made or sent.
    assert.match(ARGUS_DO_STEPS[1].doIt.at(-1).body, /presses nothing, so no customer is added and no proposal is made/);
    for (const d of ARGUS_DO_STEPS[1].doIt) assert.doesNotMatch(d.targetSelector, /data-card-|argus-do-card-/);
    for (const d of all) assert.doesNotMatch(d.targetSelector, /data-do-choice|data-do-suggest|data-do-undo|data-rule-save|data-summary-allow/);
    assert.match(ARGUS_DO_STEPS[0].doIt.at(-1).body, /presses none of them/);
    assert.match(steps("settings", "settings.ida_settings").doIt.at(-1).body, /saves nothing/);
    // 7.6: the website practice stops at the change card and never presses Approve.
    const web = ARGUS_DO_STEPS.find((x) => x.id === "argusdo.website");
    assert.match(web.doIt.at(-1).body, /presses nothing, so nothing changes on your website/);
    for (const d of web.doIt) assert.doesNotMatch(d.targetSelector, /ida-website-approve|ida-website-buttons|data-do-choice/);
    // 17 Nov 2026 ("Your IDA, working in a client's business"): the consultant's practice asks a question and adds nobody;
    // the owner's practice reads the card and never presses Approve, the second yes, Decline or Take it back.
    const inClient = ARGUS_DO_STEPS.find((x) => x.id === "argusdo.in_client");
    const owner = ARGUS_DO_STEPS.find((x) => x.id === "argusdo.owner_approval");
    assert.match(inClient.doIt.at(-1).body, /adds nobody and sends nothing/);
    assert.match(owner.doIt.at(-1).body, /presses nothing, so nothing is approved or declined/);
    assert.deepEqual(owner.doIt.map((d) => d.advance), ["next", "next"]);
    for (const d of [...inClient.doIt, ...owner.doIt]) assert.doesNotMatch(d.targetSelector, /data-ida-owner-choice|data-do-take-back|data-ida-needs-take-back|data-ida-owner-decline/);
  });
});

describe("4. the How To says the screens' words", () => {
  const words = (id) => topicById(id).sections.flatMap((s) => [...(s.text || []), ...(s.steps || [])]).join(" ");
  test("Ask IDA to do it", () => {
    const w = words("ask-argus-do-it");
    // 9 Nov 2026: every Ask ARGUS is a new chat; Start over is gone (replace means delete).
    // 11 Nov 2026: the chat is Ask IDA (approved mockup); its lists name the chats, newest first.
    for (const say of ["Ask IDA", "IDA Basic", "IDA Advanced", ...permissionButtons({ kind: "send.campaign", alwaysLabel: "x" }).filter((b) => b.key !== "always").map((b) => b.label), "Send the change", "Show me first", "Do it", "Turn it on", "Open it", "Undo (until it sends)", "+ New chat", "IDA, this morning", "Say yes or no, or ask something else", "Nothing was done"]) {
      assert.ok(w.includes(say), `the How To says "${say}"`);
    }
    assert.ok(!w.includes("Start over") && !w.includes("same conversation"), "the old one-conversation words are gone");
    assert.ok(DO_CHANGE_PLACEHOLDER.startsWith("Say yes or no, or ask something else"));
    for (const say of ["Send the change", "Show me first", "Turn it on", "IDA, this morning"]) assert.ok(SCREENS.includes(say) || read("src/lib/argusDo.ts").includes(say), `the screens say "${say}"`);
    assert.ok(read("src/lib/askIda.ts").includes('NEW_CHAT_LABEL = "+ New chat"'), "the screens say + New chat");
  });
  test("What IDA may do (Settings > IDA, 11 Nov 2026)", () => {
    const w = words("argus-permissions");
    for (const say of [PERMISSIONS_TITLE, MODE_LABELS.always, MODE_LABELS.ask, MODE_LABELS.never, "Area", "What IDA can do", "Allowed", "Limit", "Saved.", "Default", "Coming", "Save", "most people per send", "per day"]) {
      assert.ok(w.includes(say), `the How To says "${say}"`);
    }
    for (const say of ["users and sign-in", "deleting data", "paying out of the bank", "plans and billing"]) {
      assert.ok(w.includes(say) && OWNER_ALWAYS_NOTE.includes(say), `the How To and the page say "${say}"`);
    }
    assert.ok(!w.includes("Kind of work"), "the old table's words are gone");
  });
});
