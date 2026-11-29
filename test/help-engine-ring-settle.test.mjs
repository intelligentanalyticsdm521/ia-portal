// test/help-engine-ring-settle.test.mjs - N-HELP-RING-SETTLE (found by the base-structure builder on SPARK
// Campaigns during Self Guided, 28 Nov 2026; the engine is the Help wave's):
//   a. the ring is briefly drawn in the wrong place
//   b. the "can't find that control" card stays up after the control appears
//   c. the Self Guided box covers the field it points at   (placement: help-engine-box-placement.test.mjs)
//
// Fixes (components/walkthroughs/InteractiveWalkthroughRunner.tsx, components/GuidedTour.tsx):
//   a. a new step gets a new ring element (it never slides in from the last step's place); a step whose own
//      target is not there yet waits SELF_FALLBACK_GRACE_MS before lighting a fallback; the Tour draws no
//      ring while a stop is still looking for its target
//   b. once the control appears, the note comes down, the control is lit and the step waits for the click
//
// MUTATION-TESTED 28 Nov 2026: the `if (el && gaveUp) { findAndWire(); return; }` line taken out -> test 1 red;
// the fallback grace taken out -> test 2 red; the ring's key back to one element for both states -> test 3 red. Restored, green.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installDom, bundleForDom, MOUNT_SOURCE } from "./helpers/domBundle.mjs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const dom = installDom("http://localhost/app");
let ui;
before(async () => {
  ui = await bundleForDom({
    entry: `${MOUNT_SOURCE}
      import { MemoryRouter } from "react-router-dom";
      import { InteractiveWalkthroughRunner, SELF_FALLBACK_GRACE_MS } from "./src/components/walkthroughs/InteractiveWalkthroughRunner.tsx";
      export { SELF_FALLBACK_GRACE_MS };
      export function runner(flow) {
        return createElement(MemoryRouter, { initialEntries: ["/app"] },
          createElement("div", { "data-page": "" }),
          createElement(InteractiveWalkthroughRunner, { flow, open: true, onClose: () => {} }));
      }
    `,
    stubs: { "lib/routeMatch": "export function atRoute() { return true; }" },
  });
});
after(() => { dom.window.close(); });
const wait = (ms) => ui.act(async () => { await new Promise((r) => setTimeout(r, ms)); });
const add = (host, attr) => { const b = document.createElement("button"); b.setAttribute(attr, ""); b.textContent = attr; host.querySelector("[data-page]").appendChild(b); return b; };
const flow = (steps) => ({ id: "ring-settle", product: "spark", title: "Campaigns: Self Guided", oneLiner: "", estimatedMinutes: 1, steps });

test("1. the control appears after the can't-find card: the note comes down and its click moves the walk on", async () => {
  const v = ui.mountNode(ui.runner(flow([
    { targetSelector: "[data-late]", title: "Name the campaign", body: "Click the name box.", advance: "click", waitForMs: 200 },
    { targetSelector: "[data-late]", title: "Second", body: "Two.", advance: "next", waitForMs: 200 },
  ])));
  await wait(450);
  assert.match(v.host.textContent, /I can't find that control on this screen/, "the card says it cannot find it");
  const late = add(v.host, "data-late");
  await wait(600); // two ticks
  assert.doesNotMatch(v.host.textContent, /I can't find that control/, "the note is gone once the control is there");
  assert.match(v.host.textContent, /Click the highlighted element to continue/);
  await ui.act(async () => { late.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); });
  await wait(400);
  await wait(300); // 29 Nov 2026: the next card waits for its target to settle (SETTLE_GAP_MS), after the step has drawn
  assert.match(v.host.textContent, /2 of 2/, "the click was heard");
  v.unmount();
});

test("2. only a fallback is on the page: the step waits for its own target before it lights the fallback", async () => {
  const v = ui.mountNode(ui.runner(flow([
    { targetSelector: "[data-own], [data-fallback]", title: "The name box", body: "Click it.", advance: "click", waitForMs: 4000 },
  ])));
  add(v.host, "data-fallback");
  await wait(300);
  assert.doesNotMatch(v.host.textContent, /The name box/, "no card yet: it is not drawn on the fallback at once");
  add(v.host, "data-own");
  await wait(200);
  assert.match(v.host.textContent, /The name box/, "its own target arrived: the card shows");
  v.unmount();
  const w = ui.mountNode(ui.runner(flow([
    { targetSelector: "[data-own2], [data-fallback2]", title: "Fallback only", body: "Click it.", advance: "click", waitForMs: 4000 },
  ])));
  add(w.host, "data-fallback2");
  await wait(ui.SELF_FALLBACK_GRACE_MS + 300);
  assert.match(w.host.textContent, /Fallback only/, "after the wait the fallback is lit, as before");
  w.unmount();
});

test("3. a new step draws a new ring, and the Tour draws no ring while a stop is looking (source)", () => {
  const self = read("src/components/walkthroughs/InteractiveWalkthroughRunner.tsx");
  // The ring and the plain dim are two elements: one element switched between `inset: 0` and top/left lost its
  // top and left (seen on the review host, Settings > IDA stop 3: the ring sat at the corner of the screen).
  assert.match(self, /<div key=\{`\$\{stepIdx\}:\$\{targetRect \? "ring" : "dim"\}`\} style=\{spotlightStyle\} data-walk-ring=/);
  const tour = read("src/components/GuidedTour.tsx");
  assert.match(tour, /<div key=\{`\$\{stepIdx\}:\$\{ready && targetRect \? "ring" : "dim"\}`\} style=\{spotlightStyle\} data-tour-ring=/);
  assert.match(tour, /const spotlightStyle: React\.CSSProperties = ready && targetRect \? \{/);
});

test("4. the Tour's ring follows its target for as long as the stop is open (only scrolling into view is limited to the first seconds)", () => {
  const tour = read("src/components/GuidedTour.tsx");
  assert.match(tour, /const followStop = window\.setTimeout\(\(\) => \{ mayScroll = false; \}, TARGET_FOLLOW_MS\);/);
  assert.doesNotMatch(tour, /setTimeout\(\(\) => clearInterval\(followTimer\), TARGET_FOLLOW_MS\)/, "the follow is not switched off after six seconds");
  assert.match(tour, /if \(mayScroll && \(off \|\| offSide\) && followScrolls < 3\)/);
  assert.match(tour, /clearInterval\(followTimer\);/, "it stops with the stop");
});
