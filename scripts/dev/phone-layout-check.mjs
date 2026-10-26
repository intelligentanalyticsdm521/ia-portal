#!/usr/bin/env node
/**
 * phone-layout-check.mjs — the mobile app scope's automated layout test:
 * "no page wider than the screen" for every Phase 1 route, at the three
 * sizes the walk uses (390x844, 768x1024, 1180x820).
 *
 * It backs up the clicks in the browser pane; it never replaces them
 * (SCOPE_MOBILE_TABLET_APP_2026-10-23, "How it's verified").
 *
 * WHAT IT CHECKS, per route and size, in a real Chromium on the real app:
 *   1. the page does not scroll sideways (document and <main> scrollWidth)
 *   2. no visible element reaches past the right edge of the screen unless it
 *      sits inside its own sideways-scrolling box (a wide table may scroll in
 *      its card; it may not push the page)
 *   3. phone only: the bottom tab bar is there, and its five slots are at
 *      least 44px tall
 *   4. tablet portrait only: the rail is icons (data-rail="icons")
 *
 * It needs a Portal dev server with VITE_DEV_AUTH=1 against the dev stack:
 *   npx vite --port 5179 --strictPort
 *   node scripts/dev/phone-layout-check.mjs --port 5179 [--only oliver] [--phase 2]
 *
 * Exit 1 on any failure. playwright is not a Portal dependency; the backends
 * carry it (same as measure-tap-targets.mjs).
 */
import { createRequire } from "node:module";
import { PHASE_ROUTES } from "./phone-layout-routes.mjs";

const pwRoots = [
  
  "C:/dev/iadm/LUMEN-API-septa-b168c/package.json",
  "C:/dev/iadm/LUMEN-API-hotfix-audience/package.json",
];
let chromium;
for (const r of pwRoots) {
  try { ({ chromium } = createRequire(r)("playwright")); break; } catch { /* next */ }
}
if (!chromium) { console.error("playwright not found in any backend checkout"); process.exit(2); }

const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? dflt : process.argv[i + 1];
};
const PORT = Number(arg("port", "5179"));
const ONLY = arg("only", "");
const PHASE = Number(arg("phase", "1"));
const BASE = `http://localhost:${PORT}`;

const SIZES = [
  { name: "phone", width: 390, height: 844 },
  { name: "tablet-portrait", width: 768, height: 1024 },
  { name: "tablet-landscape", width: 1180, height: 820 },
];

// --phase-only N runs one phase alone (a builder's quick loop); default is every phase up to --phase.
const PHASE_ONLY = Number(arg("phase-only", "0"));
const routes = PHASE_ROUTES.filter((r) => (PHASE_ONLY ? r.phase === PHASE_ONLY : r.phase <= PHASE) && (!ONLY || r.path.includes(ONLY)));

/** Runs in the page. Returns a list of problems, empty when the page fits. */
function measure(sizeName) {
  const problems = [];
  const vw = window.innerWidth;
  const doc = document.documentElement;
  if (doc.scrollWidth > vw + 1) problems.push(`page scrolls sideways: ${doc.scrollWidth}px in ${vw}px`);
  const main = document.querySelector("main");
  if (main && main.scrollWidth > main.clientWidth + 1) problems.push(`<main> content is ${main.scrollWidth}px in ${main.clientWidth}px (clipped)`);

  const scrollsX = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const ox = getComputedStyle(p).overflowX;
      if ((ox === "auto" || ox === "scroll") && p.getBoundingClientRect().right <= vw + 1) return true;
      if (p.tagName === "MAIN") return false;
    }
    return false;
  };
  const offenders = [];
  for (const el of document.querySelectorAll("main *, [data-tabbar] *")) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right <= vw + 1) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.position === "fixed") continue;
    if (scrollsX(el)) continue;
    // Report the outermost offender only.
    if (offenders.some((o) => o.contains(el))) continue;
    offenders.push(el);
  }
  for (const el of offenders.slice(0, 5)) {
    const r = el.getBoundingClientRect();
    const label = (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40);
    problems.push(`reaches ${Math.round(r.right)}px: <${el.tagName.toLowerCase()} class="${String(el.className).slice(0, 50)}"> "${label}"`);
  }

  if (sizeName === "phone") {
    const bar = document.querySelector("[data-tabbar]");
    if (!bar) problems.push("no bottom tab bar on a phone");
    else {
      const slots = [...bar.querySelectorAll("button")];
      if (slots.length !== 5) problems.push(`tab bar has ${slots.length} slots, not 5`);
      for (const b of slots) if (b.getBoundingClientRect().height < 44) problems.push(`tab slot "${b.textContent.trim()}" is ${Math.round(b.getBoundingClientRect().height)}px tall`);
    }
  }
  if (sizeName === "tablet-portrait" && !document.querySelector('[data-rail="icons"]')) problems.push("rail is not icons in tablet portrait");
  if (sizeName !== "phone" && document.querySelector("[data-tabbar]")) problems.push("tab bar shown above phone width");
  return problems;
}

const browser = await chromium.launch();
let failures = 0;
try {
  for (const size of SIZES) {
    const ctx = await browser.newContext({
      viewport: { width: size.width, height: size.height },
      isMobile: size.name === "phone",
      hasTouch: size.name !== "tablet-landscape" || true,
      deviceScaleFactor: 1,
    });
    const page = await ctx.newPage();
    for (const r of routes) {
      await page.goto(BASE + r.path, { waitUntil: "domcontentloaded" });
      try { await page.waitForLoadState("networkidle", { timeout: 12000 }); } catch { /* long-poll pages */ }
      await page.waitForTimeout(600);
      const problems = await page.evaluate(measure, size.name);
      if (problems.length) {
        failures++;
        console.log(`FAIL  ${size.name.padEnd(16)} ${r.path}`);
        for (const p of problems) console.log(`        ${p}`);
      } else {
        console.log(`PASS  ${size.name.padEnd(16)} ${r.path}`);
      }
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(failures ? `\n${failures} route/size combination(s) failed` : "\nall routes fit at all three sizes");
process.exit(failures ? 1 : 0);
