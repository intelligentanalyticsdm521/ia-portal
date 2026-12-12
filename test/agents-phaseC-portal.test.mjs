// test/agents-phaseC-portal.test.mjs - the Portal's part of platform agents
// phase C (scope SCOPE_PLATFORM_AGENTS_2026-10-15 section 6, items 1-3).
//
//   EXECUTED (pure, stubbed server and a fake timer): lib/askArgus.ts the chat
//   store on the server (mergeStates, firstLoad's once-only import and its
//   fallback, createChatSaver's debounce, 409 merge and failed save);
//   lib/usagePlan.ts roleDailyCapWords; lib/roleCard.ts roleRunNote.
//   SOURCE-PINNED (React): Ask ARGUS loads and saves through the store and
//   shows its lines; Settings -> Usage plan prints the daily share; the agent
//   page reads each live role's runs and the role card draws the line.
//
// MUTATIONS: node scripts/dev/argus-team-mutation-check.mjs (C1-C9 must say RED).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { stripComments } from "./helpers/screenWords.mjs";

import {
  mergeStates, firstLoad, createChatSaver, chatCache, readCache, storageKey, serverCopy, staleOf, refusalSentence,
  notSavedWords, NOT_SAVED_WORDS, NOT_KEPT_WORDS, LOAD_FAILED_WORDS, SAVE_DELAY_MS, CHATS_PATH,
  newChat, addMessage, deleteChat, renameChat, EMPTY_STATE,
} from "../src/lib/askArgus.ts";
import { roleDailyCapWords } from "../src/lib/usagePlan.ts";
import { roleRunNote, SKIPPED_START_WORDS, SKIPPED_START_BUSY_WORDS, DAILY_CAP_WORDS } from "../src/lib/roleCard.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

/* ── helpers: a chat, a stubbed server, this browser, a fake timer ─────────── */

const msg = (id, at, text = id, from = "you") => ({ id, at, from, text });
const chat = (id, updated_at, over = {}) => ({ id, title: id, project_id: null, context: null, messages: [], created_at: "2026-10-01T00:00:00Z", updated_at, ...over });
const proj = (id, updated_at, over = {}) => ({ id, name: id, instructions: "", pinned: [], created_at: "2026-10-01T00:00:00Z", updated_at, ...over });

function memStorage() {
  const mem = new Map();
  return { mem, getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v) };
}

/** What the real route keeps of a saved document: chats, projects and the last 500 deleted ids; nothing else. */
const keptShape = (st) => ({ chats: st.chats, projects: st.projects, ...(Array.isArray(st.deleted) && st.deleted.length ? { deleted: st.deleted.slice(-500) } : {}) });

/** platform-api /me/argus/chats with one document; `script` overrides the next save's answer. The stub keeps only what the route keeps. */
function stubServer(doc = { state: { chats: [], projects: [] }, version: 0 }) {
  const calls = { load: 0, saves: [] };
  const script = [];
  let loadFails = false;
  const api = {
    async load() {
      calls.load += 1;
      if (loadFails) { const e = new Error("Request failed (503)"); e.status = 503; throw e; }
      return { data: { state: doc.state, version: doc.version } };
    },
    async save(state, version) {
      calls.saves.push({ state: JSON.parse(JSON.stringify(state)), version });
      const next = script.shift();
      if (next) return next(state, version);
      if (version !== doc.version) {
        const e = new Error("stale"); e.status = 409; e.body = { error: "stale", data: { state: doc.state, version: doc.version } }; throw e;
      }
      doc = { state: keptShape(state), version: doc.version + 1 };
      return { data: { version: doc.version } };
    },
  };
  return { api, calls, script, doc: () => doc, failLoads: () => { loadFails = true; } };
}

function fakeTimers() {
  let pending = [];
  return {
    set: (fn, ms) => { const h = { fn, ms }; pending.push(h); return h; },
    clear: (h) => { pending = pending.filter((x) => x !== h); },
    count: () => pending.length,
    async fire() {
      const due = pending; pending = [];
      for (const h of due) h.fn();
      // let the save's promise chain finish
      for (let i = 0; i < 20; i++) await Promise.resolve();
      await new Promise((r) => setImmediate(r));
    },
  };
}

/* ── the merge ────────────────────────────────────────────────────────────── */

test("MUTATION guard: a merge keeps the server's newer chat, both sides' own chats, and every message once in time order", () => {
  const mine = {
    chats: [
      chat("c1", "2026-10-16T09:00:00Z", { title: "Old title", messages: [msg("m1", "2026-10-16T08:00:00Z"), msg("m3", "2026-10-16T08:30:00Z")] }),
      chat("c-mine", "2026-10-16T09:30:00Z"),
    ],
    projects: [proj("p1", "2026-10-16T07:00:00Z", { name: "Mine" })],
  };
  const theirs = {
    chats: [
      chat("c1", "2026-10-16T10:00:00Z", { title: "Renamed on the phone", messages: [msg("m1", "2026-10-16T08:00:00Z"), msg("m2", "2026-10-16T08:15:00Z")] }),
      chat("c-theirs", "2026-10-16T08:00:00Z"),
    ],
    projects: [proj("p1", "2026-10-16T11:00:00Z", { name: "Theirs" }), proj("p2", "2026-10-16T06:00:00Z")],
  };
  const m = mergeStates(mine, theirs);
  const c1 = m.chats.find((c) => c.id === "c1");
  assert.equal(c1.title, "Renamed on the phone", "the server's newer chat wins");
  assert.deepEqual(c1.messages.map((x) => x.id), ["m1", "m2", "m3"], "the message lists are unioned by id, in time order");
  assert.deepEqual(m.chats.map((c) => c.id).sort(), ["c-mine", "c-theirs", "c1"], "a chat only one side has is kept");
  assert.equal(m.projects.find((p) => p.id === "p1").name, "Theirs", "the newer project wins");
  assert.ok(m.projects.some((p) => p.id === "p2"));
  // And the other way round: this copy is the newer one.
  const m2 = mergeStates({ chats: [chat("c1", "2026-10-16T12:00:00Z", { title: "Mine is newer" })], projects: [] }, theirs);
  assert.equal(m2.chats.find((c) => c.id === "c1").title, "Mine is newer");
  assert.equal(mergeStates({ chats: [chat("c1", "t", { title: "tie-mine" })], projects: [] }, { chats: [chat("c1", "t", { title: "tie-server" })], projects: [] }).chats[0].title, "tie-server", "a tie goes to the server");
});

test("a deleted chat or project stays deleted through a merge; a chat whose project is gone leaves it", () => {
  let mine = newChat(EMPTY_STATE, { id: "c1", now: "2026-10-16T09:00:00Z" });
  mine = deleteChat(mine, "c1");
  const theirs = { chats: [chat("c1", "2026-10-16T10:00:00Z"), chat("c2", "2026-10-16T10:00:00Z", { project_id: "p-gone" })], projects: [proj("p-gone", "t")], deleted: ["p-gone"] };
  const m = mergeStates(mine, theirs);
  assert.deepEqual(m.chats.map((c) => c.id), ["c2"], "the deleted chat is not brought back");
  assert.equal(m.chats[0].project_id, null);
  assert.equal(m.projects.length, 0);
  assert.deepEqual([...m.deleted].sort(), ["c1", "p-gone"]);
});

test("a rename and an action's answer count as changes (their newer copy wins a merge)", () => {
  let s = newChat(EMPTY_STATE, { id: "c1", now: "2026-10-16T09:00:00Z" });
  s = renameChat(s, "c1", "Taxes", "2026-10-16T09:05:00Z");
  assert.equal(s.chats[0].updated_at, "2026-10-16T09:05:00Z");
});

/* ── first load: the server first, the import once, the fallback ──────────── */

test("MUTATION guard: the first visit imports this browser's chats once; a server that has chats is never overwritten", async () => {
  const storage = memStorage();
  const local = addMessage(newChat(EMPTY_STATE, { id: "c1", now: "2026-10-15T09:00:00Z" }), "c1", msg("m1", "2026-10-15T09:01:00Z", "Hello"));
  storage.setItem(storageKey("biz-1"), JSON.stringify({ chats: local.chats, projects: [] }));
  const srv = stubServer();
  const r1 = await firstLoad(srv.api, chatCache(storage, "biz-1"));
  assert.equal(srv.calls.saves.length, 1, "one import");
  assert.equal(srv.calls.saves[0].version, 0);
  assert.equal(srv.calls.saves[0].state.chats[0].id, "c1");
  assert.equal(r1.version, 1);
  assert.equal(r1.notice, null);
  assert.equal(readCache(storage, "biz-1").imported, true, "this browser remembers it imported");
  // The next visit (another tab, a reload): the server has them; nothing is imported again.
  const r2 = await firstLoad(srv.api, chatCache(storage, "biz-1"));
  assert.equal(srv.calls.saves.length, 1, "never a second import");
  assert.equal(r2.version, 1);
  assert.equal(r2.state.chats[0].id, "c1");
  // Another browser with its own chats meeting a server that already has some:
  // its chats are merged in once, and the server's are never overwritten.
  const other = memStorage();
  other.setItem(storageKey("biz-1"), JSON.stringify({ chats: [chat("c-other", "2026-10-14T00:00:00Z")], projects: [] }));
  const r3 = await firstLoad(srv.api, chatCache(other, "biz-1"));
  assert.equal(srv.calls.saves.length, 2, "one import from the other browser");
  assert.equal(srv.calls.saves[1].version, 1, "naming the server's version");
  assert.deepEqual(r3.state.chats.map((c) => c.id).sort(), ["c-other", "c1"]);
  assert.deepEqual(srv.doc().state.chats.map((c) => c.id).sort(), ["c-other", "c1"], "the server's chat is kept");
  await firstLoad(srv.api, chatCache(other, "biz-1"));
  assert.equal(srv.calls.saves.length, 2, "that browser never imports again either");
  // A browser that imported once never imports again, even if the server says it has nothing.
  const once = memStorage();
  once.setItem(storageKey("biz-2"), JSON.stringify({ chats: [chat("c9", "t")], projects: [], imported: true }));
  const empty = stubServer();
  await firstLoad(empty.api, chatCache(once, "biz-2"));
  assert.equal(empty.calls.saves.length, 0);
});

test("a browser with nothing imports nothing; a server answer reads whatever its envelope", async () => {
  const srv = stubServer();
  const r = await firstLoad(srv.api, chatCache(memStorage(), "biz-1"));
  assert.equal(srv.calls.saves.length, 0);
  assert.equal(r.version, 0);
  assert.deepEqual(serverCopy({ data: { state: { chats: "nope" }, version: "3" } }), { state: { chats: [], projects: [] }, version: 3 });
  assert.equal(CHATS_PATH, "/me/argus/chats");
});

test("a load that fails shows this browser's copy with a one-line notice; the next save names version 0 and merges", async () => {
  const storage = memStorage();
  storage.setItem(storageKey("biz-1"), JSON.stringify({ chats: [chat("c-local", "2026-10-16T08:00:00Z")], projects: [], imported: true }));
  const srv = stubServer({ state: { chats: [chat("c-server", "2026-10-16T07:00:00Z")], projects: [] }, version: 4 });
  srv.failLoads();
  const cache = chatCache(storage, "biz-1");
  const r = await firstLoad(srv.api, cache);
  assert.equal(r.notice, LOAD_FAILED_WORDS);
  assert.equal(r.version, null);
  assert.deepEqual(r.state.chats.map((c) => c.id), ["c-local"]);
  const timers = fakeTimers();
  const reports = [];
  const saver = createChatSaver({ api: srv.api, cache, version: r.version, initial: r.state, timers, onReport: (x) => reports.push(x) });
  saver.change(addMessage(r.state, "c-local", msg("m1", "2026-10-16T09:00:00Z")));
  await timers.fire();
  assert.deepEqual(srv.calls.saves.map((s) => s.version), [0, 4], "version 0 ran into 4, merged, saved once more");
  assert.deepEqual(srv.doc().state.chats.map((c) => c.id).sort(), ["c-local", "c-server"]);
  assert.equal(reports.at(-1).ok, true);
  assert.deepEqual(reports.at(-1).merged.chats.map((c) => c.id).sort(), ["c-local", "c-server"], "the page shows the merged chats");
});

test("a change that never reached the server (a failed save, then a reload) is merged into the server's copy and saved", async () => {
  const storage = memStorage();
  storage.setItem(storageKey("biz-1"), JSON.stringify({ chats: [chat("c-unsaved", "2026-10-16T09:00:00Z")], projects: [], imported: true, pending: true }));
  const srv = stubServer({ state: { chats: [chat("c-server", "2026-10-16T08:00:00Z")], projects: [] }, version: 2 });
  const r = await firstLoad(srv.api, chatCache(storage, "biz-1"));
  assert.equal(r.saveNow, true);
  assert.deepEqual(r.state.chats.map((c) => c.id), ["c-unsaved", "c-server"]);
});

/* ── the saver: debounce, 409, a failed save ─────────────────────────────── */

test("every change is saved about a second after the last one, as one PUT carrying the version", async () => {
  const srv = stubServer({ state: { chats: [], projects: [] }, version: 3 });
  const storage = memStorage();
  const timers = fakeTimers();
  const reports = [];
  const saver = createChatSaver({ api: srv.api, cache: chatCache(storage, "biz-1"), version: 3, initial: EMPTY_STATE, timers, onReport: (x) => reports.push(x) });
  let s = newChat(EMPTY_STATE, { id: "c1", now: "2026-10-16T09:00:00Z" });
  saver.change(s);
  s = addMessage(s, "c1", msg("m1", "2026-10-16T09:00:01Z"));
  saver.change(s);
  s = renameChat(s, "c1", "Spring", "2026-10-16T09:00:02Z");
  saver.change(s);
  assert.equal(srv.calls.saves.length, 0, "nothing is sent while the person is still changing things");
  assert.equal(timers.count(), 1, "one waiting save, reset by each change");
  assert.equal(SAVE_DELAY_MS, 1000);
  assert.equal(readCache(storage, "biz-1").state.chats[0].title, "Spring", "this browser's copy is written at once");
  await timers.fire();
  assert.equal(srv.calls.saves.length, 1);
  assert.equal(srv.calls.saves[0].version, 3);
  assert.equal(srv.calls.saves[0].state.chats[0].title, "Spring", "the last change is what is saved");
  assert.equal(saver.version(), 4);
  assert.equal(reports.at(-1).ok, true);
  assert.equal(readCache(storage, "biz-1").pending, false);
  // The next change names the new version.
  saver.change(renameChat(s, "c1", "Summer", "2026-10-16T09:01:00Z"));
  await timers.fire();
  assert.equal(srv.calls.saves[1].version, 4);
  // The state the page loaded from the server is never saved back as a change.
  const loadedState = { chats: [chat("c-x", "t")], projects: [] };
  const quiet = createChatSaver({ api: srv.api, cache: chatCache(memStorage(), "biz-1"), version: 5, initial: loadedState, timers, onReport: () => {} });
  quiet.change(loadedState);
  assert.equal(timers.count(), 0);
});

test("MUTATION guard: a failed save says so, keeps the change in this browser, and the next change saves it", async () => {
  const srv = stubServer({ state: { chats: [], projects: [] }, version: 1 });
  srv.script.push(() => { const e = new Error("Request failed (500)"); e.status = 500; throw e; });
  const storage = memStorage();
  const timers = fakeTimers();
  const reports = [];
  const saver = createChatSaver({ api: srv.api, cache: chatCache(storage, "biz-1"), version: 1, initial: EMPTY_STATE, timers, onReport: (x) => reports.push(x) });
  const s1 = newChat(EMPTY_STATE, { id: "c1", now: "2026-10-16T09:00:00Z" });
  saver.change(s1);
  await timers.fire();
  assert.equal(reports.length, 1);
  assert.equal(reports[0].ok, false, "the page is told");
  assert.equal(reports[0].localKept, true);
  assert.equal(notSavedWords(reports[0].localKept, reports[0].sentence), NOT_SAVED_WORDS);
  const kept = readCache(storage, "biz-1");
  assert.equal(kept.state.chats[0].id, "c1", "the change is kept in this browser");
  assert.equal(kept.pending, true, "marked as not on the server yet");
  const s2 = addMessage(s1, "c1", msg("m1", "2026-10-16T09:00:05Z"));
  saver.change(s2);
  await timers.fire();
  assert.equal(reports.at(-1).ok, true);
  assert.equal(srv.doc().state.chats[0].messages[0].id, "m1", "the next save carries everything");
  assert.equal(srv.doc().state.chats[0].id, "c1");
});

test("a refused save (413) shows the server's sentence; a browser that keeps nothing says the chats will be gone", async () => {
  const tooBig = { status: 413, body: { error: "too_large", message: "Your chats are too big to save. Delete a few old chats." } };
  assert.equal(refusalSentence(tooBig), "Your chats are too big to save. Delete a few old chats.");
  assert.equal(refusalSentence({ status: 503, body: { message: "x y" } }), null);
  assert.equal(staleOf(tooBig), null);
  assert.deepEqual(staleOf({ status: 409, body: { error: "stale", data: { state: { chats: [], projects: [] }, version: 9 } } }), { state: { chats: [], projects: [] }, version: 9 });
  assert.equal(notSavedWords(false, null), NOT_KEPT_WORDS);
  assert.match(notSavedWords(true, "Delete a few old chats."), /tries again\. Delete a few old chats\.$/);
  const srv = stubServer({ state: { chats: [], projects: [] }, version: 1 });
  srv.script.push(() => { const e = new Error("too big"); Object.assign(e, tooBig); throw e; });
  const timers = fakeTimers();
  const reports = [];
  const blocked = { getItem: () => null, setItem: () => { throw new Error("full"); } };
  const saver = createChatSaver({ api: srv.api, cache: chatCache(blocked, "biz-1"), version: 1, initial: EMPTY_STATE, timers, onReport: (x) => reports.push(x) });
  saver.change(newChat(EMPTY_STATE, { id: "c1", now: "n" }));
  await timers.fire();
  assert.equal(reports[0].ok, false);
  assert.equal(reports[0].localKept, false);
  assert.equal(reports[0].sentence, "Your chats are too big to save. Delete a few old chats.");
});

test("leaving the page saves what is waiting at once", async () => {
  const srv = stubServer({ state: { chats: [], projects: [] }, version: 1 });
  const timers = fakeTimers();
  const saver = createChatSaver({ api: srv.api, cache: chatCache(memStorage(), "biz-1"), version: 1, initial: EMPTY_STATE, timers, onReport: () => {} });
  saver.change(newChat(EMPTY_STATE, { id: "c1", now: "n" }));
  await saver.flushNow();
  assert.equal(srv.calls.saves.length, 1);
  assert.equal(timers.count(), 0);
});

/* ── SOURCE-PINNED: Ask ARGUS on the server ──────────────────────────────── */

test("Ask ARGUS loads from the server first, saves every change through the saver, and shows its lines", () => {
  const page = stripComments(read("src/pages/argus/AskArgusPage.tsx"));
  // 9 Nov 2026: the load and the saver are one session shared with the Ask ARGUS bubble (lib/askArgusSession.ts).
  assert.match(page, /const \{ session, snap \} = useAskArgusChats\(businessId\);/);
  assert.match(page, /const \{ state, loaded, loadNotice, notSaved \} = snap;/);
  const sess = stripComments(read("src/lib/askArgusSession.ts"));
  assert.match(sess, /void firstLoad\(api, opts\.cache\)\.then\(\(r\) => \{/);
  assert.match(sess, /saver = createChatSaver\(\{/);
  assert.match(sess, /saver\?\.change\(next\);/);
  assert.match(sess, /\.\.\.\(rep\.merged \? \{ state: rep\.merged \} : \{\}\)/);
  assert.match(sess, /notSaved: rep\.ok \? null : notSavedWords\(rep\.localKept, rep\.sentence\)/);
  // 17 Nov 2026 (consultant mode), 19 Nov 2026 (Brandon: kept on the server like everyone's): the server's document is
  // the store for a business's own people; a Consultant Workspace tab's chats are the consultant's own document on the
  // server (test/ida-in-client.test.mjs D).
  assert.match(read("src/hooks/useAskArgusChats.ts"), /const serverStore = useArgusChatsApi\(businessId\);/);
  assert.match(read("src/hooks/useAskArgusChats.ts"), /consultant \? consultantServerStore\(serverStore, browserStorage\(\), businessId\) : serverStore/);
  assert.match(page, /\{loadNotice && <p [^>]*data-chats-load-notice>\{loadNotice\}<\/p>\}/);
  assert.match(page, /\{notSaved && <p [^>]*data-chats-not-saved>\{notSaved\}<\/p>\}/);
  assert.match(page, /if \(!loaded \|\| !ctx \|\| handledEntry\.current === location\.key\) return;/, "an entry point waits for the chats to load");
  for (const gone of ["loadState(", "saveState(", "loadedFor"]) assert.equal(page.includes(gone), false, `${gone} is gone from the page`);
  const lib = stripComments(read("src/lib/askArgus.ts"));
  for (const gone of ["export function loadState", "export function saveState"]) assert.equal(lib.includes(gone), false, `${gone} was replaced`);
  const api = read("src/lib/platformApi.ts");
  assert.match(api, /export function getArgusChats\(params: TeamCallParams\) \{\n  return teamRequest<unknown>\(params, CHATS_PATH\);/);
  assert.match(api, /teamRequest<unknown>\(params, CHATS_PATH, \{ method: 'PUT', body: \{ state: params\.state, version: params\.version \} \}\)/);
  assert.match(read("src/hooks/useTeam.ts"), /export function useArgusChatsApi\(businessId: string \| null\)/);
});

/* ── Settings -> Usage plan: the daily share per role ────────────────────── */

test("MUTATION guard: the Usage plan prints each role's daily share, and nothing when the plan answer has none", () => {
  // 21 Oct 2026: customers never see credits; the share is said as part of the month.
  assert.equal(roleDailyCapWords(27, 400), "Each role may use about 7% of the month's usage in a day; past that it waits for tomorrow, so one busy role never empties the pool.");
  assert.equal(roleDailyCapWords(20), "Each role has a daily share of the month's usage; past that it waits for tomorrow, so one busy role never empties the pool.");
  assert.doesNotMatch(roleDailyCapWords(1300, 6000), /credit/i);
  for (const none of [null, undefined, 0, -5, NaN, "130"]) assert.equal(roleDailyCapWords(none), null, `${String(none)} hides the line`);
  const page = read("src/pages/settings/UsagePlanPage.tsx");
  assert.match(page, /const roleShare = roleDailyCapWords\(usagePlan\?\.role_daily_cap, usagePlan\?\.credits_month\);/);
  assert.match(page, /\{roleShare && <p className="mt-3 text-xs text-slate-600" data-role-daily-cap>\{roleShare\}<\/p>\}/);
  assert.match(read("src/lib/entitlements.ts"), /role_daily_cap\?: number \| null;/);
});

/* ── the role card: a skipped start, today's share used ─────────────────── */

const run = (status, entered_at, outcomes) => ({ status, entered_at, steps: outcomes.map((outcome) => ({ outcome })) });

test("MUTATION guard: a skipped weekly start shows on the card, with the Needs you words only while the run waits for the owner", () => {
  assert.equal(roleRunNote([run("held", "2026-10-09T07:00:00Z", ["ok", "held", "start_skipped"])]), SKIPPED_START_WORDS);
  assert.equal(SKIPPED_START_WORDS, "Skipped this week's start: the last run still waits for you in Needs you.");
  assert.equal(roleRunNote([run("active", "2026-10-09T07:00:00Z", ["ok", "start_skipped"])]), SKIPPED_START_BUSY_WORDS);
  assert.equal(roleRunNote([run("held", "2026-10-09T07:00:00Z", ["start_skipped", "held"])]), null, "only the newest row counts");
  assert.equal(roleRunNote([run("done", "2026-10-09T07:00:00Z", ["start_skipped"])]), null, "a finished run is not live");
  assert.equal(roleRunNote([
    run("done", "2026-10-16T07:00:00Z", ["ok"]),
    run("held", "2026-10-09T07:00:00Z", ["held", "start_skipped"]),
  ]), SKIPPED_START_WORDS, "the live run, wherever it sits in the list");
  assert.equal(roleRunNote(null), null);
  assert.equal(roleRunNote([]), null);
});

test("MUTATION guard: a role at its daily share says it goes on tomorrow", () => {
  assert.equal(roleRunNote([run("held", "2026-10-16T07:37:00Z", ["role_daily_cap"])]), DAILY_CAP_WORDS);
  assert.equal(DAILY_CAP_WORDS, "Today's share is used; it goes on tomorrow.");
  assert.equal(roleRunNote([run("held", "2026-10-16T07:37:00Z", ["role_daily_cap", "ok"])]), null);
  assert.equal(roleRunNote([run("held", "2026-10-16T07:37:00Z", ["out_of_credits"])]), null);
});

test("the role page reads its role's runs once and the banner draws the line", () => {
  // 31 Oct 2026 (SCOPE_ARGUS_NAVIGATION): one role per page; its card is the banner.
  const page = read("src/pages/argus/ArgusAgentPage.tsx");
  assert.match(page, /if \(!job \|\| !offersSteps\(job\)\) \{ setFlowId\(roleFlowId\(job\)\); setRunNote\(null\); return; \}/);
  assert.match(page, /const id = roleFlowId\(job\) \|\| \(await flowsRef\.current\.settingFlow\(roleFlowSource\(job\.job_key\)\)\)\.flow\?\.flow_id \|\| null;/);
  assert.match(page, /setRunNote\(id \? roleRunNote\(await flowsRef\.current\.runs\(id, \{ limit: ROLE_NOTE_RUNS \}\)\) : null\);/);
  assert.match(page, /loadFlow\(roleJob\),/);
  assert.match(page, /\{runNote && <StatusLine tone="warn" data="run-note">\{runNote\}<\/StatusLine>\}/);
});

/* ── phase C round 1, the skeptic's two majors ───────────────────────────── */

test("MUTATION guard MAJ-2: chats whose first save failed are kept and saved when the server is still at version 0", async () => {
  const storage = memStorage();
  // This browser imported (nothing) once, then chatted, and the first save failed: pending, imported, the server still empty.
  storage.setItem(storageKey("biz-1"), JSON.stringify({ chats: [chat("c-unsaved", "2026-10-16T09:00:00Z")], projects: [], imported: true, pending: true }));
  const srv = stubServer();
  const r = await firstLoad(srv.api, chatCache(storage, "biz-1"));
  assert.deepEqual(r.state.chats.map((c) => c.id), ["c-unsaved"], "the pending chat is shown, not the empty server copy");
  assert.equal(r.saveNow, true, "and saved at once");
  assert.equal(r.version, 0, "as the first save");
  assert.deepEqual(readCache(storage, "biz-1").state.chats.map((c) => c.id), ["c-unsaved"], "this browser's copy is not wiped");
});

test("MAJ-1: a chat deleted in one tab stays deleted when another tab's stale copy is merged (the server keeps the deleted ids)", async () => {
  const srv = stubServer({ state: keptShape({ chats: [chat("X", "2026-10-16T08:00:00Z"), chat("Y", "2026-10-16T08:00:00Z")], projects: [] }), version: 1 });
  // Tab A deletes X and saves at version 1.
  const tabA = deleteChat({ chats: [chat("X", "2026-10-16T08:00:00Z"), chat("Y", "2026-10-16T08:00:00Z")], projects: [] }, "X");
  const a = await srv.api.save(tabA, 1);
  assert.equal(a.data.version, 2);
  assert.deepEqual(srv.doc().state.chats.map((c) => c.id), ["Y"]);
  assert.deepEqual(srv.doc().state.deleted, ["X"], "the server keeps the deleted id");
  // Tab B still holds X and Y at version 1, renames Y and saves: stale, so it merges with the server copy and saves again.
  const tabB = renameChat({ chats: [chat("X", "2026-10-16T08:00:00Z"), chat("Y", "2026-10-16T08:00:00Z")], projects: [] }, "Y", "Y renamed", "2026-10-16T09:00:00Z");
  let stale = null;
  try { await srv.api.save(tabB, 1); } catch (e) { stale = e; }
  assert.equal(stale?.status, 409);
  const merged = mergeStates(tabB, stale.body.data.state);
  assert.deepEqual(merged.chats.map((c) => c.id), ["Y"], "X is not brought back");
  assert.ok(merged.deleted.includes("X"));
  const b = await srv.api.save(merged, stale.body.data.version);
  assert.equal(b.data.version, 3);
  assert.deepEqual(srv.doc().state.chats.map((c) => c.id), ["Y"], "the server never gets X back");
});
