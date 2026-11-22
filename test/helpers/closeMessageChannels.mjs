// test/helpers/closeMessageChannels.mjs - lets a jsdom + React test file EXIT on its own.
//
// Why: React's async act() (enqueueTask) cannot find node's `timers` module inside an ESM bundle, so it falls back to
// `new MessageChannel()` and listens on port1. A listening MessagePort keeps node's event loop alive for ever, so a
// test file that used `await act(async ...)` finished all its tests and then never exited (D-PORTAL-TESTS-NEVER-EXIT,
// found 22 Nov 2026: argus-card-included-badge, ida-website-changes, media-studio-no-spark-strip,
// newsletter-newpost-stays-open, profit-plan-render, tour-stuck-escape; a full `npm test` hung on them).
//
// What: import this file first. It records every MessageChannel the file creates and closes them all when the file's
// tests are done. Nothing is unref'd, so a message React is waiting for in the middle of a test is still delivered.
import { after } from "node:test";

const Real = globalThis.MessageChannel;
const made = [];
if (Real && !Real.__tracked) {
  globalThis.MessageChannel = class TrackedMessageChannel extends Real {
    static __tracked = true;
    constructor() { super(); made.push(this); }
  };
}
export function closeAllMessageChannels() {
  for (const c of made.splice(0)) { try { c.port1.close(); } catch { /* already closed */ } try { c.port2.close(); } catch { /* already closed */ } }
}
after(closeAllMessageChannels);
