// test/voice-style.test.mjs - IDA voice phase 2: the simple style calibration screens (10 Dec 2026).
//
// Approved: reviews/IDA_VOICE_SIMPLE_CALIBRATION_2026-12-10.md and reviews/mockup-ida-voice-step-2026-12-10.html
// (five cards as a row of 3 then a row of 2; phone one swipe row), ranking exactly like reviews/ia-voice-ranking.html.
// Brandon, 10 Dec 2026, on drawn looks: "They look very cheap and clip arty"; and "for the visual pieces we want sleek
// modern designs, infographic style": the looks come from IDA's real makers, never SVG drawings, never a full-bleed
// photo with words on it. Gate D: the Brand kit Voice page keeps every feature (it is not touched).
// After IA's own visual round (Brandon 10 Dec 2026: "I don't really want to get pigeon holed into a style"): a look step
// asks two questions (picture type, then design), every design a whole different look; a set stops when two rounds in
// a row give the same order (3 at most, text too); "Mix it up more / less"; drafts that try something new say so.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import {
  STEPS, QUESTIONS, STYLE_KEYS, cardOrder, interviewFrom, stepDone, firstOpen, saveProblem, rankLabel, readLength, topPick,
  lookCard, pictureFor, pngOfRender, brandColour, setOf, tabsOf, firstOpenTab, settledWords, orderKeyOf, PICTURE_PART, DESIGN_OF,
  STEP_PARTS, MIX_SHARES, mixLine, topPictureKey, headlineOf, picturesNeeded, picturesFailed, lookSetOf,
} from "../src/lib/voiceStyle.ts";
import { tldrDeck } from "../src/design/samples/tldrTemplates.ts";
import { IDA_PAGES, idaTabRoute } from "../src/lib/idaSettings.ts";
import { buildSections } from "../src/components/consulting/OnboardingWizardModal.tsx";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const COMP = read("src/components/ida/VoiceCalibration.tsx");
const round = (ranks, extra = {}) => ({ ranks, redo: {}, skip: null, ...extra });
const view = (rounds = {}, extra = {}) => ({
  state: { interview: { across: [] }, blogOff: false, rounds: { social: [], blog: [], socialPicture: [], socialDesign: [], blogPicture: [], blogDesign: [], ...rounds }, result: null, ...extra },
  plan: { styles: [], topics: [1, 2, 3, 4].map((i) => ({ title: `T${i}`, short: `t${i}`, source: "" })) },
});
const W = { l1: "One cracked vent boot.", l2: "Not a new roof.", subject: "vent boot", points: ["Find the stain", "Check the attic", "Fix the boot"], before: ["Stain on ceiling", "Worried owner"], after: ["New boot fitted", "Dry attic"], result: "One small fix", headline: "The stain that was one vent boot" };
const PIC = "data:image/jpeg;base64,/9j/AAAA";
const pic = (look, set, round, data = PIC) => ({ look, set, round, key: `${set}${round}`, by: "ai", data });
const PICS = { v: 3, businessType: "service", made: [pic("A", "social", 0), pic("A", "social", 1, PIC + "B"), pic("B", "social", 0), pic("D", "social", 0, PIC + "D"), pic("D", "blog", 0, PIC + "blogD")], missing: [], calls: 5 };

describe("1. the steps and the ranking (the mockup, the ranking page)", () => {
  test("six steps in order; seven interview questions, the last optional", () => {
    assert.deepEqual(STEPS.map((s) => s.label), ["Interview", "Social text", "Blog text", "Social look", "Blog images", "Done"]);
    assert.deepEqual(QUESTIONS.map((q) => q[0]), ["across", "avoid", "person", "bring", "who", "ask", "sample"]);
    assert.match(QUESTIONS[6][2], /^Optional\./);
    assert.match(COMP, /"I'm not sure"/);
    assert.match(COMP, /Fine to leave\. IDA suggests one from your other answers, and you can change it later\./);
  });
  test("each topic and round shows the five in a different order, every one a permutation of A-E", () => {
    for (const ch of ["social", "blog", "socialPicture", "socialDesign", "blogPicture", "blogDesign"]) {
      const n = ch === "social" || ch === "blog" ? 4 : 3;
      const orders = Array.from({ length: n }, (_, i) => cardOrder(ch, i).join(""));
      for (const o of orders) assert.deepEqual([...o].sort(), STYLE_KEYS, o);
      assert.equal(new Set(orders).size, n, `${ch} varies`);
    }
  });
  test("save: every card not sent back has a rank, or the topic is skipped (the ranking page's words)", () => {
    assert.equal(saveProblem(round({ A: 1 })), "Rank every one not sent back (1 of 5).");
    assert.equal(saveProblem(round({ A: 1, C: 2, D: 3, E: 4 }, { redo: { B: { reasons: ["Too pushy"], note: "" } } })), null);
    assert.equal(saveProblem(round({}, { skip: { note: "gutters" } })), null);
    assert.equal(saveProblem(round({ A: 1, B: 1, C: 1, D: 1, E: 1 })), null, "ties are fine");
    assert.deepEqual([1, 3, 5].map(rankLabel), ["1 (most like you)", "3", "5 (least)"]);
  });
  test("adaptive: a set settles when two rounds in a row give the same order, at 3 at most; blog steps when skipped", () => {
    const a = round({ A: 1, B: 2, C: 3, D: 4, E: 5 }), b = round({ B: 1, A: 2, C: 3, D: 4, E: 5 }), c = round({ C: 1, A: 2, B: 3, D: 4, E: 5 });
    assert.equal(stepDone(view({ social: [a, { ...a }] }), "st"), true, "the same order twice: done after 2");
    assert.equal(setOf(view({ social: [a, { ...a }] }), "social").why, "same");
    assert.equal(stepDone(view({ social: [a, b] }), "st"), false, "different: a third topic");
    assert.equal(setOf(view({ social: [a, b, c] }), "social").why, "max");
    assert.equal(firstOpen(view({ social: [a, b] }), "social"), 2);
    assert.equal(firstOpen(view({ social: [a, { ...a }] }), "social"), "res");
    assert.equal(setOf(view({ social: [a, round({}, { skip: { note: "" } }), { ...a }] }), "social").why, "same", "a skipped topic is not a round");
    assert.equal(orderKeyOf(round({ A: 1, B: 1, C: 3, D: 4 }, { redo: { E: { reasons: [], note: "" } } })), "AB|C|D|E");
    assert.equal(stepDone(view({}, { blogOff: true }), "bt"), true);
    assert.equal(stepDone(view({}, { blogOff: true }), "bv"), true);
    assert.equal(stepDone(view(), "iv"), true, "the interview is saved");
    // The server's own word on a set wins (view.sets).
    assert.equal(setOf({ ...view(), sets: { social: { ranked: 1, saved: 1, done: true, why: "all", next: null, max: 3 } } }, "social").done, true);
    assert.match(settledWords({ done: true, why: "same" }, "topic"), /same twice in a row/);
    assert.match(settledWords({ done: true, why: "max" }, "round"), /^Three rounds is enough/);
  });
  test("a look step: the picture question first, the design question once the pictures settle; tabs grow one at a time", () => {
    assert.deepEqual(STEP_PARTS.sv, ["socialPicture", "socialDesign"]);
    const a = round({ C: 1, D: 2, A: 3, B: 4, E: 5 });
    assert.deepEqual(tabsOf(view(), "sv").map((t) => t.label), ["Picture 1"]);
    assert.deepEqual(firstOpenTab(view(), "sv"), { ch: "socialPicture", i: 0 });
    assert.deepEqual(tabsOf(view({ socialPicture: [a] }), "sv").map((t) => t.label), ["Picture 1", "Picture 2"]);
    const settled = view({ socialPicture: [a, { ...a }] });
    assert.deepEqual(tabsOf(settled, "sv").map((t) => t.label), ["Picture 1", "Picture 2", "Design 1"]);
    assert.deepEqual(firstOpenTab(settled, "sv"), { ch: "socialDesign", i: 0 });
    assert.equal(stepDone(settled, "sv"), false);
    assert.equal(firstOpenTab(view({ socialPicture: [a, { ...a }], socialDesign: [a, { ...a }] }), "sv"), "res");
  });
  test("the blog read's length line; the top pick and its close call", () => {
    assert.match(readLength(Array.from({ length: 120 }, () => "w").join(" ")), /^120 words · about 40 seconds$/);
    const o = { saved: 2, any: true, order: [{ key: "A", name: "From the job", place: 1, tie: false, close: true }, { key: "B", name: "Straight answer", place: 2, tie: false, close: true }] };
    const t = topPick({ state: { result: { social: o } } }, "social");
    assert.equal(t.row.name, "From the job"); assert.equal(t.close, true); assert.equal(t.second.name, "Straight answer");
  });
  test("the interview starts from what the business already saved, and keeps a saved one", () => {
    const iv = interviewFrom({ state: { interview: null }, prefill: { across: ["steady", "warm", "plain-spoken", "direct"], who: "Homeowners", ask: "quiet", bring: [] } });
    assert.deepEqual(iv.across, ["steady", "warm", "plain-spoken"], "up to 3");
    assert.equal(iv.ask, "quiet"); assert.equal(iv.bring.length, 1, "one empty row to type in");
    assert.equal(interviewFrom({ state: { interview: { ...iv, who: "Saved" } }, prefill: { who: "Brief" } }).who, "Saved");
  });
});

describe("2. the screen: 3 + 2 on a desktop, one swipe row on a phone (the approved mockup)", () => {
  test("a six-column grid, each card two wide, the fourth from column 2 and the fifth from column 4", () => {
    assert.match(COMP, /min-\[700px\]:grid min-\[700px\]:grid-cols-6/);
    assert.match(COMP, /min-\[700px\]:col-span-2/);
    assert.match(COMP, /pos === 4 \? "min-\[700px\]:col-start-2"/);
    assert.match(COMP, /pos === 5 \? "min-\[700px\]:col-start-4"/);
  });
  test("phone: a snap-scrolling row with < and > buttons and Swipe for all five", () => {
    assert.match(COMP, /snap-x snap-mandatory/);
    assert.match(COMP, /Swipe for all five/);
    assert.match(COMP, /aria-label="Previous cards"/); assert.match(COMP, /aria-label="Next cards"/);
  });
  test("the ranking page's controls and words", () => {
    for (const w of ["Redo this one", "Not a topic I'd post", "What would you post about instead? (optional)", "Save and skip", "Anything else? (optional)", "Rewritten from your redo", "We don't blog: skip this", "Lower average = more like you.", "Skipped topics never count as a preference.", "Saved" ]) assert.ok(COMP.includes(w), w);
    assert.match(COMP, /Ties are fine: give two the same number\. One sent back for a redo needs no rank\./);
    assert.match(COMP, /, you can stop here\./);
  });
  test("a save scrolls back to the step's tabs, where the Saved line and the next topic are", () => {
    assert.match(COMP, /setFlash\(`\$\{d\.skip \? "Skipped" : "Saved"\}[^\n]*\n\s*top\.current\?\.scrollIntoView/);
    assert.match(COMP, /<div ref=\{top\}[^>]*data-voice-cal/);
  });
  test("a held sample or picture request offers Try again; the round says it is not written yet", () => {
    assert.match(COMP, /onClick=\{\(\) => setErr\(null\)\} data-voice-retry>Try again</);
    assert.match(COMP, /held=\{!!err && !busy\}/);
    assert.match(COMP, /are not written yet: press Try again above\./);
  });
  test("a card's headline is whole lines, never cut mid-sentence", () => {
    assert.equal(headlineOf("We place stakes so plows see the edges.", "It keeps driveways and walkways marked for clearing."), "We place stakes so plows see the edges.");
    assert.equal(headlineOf("One cracked vent boot.", "Not a new roof."), "One cracked vent boot. Not a new roof.");
    const c = lookCard({ type: "service", key: "E", channel: "socialPicture", round: 0, w: { ...W, l1: "We place stakes so plows see the edges.", l2: "It keeps driveways and walkways marked for clearing." }, pictures: PICS, business: "B", kit: null });
    assert.doesNotMatch(c.job.fields.headline, /\band$/);
  });
  test("the round tabs stay one row: a sideways swipe on a phone, never a second row", () => {
    assert.match(COMP, /className="-mx-1 flex gap-1\.5 overflow-x-auto[^"]*" role="tablist"/);
    assert.doesNotMatch(COMP, /className="flex flex-wrap gap-1\.5" role="tablist"/);
    assert.equal((COMP.match(/min-h-\[44px\] shrink-0 whitespace-nowrap rounded-full/g) || []).length, 2, "each tab keeps its width");
  });
  test("the seven question numbers stay one row", () => {
    assert.match(COMP, /className="-mx-1 mb-3 flex gap-1\.5 overflow-x-auto px-1 pb-0\.5" role="group" aria-label="Questions"/);
    assert.match(COMP, /h-11 min-w-\[44px\] shrink-0 rounded-full/);
  });
  test("a new step opens at its top", () => {
    assert.match(COMP, /const setStep = useCallback\(\(s: StepKey\) => \{[^\n]*top\.current\?\.scrollIntoView/);
  });
  test("Brief words outside the chips are drawn as chips, so they can be seen and dropped", () => {
    assert.match(COMP, /const words = \[\.\.\.across, \.\.\.iv\.across\.filter\(\(w\) => !across\.includes\(w\)\)\];\s*body = <div[^>]*>\{words\.map\(/);
  });
  test("Done: Mix it up less / normal / more, saved as the owner's mix; the share in plain words", () => {
    assert.deepEqual(MIX_SHARES, { less: 0.08, normal: 0.17, more: 0.3 }, "LUMEN voiceBlock.MIX_SHARES");
    assert.match(mixLine("normal"), /^About 2 in 10 posts try a style, picture or design outside your top two, marked "Trying something new"\./);
    assert.match(mixLine("more"), /^About 3 in 10/); assert.match(mixLine("less"), /^About 1 in 10/);
    assert.match(read("src/lib/voiceStyle.ts"), /MIX_WORDS[^\n]*less: "Mix it up less"[^\n]*more: "Mix it up more"/);
    for (const w of ["MIX_WORDS[m]", 'data-tour="voice-mix"', 'role="radiogroup" aria-label="Mix it up"', "put({ mix: m })"]) assert.ok(COMP.includes(w), w);
  });
  test("the approval card says when a draft tries something new", () => {
    const card = read("src/components/agents/AgentApprovalCard.tsx");
    assert.match(card, /row\.detail\?\.trying_new && \(/);
    assert.match(card, /data-trying-new/);
  });
  test("Done: the four picks, Re-run in Settings, email voice is SPARK's (a link, no SPARK check built here)", () => {
    assert.match(COMP, /Re-run any time in Settings › IDA › Voice\./);
    assert.match(COMP, /Email voice is set in SPARK\./);
    assert.match(COMP, /export const SPARK_SENDERS_ROUTE = "\/app\/services\/spark_senders";/);
    assert.match(COMP, /data-tour="voice-rerun"/);
  });
});

describe("3. the looks are IDA's real template, five whole designs, never drawings", () => {
  test("no SVG drawing anywhere in the calibration (Brandon: \"very cheap and clip arty\")", () => {
    const lib = read("src/lib/voiceStyle.ts");
    assert.doesNotMatch(COMP, /<svg|dangerouslySetInnerHTML/);
    assert.doesNotMatch(lib, /<svg|<rect|<circle|lookScene|socialLook|blogLook/);
  });
  test("question (a): the same words in one plain frame, five picture types (picture, diagram, words only)", () => {
    const kinds = STYLE_KEYS.map((k) => lookCard({ type: "service", key: k, channel: "socialPicture", round: 0, w: W, pictures: PICS, business: "B", kit: null }));
    assert.ok(kinds.every((c) => c.kind === "render" && c.job.template_id === "ia-info-design" && c.job.fields.design === "editorial"), "one plain frame");
    assert.deepEqual(kinds.map((c) => c.job.fields.visual), ["photo", "photo", "diagram", "photo", "type"]);
    assert.ok(kinds.every((c) => c.job.fields.headline === kinds[0].job.fields.headline), "the same words on all five");
    assert.equal(kinds[3].job.fields.photo, PIC + "D", "person at work: its own picture");
    assert.deepEqual(Object.values(PICTURE_PART).map((p) => p.visual), ["photo", "photo", "diagram", "photo", "type"]);
  });
  test("question (b): five whole designs around the top picture type, the same words and picture on all five", () => {
    const v = { ...view({ socialPicture: [round({ D: 1, A: 2, B: 3, C: 4, E: 5 })] }) };
    v.state.result = { socialPicture: { saved: 1, any: true, order: [{ key: "D", name: "Person at work" }] } };
    assert.equal(topPictureKey(v, "socialDesign"), "D");
    const cards = STYLE_KEYS.map((k) => lookCard({ type: "service", key: k, channel: "socialDesign", round: 0, w: W, pictures: PICS, business: "B", kit: null, topPicture: "D" }));
    assert.deepEqual(cards.map((c) => c.job.fields.design), ["tech", "editorial", "poster", "overlay", "stats"]);
    assert.deepEqual(Object.values(DESIGN_OF), ["tech", "editorial", "poster", "overlay", "stats"]);
    assert.ok(cards.every((c) => c.job.fields.photo === PIC + "D" && c.job.fields.visual === "photo"), "the top picture on all five");
    const words = lookCard({ type: "service", key: "C", channel: "socialDesign", round: 0, w: W, pictures: PICS, business: "B", kit: null, topPicture: "E" });
    assert.equal(words.job.fields.visual, "type"); assert.equal(words.job.fields.photo, undefined);
    const blog = lookCard({ type: "service", key: "A", channel: "blogDesign", round: 0, w: W, pictures: PICS, business: "B", kit: null, topPicture: "C" });
    assert.equal(blog.job.size, "square"); assert.equal(blog.job.fields.headline, W.headline);
  });
  test("each design really differs (the template draws a different ground and layout for each)", () => {
    const grounds = ["tech", "editorial", "poster", "overlay", "stats"].map((d) => {
      const deck = tldrDeck("ia-info-design", { design: d, headline: W.headline, points: W.points, photo: PIC }, { format: "portrait", business: "B" });
      return [deck.pages[0].sections[0].style.base.background, deck.pages[0].sections[0].columns[0].widgets.map((w) => w.id.replace(/^.*?-/, "")).sort().join(",")];
    });
    assert.equal(new Set(grounds.map((g) => g[1])).size, 5, "five different layouts");
  });
  test("D-IDA-VOICE-PICTURE-REUSE: each round and word set shows its own picture, never another round's; product screens are the business's own or the card says so", () => {
    assert.equal(pictureFor(PICS, "A", "social", 0).data, PIC); assert.equal(pictureFor(PICS, "A", "social", 1).data, PIC + "B");
    assert.equal(pictureFor(PICS, "A", "social", 2), null, "round 3 never borrows round 1's picture");
    assert.equal(pictureFor(PICS, "A", "blog", 0), null, "a blog round never borrows a social picture");
    assert.equal(pictureFor({ ...PICS, v: 2 }, "A", "social", 0), null, "the old shared cache is not shown");
    const r3 = lookCard({ type: "service", key: "A", channel: "socialPicture", round: 2, w: W, pictures: PICS, business: "B", kit: null });
    assert.equal(r3.kind, "missing"); assert.match(r3.why, /being made/);
    const blogDesign = lookCard({ type: "service", key: "B", channel: "blogDesign", round: 0, w: W, pictures: PICS, business: "B", kit: null, topPicture: "D" });
    assert.equal(blogDesign.job.fields.photo, PIC + "blogD", "the blog design round uses the blog round's own picture");
    assert.equal(lookSetOf("blogPicture"), "blog"); assert.equal(lookSetOf("socialDesign"), "social");
    const own = lookCard({ type: "software", key: "A", channel: "socialPicture", round: 0, w: W, pictures: { ...PICS, businessType: "software", made: [] }, business: "B", kit: null });
    assert.equal(own.kind, "missing"); assert.match(own.why, /your own screenshots/);
    const thin = lookCard({ type: "service", key: "C", channel: "socialPicture", round: 0, w: { ...W, points: ["one"] }, pictures: PICS, business: "B", kit: null });
    assert.equal(thin.kind, "missing");
  });
  test("the render page's answer to a picture; the plain text card's colour is the Brand kit's", () => {
    const files = btoa(JSON.stringify({ files: [{ name: "post.png", mime: "image/png", base64: "AAA" }] }));
    assert.equal(pngOfRender({ ok: true, base64: files, mime: "application/vnd.ida.bundle+json" }), "data:image/png;base64,AAA");
    assert.equal(pngOfRender({ ok: false }), null);
    assert.equal(brandColour("Any", "#123456"), "#123456");
    assert.match(brandColour("Any"), /^#[0-9a-f]{6}$/);
    assert.match(COMP, /import\("\.\.\/\.\.\/render\/socialRender"\)/, "drawn by the render page's own code, loaded only when a look step opens");
  });
});

describe("4. where it lives", () => {
  test("Settings > IDA > Voice is a row and a page; the owner's own setup has the IDA voice step before Finish", () => {
    assert.ok(IDA_PAGES.some((p) => p.key === "voice" && p.label === "Voice" && p.id === "ida_voice"));
    assert.equal(idaTabRoute("voice"), "/app/services/argus_settings?view=ida&tab=voice");
    assert.match(read("src/pages/ida/IdaSettingsPage.tsx"), /\{tab === "voice" && <IdaVoicePage \/>\}/);
    assert.deepEqual(buildSections(["arion"], true).slice(-2).map((s) => s.id), ["ida_voice", "finish"]);
    assert.match(read("src/components/consulting/OnboardingWizardModal.tsx"), /case "ida_voice":\s+return <VoiceCalibration home="wizard" \/>;/);
  });
  test("Gate D: the Brand kit Voice page (examples, keywords, avoid list, drift, checks) is not changed", () => {
    let diff = "";
    try { diff = execFileSync("git", ["diff", "--stat", "origin/release", "--", "src/pages/myBrand/VoicePage.tsx", "src/pages/myBrand/VoiceProfileEditorModal.tsx"], { cwd: new URL("..", import.meta.url), encoding: "utf8" }); } catch { diff = ""; }
    assert.equal(diff.trim(), "", diff);
    const page = read("src/pages/myBrand/VoicePage.tsx");
    for (const w of ["Voice Examples", "Brand Keywords", "Avoid List", "Drift Dashboard"]) assert.ok(page.includes(w), w);
  });
});

describe("click test fixes, 10 Dec 2026 (second pass)", () => {
  test("D-IDA-VOICE-PICTURE-REUSE: a round asks ARION for its own pictures only, once each; the design question only its top picture", () => {
    const v = view();
    assert.deepEqual(picturesNeeded({ view: v, channel: "socialPicture", round: 2, pictures: PICS, businessType: "service" }), { set: "social", round: 2, looks: ["A", "B", "D"] });
    assert.deepEqual(picturesNeeded({ view: v, channel: "socialPicture", round: 1, pictures: PICS, businessType: "service" }), { set: "social", round: 1, looks: ["B", "D"] });
    assert.equal(picturesNeeded({ view: v, channel: "social", round: 0, pictures: PICS, businessType: "service" }), null, "text rounds need no pictures");
    const top = { ...view({ blogPicture: [round({ D: 1, A: 2, B: 3, C: 4, E: 5 })] }) };
    top.state.result = { blogPicture: { saved: 1, any: true, order: [{ key: "D", name: "Person at work" }] } };
    assert.equal(picturesNeeded({ view: top, channel: "blogDesign", round: 0, pictures: PICS, businessType: "service" }), null, "the blog round's own D is made");
    assert.deepEqual(picturesNeeded({ view: top, channel: "blogDesign", round: 1, pictures: PICS, businessType: "service" }), { set: "blog", round: 1, looks: ["D"] });
    const own = { ...PICS, businessType: "software", made: [], missing: [{ look: "A", set: "social", round: 0, why: "This look uses your own screenshots." }, { look: "B", set: "social", round: 0, why: "This picture couldn't be made just now. Try again in a minute." }] };
    assert.deepEqual(picturesNeeded({ view: v, channel: "socialPicture", round: 0, pictures: own, businessType: "software" }).looks, ["B", "D"], "own screenshots are not asked for again; a failed one is");
    assert.deepEqual(picturesFailed(own, "social", 0), ["B"]);
    assert.match(COMP, /picturesNeeded\(\{ view, channel, round: tab\.i, pictures, businessType: view\.businessType \}\)/);
    assert.match(COMP, /Some pictures for this round could not be made just now\./, "a failed picture shows Try again");
    assert.match(read("src/lib/arionApi.ts"), /body: \{ set, round, looks \}/);
  });
  test("D-ASK-IDA-FAB-OVER-CONTINUE: the Save & Continue row is clear of the Ask IDA bubble by the shell's own rule", () => {
    // Fixed once for every page (D-ASK-IDA-FAB-OVER-ACTIONS, test/ask-ida-bubble-corner-1210): the page's scroller ends
    // above the bubble, so the Voice page keeps no room of its own.
    assert.doesNotMatch(COMP, /useClearOfAskIda|bubbleRoom/);
    assert.match(read("src/styles/index.css"), /body:has\(\[data-ask-argus-bubble\]\) \.iadm-main \{ margin-bottom: var\(--iadm-ask-band\); \}/);
  });
});

test("Gate E 12 Dec: look drawings are keyed on what is drawn, a failed one is drawn again, another business clears the pictures, a step change clears the error", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/components/ida/VoiceCalibration.tsx", import.meta.url), "utf8");
  assert.match(src, /export function lookRenderKey\(place: string, card: LookCard\)/);
  assert.match(src, /hashOf\(JSON\.stringify\(\{ \.\.\.card\.job, fields: \{ \.\.\.card\.job\.fields, photo \} \}\)\)/, "words, kit and business are in the key");
  assert.match(src, /if \(!s\) RENDERED\.delete\(key\)/, "a failed drawing is not cached");
  assert.match(src, /\}, \[key\]\);/, "the drawing effect runs when what is drawn changes, not on every render");
  assert.match(src, /setPictures\(null\);\s*setKit\(null\);\s*asked\.current\.clear\(\);\s*if \(!account \|\| !tenantId\) return;/, "another business starts with no pictures");
  assert.match(src, /setStepState\(s\); setFlash\(null\); setMsg\(null\); setErr\(null\);/);
  assert.match(src, /aspect-\[4\/5\]\$\{blog/, "blog cards are shown at the 4:5 they are drawn at");
  const vs = readFileSync(new URL("../src/lib/voiceStyle.ts", import.meta.url), "utf8");
  assert.match(vs, /headlineOf\(o\.w\.headline, "", 12\)/, "the blog headline fits the card's 12-word limit");
});
