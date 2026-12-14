// The Needs your OK filter, one row (Brandon 12 Dec 2026: "This is too many pill filter options. Figure out a better way
// to filter this please."). The approved design (reviews/needs-filter-1212, round 9: Codex 4/4/4/5/4/4, DeepSeek and Qwen
// all 5): Held only + From / Product / Type dropdowns with counts, removable tags, one status line, Clear filters, 8 first
// then 20 more, a Filters button on a phone, and no second header inside Home > Work.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { needsShowingWords, unreadCouldMatchSel, FIRST_SHOWN } from "../src/components/ida/IdaNeedsYou.tsx";
import { NO_SEL } from "../src/lib/idaNeedsYou.ts";

const UI = fs.readFileSync(new URL("../src/components/ida/IdaNeedsYou.tsx", import.meta.url), "utf8");
const WORK = fs.readFileSync(new URL("../src/components/home/WorkTab.tsx", import.meta.url), "utf8");

test("GUARD no pill rows: the page view has no chip rows; Held only is one button and the rest are dropdowns", () => {
  assert.doesNotMatch(UI, /function ChipRow|<ChipRow/, "the four labelled pill rows are gone");
  for (const k of ["data-ida-needs-filter=", "data-ida-needs-product=", "data-ida-needs-type="]) assert.match(UI, new RegExp(`<select[\\s\\S]{0,300}?${k}`), k);
  assert.match(UI, /aria-pressed=\{sel\.held\}/);
  assert.match(UI, /`Held only\$\{n\(facets\.held\)\}`/);
});

test("the status line says what is showing, with the held reason and the zero case", () => {
  assert.equal(needsShowingWords(NO_SEL, 48, 8, 48), "Showing 8 of all 48 waiting.");
  assert.equal(needsShowingWords({ ...NO_SEL, product: "spark" }, 8, 8, 48), "Showing 8 of 8 matches (SPARK) · 48 waiting in all.");
  assert.equal(needsShowingWords({ ...NO_SEL, held: true }, 9, 8, 48), "Held: a check flagged these drafts for edits before approval. Showing 8 of 9 matches (Held only) · 48 waiting in all.");
  assert.equal(needsShowingWords({ ...NO_SEL, held: true, product: "arion", type: "blog" }, 0, 0, 48), "Held: a check flagged these drafts for edits before approval. 0 matches for ARION + Blog posts + Held only · 48 waiting in all. Change or remove a filter.");
});

test("Codex built-screen grade 13 Dec: counts say 'so far' while chat cards are unread; a pick keeps the address's other words; Show more reads the next page when fewer than 20 are read", () => {
  assert.equal(needsShowingWords({ ...NO_SEL, type: "ask" }, 3, 3, 40, true), "Showing 3 of 3 matches so far (Asks from chats) · 40 waiting in all.");
  assert.equal(needsShowingWords({ ...NO_SEL, product: "spark" }, 0, 0, 40, true), "0 matches for SPARK in the items read so far · 40 waiting in all. Show more checks for more matches.");
  assert.equal(needsShowingWords({ ...NO_SEL, type: "ask" }, 0, 0, 40, true, "Try again"), "0 matches for Asks from chats in the items read so far · 40 waiting in all. Try again to check for more matches.", "r8: the words name the action on offer");
  assert.equal(needsShowingWords({ ...NO_SEL, type: "ask" }, 0, 0, 40, true, "reading"), "0 matches for Asks from chats in the items read so far · 40 waiting in all. Checking for more matches...", "r9: while reading, no action prompt");
  assert.equal(needsShowingWords({ ...NO_SEL, type: "ask" }, 0, 0, 40, true, "none"), "0 matches for Asks from chats in the items read so far · 40 waiting in all.", "r18: no prompt while a read runs");
  assert.equal(needsShowingWords({ ...NO_SEL, product: "spark" }, 0, 0, 40, false, "none"), "0 matches for SPARK · 40 waiting in all.", "r19: no filter advice while a read runs");
  // r10: a source that could not be read makes every count "in what could be read"
  assert.equal(needsShowingWords(NO_SEL, 10, 8, 10, false, "Show more", true), "Showing 8 of 10 waiting in what could be read.");
  assert.equal(needsShowingWords({ ...NO_SEL, product: "spark" }, 0, 0, 10, false, "Show more", true), "0 matches for SPARK in what could be read · 10 waiting in what could be read. Change or remove a filter.");
  assert.match(UI, /const q = new URLSearchParams\(params\);\s*for \(const k of \["from", "held", "product", "type"\]\) q\.delete\(k\);/);
  assert.match(UI, /if \(shownRef\.current\.length < target && canReadMore\) \{/);
  // round 5: the batch survives a failure (Try again finishes the same 20); each step waits for the page on screen; focus
  // moves only if the person is still on the button; an address change of picks ends a read.
  assert.match(UI, /if \(!batch\.current\) batch\.current = \{ start: visible\.length, target: visible\.length \+ MORE_STEP \};/);
  // round 7: each read returns the store revision it left and the loop waits for that revision on screen (no timer)
  assert.match(UI, /const ready = waiters\.current\.filter\(\(w\) => state\.rev >= w\.rev\);/);
  assert.match(UI, /if \(!\(await revOnScreen\(read\.rev\)\) \|\| !live\(\)\) return;/);
  assert.doesNotMatch(UI, /setTimeout\(r, 5000\)/);
  // focus is owned by the press, lost on any other focusin, and the first new card is found by its key after commit
  // round 8: each press has its own focus token, revoked when the person leaves its control; the focus happens in a layout
  // effect once the destination committed; the first new card is the first visible key that was not visible before.
  // round 9: the request belongs to the pressed control (only if it holds focus), is revoked synchronously on focus or a
  // pointer press elsewhere or a blur to nothing, and runs only for the picks it was made for; refs publish at commit.
  assert.match(UI, /if \(typeof document === "undefined" \|\| document\.activeElement !== from\) \{ focusOwner\.current = null; return null; \}/);
  assert.match(UI, /document\.addEventListener\("pointerdown", press, true\);/);
  // r12: paging focus carries the press's location and any navigation revokes it; a tag / Clear request names its own
  // navigation (an id in the location state); one badge treatment ("10+") everywhere when a source failed
  assert.match(UI, /const ours = focusReq\.kind === "field" \? navFocusId === focusReq\.id && focusReq\.sel === selKey : !navigated && focusReq\.sel === selKey;/);
  assert.match(UI, /setParams\(q, \{ replace: true, state: focusId \? \{ needsFocus: focusId \} : undefined \}\);/);
  // r13: Read again for any failed source, said once on screen; the phone keeps a caveat in sight and Held only points at
  // it; reset ids are unique per press
  assert.match(UI, /data-ida-needs-read-again/);
  // r14: one read at a time (Show more and Read again exclude each other); Read again waits on its own (new picks do
  // not cancel it) and moves focus to its result only if it still owns focus
  assert.match(UI, /if \(\!\(await revOnScreen\(r\.rev, "again"\)\) \|\| \!mounted\.current\) return;/);
  assert.match(UI, /if \(againBusy\.current \|\| pageBusy\.current\) return;/);
  assert.match(UI, /if \(pageBusy\.current \|\| againBusy\.current\) return;/);
  // r16: the button stays busy while any read is out (whatever the picks); the Read again words show only while the
  // failures are the ones that read saw
  assert.match(UI, /\{reading \|\| pageReading \? "Loading\.\.\." :/);
  // r17: paging words, a failed batch and the Read again words belong to the list revision they describe; the status line
  // and each waiting control follow one shared read state
  // r19: no "change a filter" advice while a read runs; old result words hide while either read runs; a blocked Try again
  // keeps its name; Product is always shown
  assert.match(UI, /\$\{action === "none" \? "" : " Change or remove a filter\."\}/);
  assert.doesNotMatch(UI, /\{products\.length > 0 && \(/);
  // r20: no counts before the first read finishes; the blocked paging button keeps the name and place it had when Read
  // again started; the Read again result guards its own read
  assert.match(UI, /const n = \(c: number\) => \(loaded \? ` \(\$\{c\}\)` : ""\);/);
  // r21: Held only's description holds no count before load; Read again stays (disabled) while its read runs; the paging
  // button keeps its whole idle label during Read again
  assert.match(UI, /\$\{pagingAtAgain \?\? pagingIdle\} · Read again is running/);
  assert.match(UI, /\{\(state\.failures\.length > 0 \|\| rereading\) && \(/);
  assert.match(UI, /Showing only the\$\{loaded \? ` \$\{facets\.held\}` : ""\} held drafts/);
  // r22: what Held only does is its first description, with a caveat hint after it (aria-describedby beats aria-description)
  assert.match(UI, /aria-describedby=\{caveat \? `\$\{heldId\} \$\{hintId\}` : heldId\}/);
  assert.match(UI, /<span id=\{heldId\} className="sr-only">/);
  assert.doesNotMatch(UI, /aria-description=\{sel\.held/);
  assert.match(UI, /&& \!pageReading && \!rereading \? again\.words : ""/);
  assert.match(UI, /const pagingCurrent = paging\.rev >= state\.rev;/);
  assert.match(UI, /pageReading \? "Read again \(Show more is running\)"/);
  // r18: a destination that went away falls back to the status line; a failed batch carries its revision and a later list
  // drops it inside the press; while a read runs no prompt shows and the running read is said once after every branch
  assert.match(UI, /if \(\!el \|\| \!el\.isConnected\) el = showingLine\.current;/);
  assert.match(UI, /if \(batch\.current\?\.failedRev \!== undefined && batch\.current\.failedRev < shownRev\.current\) batch\.current = null;/);
  assert.match(UI, /\{state\.loaded && busyWords \? ` \$\{busyWords\}` : ""\}/);
  // r15: nothing waits after unmount; a recovered chat source clears the paging error; a failed retry keeps focus
  assert.match(UI, /if \(\!mounted\.current\) \{ done\(false\); return; \}/);
  assert.match(UI, /if \(\!r\.failures\.includes\(NEEDS_FAILED\.chats\)\) \{ batch\.current = null;/);
  assert.match(UI, /if \(\!r\.failures\.length && token && focusOwner\.current\?\.token === token\)/);
  assert.match(UI, /\} finally \{ pageBusy\.current = false; if \(mounted\.current\) setPageReading\(false\); write\(\{ reading: false \}\); \}/);
  assert.match(UI, /const id = `nf-\$\{\+\+focusSeq\.current\}-\$\{Date\.now\(\)\.toString\(36\)\}/);
  assert.match(UI, /export const needsCountText = \(n: number, floor = false\): string => \(floor \? `\$\{n\}\+` : `\$\{n\}`\);/);
  assert.match(UI, /useLayoutEffect\(\(\) => \{ latestKey\.current = selKey; shownRef\.current = shown; visibleRef\.current = visible; failuresRef\.current = state\.failures; atRef\.current = at; \}\);/);
  assert.match(UI, /const added = shownRef\.current\.slice\(0, target\)\.some\(\(it\) => !before\.has\(it\.key\)\);/);
  // r10: the finish line reads the committed failures; a field request with no field lands on the status line; a field
  // request waits only for its own navigation; Chrome's blur-on-removal is decided after the removal (pane click 13 Dec).
  assert.match(UI, /const unread = failuresRef\.current\.length > 0;/);
  assert.match(UI, /\?\? showingLine\.current;/);
  // r11: paging and coverage words combine; a focus request is bound to the navigation it made; empty words live in the
  // focusable status line; badges read as a floor when a source failed
  assert.equal(needsShowingWords({ ...NO_SEL, type: "ask" }, 0, 0, 10, true, "reading", true), "0 matches for Asks from chats in the items read so far · 10 waiting in what could be read. Checking for more matches...");
  assert.match(UI, /const navigated = at !== focusReq\.at;/);
  assert.match(UI, /<span role="status" aria-live="polite">\{!state\.loaded \? "Loading\.\.\." : total === 0 && !narrowed \? <span[^>]*data-ida-needs-empty>/);
  assert.match(UI, /queueMicrotask\(\(\) => \{ if \(focusOwner\.current === o && o\.from\.isConnected && document\.activeElement !== o\.from\) focusOwner\.current = null; \}\);/);
  assert.match(UI, /if \(!o \|\| o\.token !== focusReq\.token\) \{ setFocusReq\(null\); return; \}/);
  assert.match(UI, /visibleRef\.current\.find\(\(it\) => !focusReq\.before\?\.has\(it\.key\)\)/);
  assert.doesNotMatch(UI, /requestAnimationFrame/);
  // new picks start a fresh paging record at commit (A -> B -> A never restores a cancelled read); cancelled writes drop
  assert.match(UI, /endRun\(\);\s*setPg\(freshPaging\(selKey\)\);/);
  assert.match(UI, /const write = \(patch: Partial<Paging>\) => \{ if \(live\(\)\) setPaging\(key, patch\); \};/);
  // a failure holds only while its batch can continue
  assert.match(UI, /const moreFailed = paging\.failed && canReadMore && pagingCurrent;/);
  assert.match(UI, /\[data-ida-needs-row=/);
  // round 6: a pick change (click or address) resets the batch, focus and the first 8, and leaving the page ends a read; a
  // failed read does not wait for a page; focus is re-checked at the moment it would move.
  // paging belongs to one set of picks: new picks render 8 in the same render; the press ends at commit and on unmount
  assert.match(UI, /const paging = pg\.key === selKey \? pg : freshPaging\(selKey\);/);
  assert.match(UI, /if \(outcome === "failed"\) break;/);
  assert.match(UI, /const focusAfter = \(key: string, from: Element, go: \(focusId: string\) => string\) => \{/);
  // round 2: Show more keeps reading pages until 20 more match, the queue ends or a read fails; counts are the items read;
  // From shows only real sources; a pick keeps every other address word.
  // round 3: reading more only when unread chats could match; the limit is what shows + 20; a new failure stops it and says so.
  assert.match(UI, /const canReadMore = state\.more && unreadCouldMatchSel\(sel\);/);
  assert.match(UI, /write\(\{ limit: target, said: "", failed: false \}\);/);
  // round 4: each read says read / end / failed; a failure turns the button into Try again and focuses it; nothing new
  // focuses the line that says so; phone dropdowns are 44px themselves.
  assert.match(UI, /const read = await needs\.showMore\(\);/);
  assert.match(UI, /moreFailed \? "Try again"/);
  assert.match(UI, /askFocus\(\{ kind: "line" \}, token, pressAt, key\);/);
  assert.match(UI, /const SELECT = "min-h-\[44px\]/);
  assert.match(UI, /No more matches: every item has been read\./);
  assert.match(UI, /facetsOf\(state\.items, sel, 0\)/);
  assert.match(UI, /\.filter\(\(k\) => sources\.has\(k\)\);/);
  assert.match(UI, /if \(!q\.toString\(\)\) for \(const \[k, v\] of Object\.entries\(baseParams\)\)/);
  assert.match(UI, /const allProducts = items\.filter\(\(i\) => passes\(i, sel, "product"\)\)\.length;/);
  assert.match(UI, /aria-controls=\{fxId\}/);
});

test("unread chat cards (asks, no product, never held) can match only these picks", () => {
  assert.equal(unreadCouldMatchSel(NO_SEL), true);
  assert.equal(unreadCouldMatchSel({ ...NO_SEL, type: "ask" }), true);
  assert.equal(unreadCouldMatchSel({ ...NO_SEL, product: "oliver" }), false);
  assert.equal(unreadCouldMatchSel({ ...NO_SEL, held: true }), false);
  assert.equal(unreadCouldMatchSel({ ...NO_SEL, from: "agent" }), false);
});

test("8 first, then Show more adds 20 before it asks the server for the next page", () => {
  assert.equal(FIRST_SHOWN, 8);
  assert.match(UI, /const MORE_STEP = 20;/);
  assert.match(UI, /Show more \(\$\{left\} left\)/);
});

test("phone: the dropdowns sit behind one Filters button that says how many are picked", () => {
  assert.match(UI, /aria-expanded=\{open\}[^>]*aria-controls=\{fxId\}/);
  assert.match(UI, /`Filters \(\$\{nPicked\}\)`/);
  assert.match(UI, /id=\{fxId\} className=\{`\$\{open \? "col-span-2 grid gap-2" : "hidden"\} sm:contents`\}/);
});

test("Home > Work: no second header inside the list; Manage agents is a link on the chip row", () => {
  assert.match(WORK, /<NeedsPageView[^>]*head=\{false\}/);
  assert.match(WORK, /data-home-manage-agents>Manage agents ›<\/Link>/);
  assert.match(UI, /\{head && \(\s*<div[^>]*data-chat-head>/, "Ask IDA keeps its header (head defaults to true)");
});
