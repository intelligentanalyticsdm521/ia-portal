// test/social-page-picker.test.mjs
//
// 16 Nov 2026 (Brandon: "wouldn't we want just the direct page access in case
// they have multiple pages?"). He manages IA's and IDA AI's LinkedIn and
// Facebook pages, and Connect kept the FIRST page the network returned. With
// platform-api's switch SOCIAL_PAGE_PICKER_ENABLED on, a sign-in that manages
// two or more pages hands Social Channels a pick, and the Choose pages window
// asks which ones this business posts to (setup doc SETUP_IDA_RUNS_ITS_OWN_
// SOCIALS section 3 step C: "Choose Facebook pages", "Choose Instagram
// accounts", "Choose LinkedIn pages", tick one, Save).
//
// MUTATIONS (each made, red here, restored):
//   M1 toggleSelection ignores severalAllowed       -> "one page per network" red
//   M2 canSave ignores other_connected               -> "canSave" red
//   M3 initialSelection keeps every connected page  -> "opens with" red
//   M4 pageWord says "pages" for Instagram           -> "window titles" red
//   M5 SocialChannelsPage drops the choose_pages msg -> "Social Channels opens" red
//   M6 page_picker read removed (always on)          -> "only while the switch" red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  initialSelection, toggleSelection, canSave, pickerSubtitle, onePageNote,
  pageDetail, connectedPagesLabel, networkName, pageWord, PAGE_PICKER_NETWORKS,
} from "../src/lib/socialPagePicker.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");

const page = (id, name, extra = {}) => ({ id, name, username: null, page_name: null, connected: false, ...extra });
const view = (over = {}) => ({
  pick_id: "a".repeat(32), platform: "linkedin", expires_at: "2026-11-16T20:00:00Z",
  pages: [page("111", "Intelligent Analytics & Digital Marketing"), page("222", "IDA AI")],
  other_connected: [], several_allowed: false, needs: "Business", ...over,
});

test("window titles: Choose LinkedIn pages, Choose Facebook pages, Choose Instagram accounts", () => {
  const title = (p) => `Choose ${networkName(p)} ${pageWord(p, 2)}`;
  assert.equal(title("linkedin"), "Choose LinkedIn pages");
  assert.equal(title("facebook"), "Choose Facebook pages");
  assert.equal(title("instagram"), "Choose Instagram accounts");
  assert.deepEqual([...PAGE_PICKER_NETWORKS], ["facebook", "instagram", "linkedin"]);
  const modal = read("src/components/myBrand/ChoosePagesModal.tsx");
  assert.match(modal, /title=\{view \? `Choose \$\{net\} \$\{pageWord\(view\.platform, 2\)\}`/);
});

test("opens with what is connected now, else the first page; one tick on a one-page plan", () => {
  assert.deepEqual(initialSelection(view()), ["111"]);
  const v = view({ pages: [page("111", "IA", { connected: true }), page("222", "IDA AI", { connected: true })] });
  assert.deepEqual(initialSelection(v), ["111"], "one page per network: only one tick");
  assert.deepEqual(initialSelection({ ...v, several_allowed: true }), ["111", "222"]);
  const second = view({ pages: [page("111", "IA"), page("222", "IDA AI", { connected: true })] });
  assert.deepEqual(initialSelection(second), ["222"]);
});

test("one page per network: a tick replaces the other; several allowed: ticks add and remove", () => {
  assert.deepEqual(toggleSelection(["111"], "222", false), ["222"]);
  assert.deepEqual(toggleSelection(["111"], "222", true), ["111", "222"]);
  assert.deepEqual(toggleSelection(["111", "222"], "111", true), ["222"]);
});

test("canSave: at least one page, and only one in all on a one-page plan", () => {
  assert.equal(canSave([], view()), false);
  assert.equal(canSave(["222"], view()), true);
  assert.equal(canSave(["111", "222"], view()), false);
  const other = view({ other_connected: [{ connection_id: "c", id: "999", name: "Other" }] });
  assert.equal(canSave(["222"], other), false, "a page from another sign-in already counts");
  assert.equal(canSave(["111", "222"], view({ several_allowed: true })), true);
});

test("words: no dashes, the plan line names the plan that connects several", () => {
  const v = view();
  assert.equal(pickerSubtitle(v), "You manage 2 LinkedIn pages. Choose the one this business posts to.");
  assert.equal(pickerSubtitle({ ...v, several_allowed: true }), "You manage 2 LinkedIn pages. Tick the ones this business posts to.");
  assert.equal(onePageNote(v), "Your plan connects one page per network. Business connects several.");
  assert.equal(onePageNote({ ...v, several_allowed: true }), null);
  assert.equal(pageDetail(page("1", "@getidaai", { username: "getidaai", page_name: "IDA AI" })), "On the Facebook Page IDA AI");
  assert.equal(pageDetail(page("1", "IDA AI", { username: "getidaai" })), "@getidaai");
  assert.equal(connectedPagesLabel(["IA", "IDA AI"]), "Connected: IA, IDA AI");
  for (const s of [pickerSubtitle(v), onePageNote(v), read("src/components/myBrand/ChoosePagesModal.tsx")]) {
    assert.doesNotMatch(s, /[–—]/, "no en or em dash on screen");
  }
  // The window's own words (JSX text and strings), never "tenant" or "credits".
  const modal = read("src/components/myBrand/ChoosePagesModal.tsx").split("\n").filter((l) => !/^\s*(\/\/|\/\*\*|\*)/.test(l)).join("\n");
  assert.doesNotMatch(modal, /tenant|credits/i);
});

test("Social Channels opens Choose pages from the sign-in window's choose_pages message", () => {
  const src = read("src/pages/myBrand/SocialChannelsPage.tsx");
  assert.match(src, /data\.status === "choose_pages" && typeof data\.pickId === "string"/);
  assert.match(src, /setPick\(data\.pickId\)/);
  assert.match(src, /<ChoosePagesModal/);
  assert.match(src, /social-oauth\/\$\{platform\}\/change-pages/);
});

test("only while the switch is on: Change pages shows when the connections answer says page_picker", () => {
  const src = read("src/pages/myBrand/SocialChannelsPage.tsx");
  assert.match(src, /setPagePicker\(body\?\.page_picker === true\)/);
  assert.match(src, /const canChoose = pagePicker && PAGE_PICKER_NETWORKS\.includes\(def\.key\)/);
  assert.match(src, /onChangePages=\{canChoose \? /);
});

test("Gate B: the How To, the Tour stop and the Self Guided step say how to choose the page", () => {
  const howto = read("src/help/howto/creative-studio-posts.ts");
  assert.match(howto, /Steps: choose which page this business posts to/);
  assert.match(howto, /Choose Facebook pages, Choose Instagram accounts or Choose LinkedIn pages/);
  assert.match(howto, /press Change pages on the connected card/);
  const tour = read("src/journeys/content/arionPages.ts");
  assert.match(tour, /title: "Which page it posts to"/);
  assert.match(tour, /targetSelector: '\[data-tour="social-destinations"\]'/);
  assert.match(read("src/components/myBrand/SocialComposerModal.tsx"), /data-tour="social-destinations"/);
});
