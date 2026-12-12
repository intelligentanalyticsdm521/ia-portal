// test/help-engine-box-placement.test.mjs - Help engine rule, PBP-15 and PBP-32 (page-by-page pre-walk items
// 15 and 32; decided 28 Nov 2026 from the software's own no-overlap rule): "a Self Guided box sits beside what
// it points at, never over it; one rule in the engine."
//
// What was seen: Jobs step 2 (the box covered all but two rows of the customer results), Jobs step 5 ("close
// this window" while the box sat on the window's X), Quotes & Proposals step 3 (the box covered Add from your
// service catalog, which the step names) and step 6 (the box covered the Recent customers), Invoices step 3,
// Pay estimate steps 1 and 2, Insights step 5, and Settings > IDA Tour stops 21 and 23.
//
// The rule (components/walkthroughs/placeTooltip.ts), used by BOTH runners:
//   1. a side is tried at three places along the target's edge (start, middle, end), not one
//   2. `avoid`: boxes the step names with `keepClear` (the results list under a search box, the button the
//      words name, the window's X) are kept clear too
//   3. when no spot is clean, the spot that covers the LEAST of the target wins (it used to be the first
//      spot that fit on screen, however much of the target it covered)
//
// MUTATION-TESTED 28 Nov 2026 (each change -> this file -> restored):
//   placeTooltip ignoring `avoid` (onAvoid = 0)                         -> tests 2, 3 red
//   only the edge's start tried (alongX = [clampL(t.left)])             -> test 4 red
//   least-overlap replaced by "first spot on screen" (break at once)     -> tests 2, 3, 4, 5 red
//   GuidedTour not passing `avoid` to placeTooltip                      -> test 7 red
//   the Self Guided tick not reading keepClear                          -> test 7 red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { boxesChanged, coverCost, keepClearBoxes, overlapArea, placeTooltip } from "../src/components/walkthroughs/placeTooltip.ts";
import { ALL_JOURNEYS } from "../src/journeys/index.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const VW = 1366, VH = 768, W = 320, H = 240;
const box = (left, top, right, bottom) => ({ left, top, right, bottom });
const place = (o) => placeTooltip({ width: W, height: H, viewportWidth: VW, viewportHeight: VH, ...o });
const covers = (c, b, h = H) => overlapArea(c, W, h, b);

test("1. a clean preferred side is still used, at the target's start (nothing changes for a simple stop)", () => {
  const t = box(400, 200, 560, 236);
  assert.deepEqual(place({ targetRect: t, placement: "bottom" }), { top: 248, left: 400, width: W });
  assert.deepEqual(place({ targetRect: t, placement: "right" }), { top: 200, left: 572, width: W });
  assert.equal(place({ targetRect: null }), null, "no target: the caller centres the card");
  assert.equal(place({ targetRect: t, placement: "center" }), null);
});

test("2. Jobs step 2: the results list under a search box is kept clear (the box sat on the customer results)", () => {
  // A search box in a window, its results open under it; the step asks for the card under the box.
  const search = box(300, 200, 760, 240);
  const results = box(300, 244, 760, 620);
  const before = place({ targetRect: search, placement: "bottom" });
  assert.ok(covers(before, results) > 0, "without keepClear the card sits on the results (the defect)");
  const after = place({ targetRect: search, placement: "bottom", avoid: [results] });
  assert.equal(covers(after, results), 0, "with keepClear it does not");
  assert.equal(covers(after, search), 0, "and it is still off the search box itself");
});

test("3. Quotes step 3: the button the words name, above the target, is kept clear", () => {
  // "Pick a service from Add from your service catalog" sits above the lines the step lights; placement top.
  const lines = box(120, 420, 1246, 600);
  const catalog = box(120, 360, 520, 408);
  const before = place({ targetRect: lines, placement: "top" });
  assert.ok(covers(before, catalog) > 0, "the card covered the button the step names (the defect)");
  const after = place({ targetRect: lines, placement: "top", avoid: [catalog] });
  assert.equal(covers(after, catalog), 0);
  assert.equal(covers(after, lines), 0);
});

test("4. a side is tried at the start, the middle and the end of the target's edge", () => {
  // Under a wide target, the start is taken by something to keep clear; the end is free.
  const t = box(100, 100, 1200, 160);
  const taken = box(100, 170, 700, 500);
  const c = place({ targetRect: t, placement: "bottom", avoid: [taken] });
  assert.equal(c.top, 172, "still under the target, the side the step asked for");
  assert.equal(covers(c, taken), 0, "moved along the edge, clear of what it must not cover");
});

test("5. a target that fills the screen: the spot that covers the least of it (not the first that fits)", () => {
  const t = box(100, 60, 1266, 760);
  const c = place({ targetRect: t, placement: "bottom", height: 300 });
  const old = { top: Math.max(8, Math.min(t.bottom + 12, VH - 300 - 8)), left: 100 }; // the old fallback: clamp the preferred spot
  assert.ok(covers(c, t, 300) < covers(old, t, 300), `covers ${covers(c, t, 300)} of the target, the old spot covered ${covers(old, t, 300)}`);
  assert.ok(c.top >= 8 && c.left >= 8 && c.top + 300 <= VH - 8 && c.left + W <= VW - 8, "on screen");
  const corners = [{ top: VH - 308, left: VW - W - 8 }, { top: VH - 308, left: 8 }, { top: 8, left: VW - W - 8 }, { top: 8, left: 8 }];
  // 29 Nov 2026 (D-TOUR768-CRM-STOP72...): covering the target's head (its heading, TARGET_HEAD_PX) costs HEAD_WEIGHT times more,
  // so of the corners the one with the least COST wins: a bottom corner, over the target's lower part, not its heading.
  const cost = (k) => coverCost(k, W, 300, t);
  assert.equal(cost(c), Math.min(...corners.map(cost)), "the least-costly corner, not the first one");
  assert.ok(c.top > t.top + 120, "the card leaves the target's heading in view");
});

test("6. keepClear: only what is drawn counts, a bad selector is no box, and a tick redraws only on a real move", () => {
  const el = (r) => ({ getBoundingClientRect: () => r });
  const root = { querySelectorAll: (sel) => { if (sel === "bad[") throw new Error("syntax"); return [el({ top: 10, left: 20, right: 120, bottom: 60, width: 100, height: 50 }), el({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 })]; } };
  assert.deepEqual(keepClearBoxes("[data-x]", root), [{ top: 10, left: 20, right: 120, bottom: 60 }], "the box not drawn (0 x 0) is left out");
  assert.deepEqual(keepClearBoxes(undefined, root), []);
  assert.deepEqual(keepClearBoxes("bad[", root), []);
  const a = [box(1, 1, 5, 5)];
  assert.equal(boxesChanged(a, [box(1.4, 1, 5, 5)]), false, "under a pixel: no redraw");
  assert.equal(boxesChanged(a, [box(4, 1, 5, 5)]), true);
  assert.equal(boxesChanged(a, []), true, "the list closed");
});

test("7. both runners place their card with the same rule and read keepClear while the step is open", () => {
  const tour = read("src/components/GuidedTour.tsx");
  const self = read("src/components/walkthroughs/InteractiveWalkthroughRunner.tsx");
  for (const [name, src] of [["Tour", tour], ["Self Guided", self]]) {
    assert.match(src, /import \{ boxesChanged, keepClearBoxes, (overlapArea, )?placeTooltip, type Box, type Placement \} from "\.\/(walkthroughs\/)?placeTooltip";/, name);
    assert.match(src, /const boxes = keepClearBoxes\(step\.keepClear\);/, `${name} reads the step's keepClear`);
    assert.match(src, /placement: step\.placement as Placement \| undefined,\s*(pad,\s*)?avoid,/, `${name} passes it to placeTooltip`);
  }
  // Self Guided: the list opens AFTER the step is shown (the person types), so it is read on every tick.
  assert.match(self, /const track = window\.setInterval\(\(\) => \{\s*if \(cancelled\) return;\s*readAvoid\(\);/);
  assert.match(tour, /function followTick\(\) \{\s*if \(cancelled\) return;\s*readAvoid\(\);/);
});

test("8. keepClear reaches the runners from the content: a Tour stop and a Self Guided step both carry it", async () => {
  const { stepsToTourSteps, stepsToInteractiveSteps } = await import("../src/journeys/types.ts");
  const step = {
    id: "x.y", label: "Y", sectionLabel: "S", route: "/y",
    explain: { title: "T", body: "B", targetSelector: "[a]", keepClear: "[b]" },
    onPage: [{ title: "O", body: "B", targetSelector: "[c]", keepClear: "[d]" }],
    doIt: [{ targetSelector: "[e]", title: "D", body: "B", keepClear: "[f]" }],
  };
  assert.deepEqual(stepsToTourSteps([step]).map((s) => s.keepClear), ["[b]", "[d]"]);
  assert.deepEqual(stepsToInteractiveSteps([step]).map((s) => s.keepClear), ["[f]"]);
});

test("9. every keepClear in the content is a selector the browser can read (no typo ships silently)", () => {
  let n = 0;
  for (const j of ALL_JOURNEYS) for (const s of j.steps) {
    for (const stop of [s.explain, ...(s.onPage || []), ...(s.doIt || [])]) {
      if (!stop.keepClear) continue;
      n += 1;
      assert.match(stop.keepClear, /^(\s*[\w#.\-[\]="' :()>~+*]+\s*)(,\s*[\w#.\-[\]="' :()>~+*]+\s*)*$/, `${s.id}: ${stop.keepClear}`);
    }
  }
  assert.ok(n >= 0);
});
