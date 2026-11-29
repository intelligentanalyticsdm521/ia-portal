// test/help-engine-finish-words.test.mjs - Help engine rule, PBP-20 and PBP-42 (page-by-page pre-walk items 20
// and 42; decided 28 Nov 2026): "the last step's words say Finish."
//
// What was seen: Billing Self Guided step 8 said "Click Finish when you have" on a Next button when run from
// Help > Billing; Jobs step 8 said "Click Next to carry on" beside Finish; "Press Next" on a Finish button on
// the last Self Guided step of Your Call list, Sending limits, Business Profile, Bring your current site over,
// Your free website, Drafts from your AI apps, Digital Presence Insights and STELLA Insights.
//
// Why: a step is written once and runs in three lengths (the whole walkthrough, one section, one page), so it
// is the last step in one run and a middle step in another. The engine fits the words to the button
// (lib/tourWords.ts buttonWords), in both runners; a button of the page itself is never renamed.
//
// MUTATION-TESTED 28 Nov 2026 (each change -> this file -> restored):
//   buttonWords returning the text unchanged                                  -> tests 1, 3, 4, 5 red
//   the (?!:) guard taken off NEXT                                            -> test 2 red
//   the Self Guided card drawing step.body, not buttonWords(step.body, ...)   -> test 5 red
//   the Tour card drawing step.body                                           -> test 6 red
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buttonWords, stepButtonLabel } from "../src/lib/tourWords.ts";
import { ALL_JOURNEYS, journeyToInteractive, journeyToTour, doableSteps } from "../src/journeys/index.ts";
import { installDom, bundleForDom, MOUNT_SOURCE } from "./helpers/domBundle.mjs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const WALK_NEXT = /\b(Press|Click|press|click) Next\b(?!:)/;
const WALK_FINISH = /\b(Press|Click|press|click) Finish\b/;

test("1. the last step says Finish, every other step says Next", () => {
  assert.equal(buttonWords("Nothing was saved. Click Next.", true), "Nothing was saved. Click Finish.");
  assert.equal(buttonWords("This practice opens nothing: press Next.", true), "This practice opens nothing: press Finish.");
  assert.equal(buttonWords("Press Next to finish.", true), "Press Finish.", "no 'Press Finish to finish'");
  assert.equal(buttonWords("Or click Next to finish; nothing is saved.", true), "Or click Finish; nothing is saved.");
  assert.equal(buttonWords("For practice, press Cancel. Click Finish when you have.", false), "For practice, press Cancel. Click Next when you have.");
  assert.equal(buttonWords("Press Next to finish.", false), "Press Next.");
  assert.equal(buttonWords("Press Finish when you're done.", false), "Press Next when you're done.");
  assert.equal(buttonWords("Click Next.", false), "Click Next.", "a middle step that says Next is left alone");
  assert.equal(buttonWords("Click Finish.", true), "Click Finish.");
  assert.equal(buttonWords("This practice stops here: press Cancel, then Next.", true), "This practice stops here: press Cancel, then Finish.");
  assert.equal(buttonWords("Press Cancel, then Finish.", false), "Press Cancel, then Next.");
  assert.equal(buttonWords(undefined, true), undefined);
  assert.equal(stepButtonLabel(true), "Finish");
  assert.equal(stepButtonLabel(false), "Next");
});

test("2. a button of the page itself is never renamed", () => {
  for (const own of [
    "Click Next: what and when.",                       // the New job window's own button
    "Press Next: choose a template shows only header templates.",
    "Home shows Finish setup, start there.",
    "It goes away when you press Save & Finish.",
    "Back and Next step through the pages.",
    "Previous and Next move through the list.",
    "Next to the name is its status.",
    "Next 30 days and Next 90 days.",
  ]) {
    assert.equal(buttonWords(own, true), own, own);
    assert.equal(buttonWords(own, false), own, own);
  }
});

// Every run a person can start: the whole walkthrough, each section, each page.
function selfRuns() {
  const runs = [];
  for (const j of ALL_JOURNEYS) {
    const doable = doableSteps(j);
    if (!doable.length) continue;
    runs.push({ name: `${j.product} (whole)`, flow: journeyToInteractive(j) });
    for (const label of [...new Set(doable.map((s) => s.sectionLabel))]) {
      runs.push({ name: `${j.product} > ${label}`, flow: journeyToInteractive(j, doable.find((s) => s.sectionLabel === label).id, "section") });
    }
    for (const s of doable) runs.push({ name: `${j.product} > ${s.id}`, flow: journeyToInteractive(j, s.id, "page") });
  }
  return runs;
}

test("3. Self Guided, every run (whole, each section, each page): the last step never says Next, no other step says Finish", () => {
  const runs = selfRuns();
  assert.ok(runs.length > 150, `${runs.length} runs`);
  let fixedLast = 0, fixedMiddle = 0;
  for (const { name, flow } of runs) {
    flow.steps.forEach((s, i) => {
      const last = i === flow.steps.length - 1;
      for (const raw of [s.body, s.whenMissing].filter(Boolean)) {
        const shown = buttonWords(raw, last);
        if (last) {
          if (WALK_NEXT.test(raw)) fixedLast += 1;
          assert.doesNotMatch(shown, WALK_NEXT, `${name}, last step "${s.title}": ${shown}`);
        } else {
          if (WALK_FINISH.test(raw)) fixedMiddle += 1;
          assert.doesNotMatch(shown, WALK_FINISH, `${name}, step ${i + 1} "${s.title}": ${shown}`);
        }
      }
    });
  }
  // The defect was real: these are the runs whose written words named the wrong button.
  assert.ok(fixedLast > 50, `${fixedLast} last steps said Next beside Finish`);
  assert.ok(fixedMiddle > 5, `${fixedMiddle} middle steps said Finish beside Next`);
});

test("4. Tour, every run: the last stop never says Press Next", () => {
  let fixed = 0;
  for (const j of ALL_JOURNEYS) {
    const runs = [journeyToTour(j), ...[...new Set(j.steps.map((s) => s.sectionLabel))].map((l) => journeyToTour(j, j.steps.find((s) => s.sectionLabel === l).id, "section")), ...j.steps.map((s) => journeyToTour(j, s.id, "page"))];
    for (const t of runs) {
      const s = t.steps[t.steps.length - 1];
      for (const raw of [s.body, s.whenMissing].filter(Boolean)) {
        if (WALK_NEXT.test(raw)) fixed += 1;
        assert.doesNotMatch(buttonWords(raw, true), WALK_NEXT, `${t.id}: ${raw}`);
      }
    }
  }
  assert.ok(fixed > 0, `${fixed} last Tour stops said Press Next beside Finish`);
});

// ── The real runners, drawn ─────────────────────────────────────────────────
const dom = installDom("http://localhost/app");
let ui;
before(async () => {
  ui = await bundleForDom({
    entry: `${MOUNT_SOURCE}
      import { MemoryRouter } from "react-router-dom";
      import { InteractiveWalkthroughRunner } from "./src/components/walkthroughs/InteractiveWalkthroughRunner.tsx";
      import { GuidedTour } from "./src/components/GuidedTour.tsx";
      export function selfGuided(flow) {
        return createElement(MemoryRouter, { initialEntries: ["/app"] },
          createElement("button", { "data-target-here": "" }, "Target"),
          createElement(InteractiveWalkthroughRunner, { flow, open: true, onClose: () => {} }));
      }
      export function tour(def) {
        return createElement(MemoryRouter, { initialEntries: ["/app"] },
          createElement("button", { "data-target-here": "" }, "Target"),
          createElement(GuidedTour, { tour: def, open: true, onClose: () => {}, persistOnFinish: false }));
      }
    `,
    stubs: {
      "lib/routeMatch": "export function atRoute() { return true; }",
      "hooks/useSparkApi": "export function useSparkApi() { return { ready: false, post: async () => ({}) }; }",
    },
  });
});
after(() => { dom.window.close(); });
const wait = (ms) => ui.act(async () => { await new Promise((r) => setTimeout(r, ms)); });
const press = (el) => ui.act(async () => { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); });
const button = (host, label) => [...host.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(label));

test("5. Self Guided, drawn: a middle step written with Finish shows Next, the last step written with Next shows Finish", async () => {
  const flow = {
    id: "finish-words", product: "oliver", title: "Billing: Self Guided", oneLiner: "", estimatedMinutes: 1,
    steps: [
      { targetSelector: "[data-target-here]", title: "Stop here: Cancel", body: "For practice, press Cancel. Click Finish when you have.", advance: "next", waitForMs: 200 },
      { targetSelector: "[data-nowhere]", title: "Leave without saving", body: "Nothing was saved. Click Next.", advance: "next", waitForMs: 200, whenMissing: "The drawer is closed. Press Next." },
    ],
  };
  const v = ui.mountNode(ui.selfGuided(flow));
  await wait(60);
  assert.equal(v.host.querySelector("[data-walk-body]").textContent, "For practice, press Cancel. Click Next when you have.");
  assert.ok(button(v.host, "Next"), "the button says Next");
  await press(button(v.host, "Next"));
  await wait(400);
  assert.equal(v.host.querySelector("[data-walk-body]").textContent, "Nothing was saved. Click Finish.");
  const note = v.host.querySelector("[data-walk-when-missing]").textContent;
  assert.match(note, /The drawer is closed\. Press Finish\. Click Finish to end the walkthrough\./);
  assert.doesNotMatch(v.host.textContent, /Click Next to carry on/, "no 'Click Next to carry on' beside Finish (Jobs step 8)");
  assert.ok(button(v.host, "Finish"), "the button says Finish");
  v.unmount();
});

test("6. Tour, drawn: the last stop's words say Finish", async () => {
  const def = { id: "finish-words-tour", title: "Ledger & Reporting: Tour", steps: [
    { title: "Four steps", body: "Nothing comes over until you press Bring it all in.", placement: "center" },
    { title: "Do the totals match?", body: "Read the totals. Press Next.", targetSelector: "[data-nowhere-at-all]", whenMissing: "Open the tab to see them. Press Next." },
  ] };
  const v = ui.mountNode(ui.tour(def));
  await wait(60);
  await press(button(v.host, "Next"));
  await wait(4300); // the Tour looks for a missing target for 4 s before it shows the card with its note
  assert.equal(v.host.querySelector("[data-tour-body]").textContent, "Read the totals. Press Finish.");
  assert.equal(v.host.querySelector("[data-tour-when-missing]").textContent.trim(), "Open the tab to see them. Press Finish.");
  assert.ok(button(v.host, "Finish"));
  v.unmount();
});

test("7. the engine's own notes use the button's label (source)", () => {
  const self = read("src/components/walkthroughs/InteractiveWalkthroughRunner.tsx");
  assert.match(self, /const buttonLabel = stepButtonLabel\(isLast\);/);
  assert.match(self, /Click <span className="font-semibold">\{buttonLabel\}<\/span> \{isLast \? "to end the walkthrough" : "to carry on"\}\./);
  assert.match(self, /\{buttonWords\(advanceCopy, isLast\)\} \{isLast \? "to finish" : "to continue"\}/);
  assert.doesNotMatch(self, /<span className="font-semibold">Next<\/span>/, "no hard-coded Next in a note");
});
