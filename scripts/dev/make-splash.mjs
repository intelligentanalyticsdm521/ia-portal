#!/usr/bin/env node
/**
 * make-splash.mjs — the iOS launch images (apple-touch-startup-image) for the
 * installed Portal (mobile app scope, Phase 1). iOS shows one of these while
 * the app starts; with none it shows a blank white screen.
 *
 * Drawn in Chromium from public/icon-512.png so they match the home-screen
 * icon. Re-run after the icon changes:  node scripts/dev/make-splash.mjs
 * The <link> tags in index.html are written from the same SPLASH list.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const roots = ["C:/dev/iadm/LUMEN-API-septa-b168c/package.json", "C:/dev/iadm/LUMEN-API-hotfix-audience/package.json"];
let chromium;
for (const r of roots) { try { ({ chromium } = createRequire(r)("playwright")); break; } catch { /* next */ } }

/** CSS width x height and pixel ratio, portrait. */
export const SPLASH = [
  { w: 375, h: 667, dpr: 2 },   // iPhone SE / 8
  { w: 390, h: 844, dpr: 3 },   // iPhone 12-14
  { w: 393, h: 852, dpr: 3 },   // iPhone 15-16
  { w: 430, h: 932, dpr: 3 },   // iPhone Plus / Pro Max
  { w: 768, h: 1024, dpr: 2 },  // iPad mini / 9.7"
  { w: 820, h: 1180, dpr: 2 },  // iPad 10th gen / Air
  { w: 1024, h: 1366, dpr: 2 }, // iPad Pro 12.9"
];

const icon = fs.readFileSync(path.join(ROOT, "public", "icon-512.png")).toString("base64");
const html = `<!doctype html><html><body style="margin:0;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#fff;font-family:Inter,system-ui,sans-serif">
<img src="data:image/png;base64,${icon}" style="width:120px;height:120px;border-radius:26px">
<div style="margin-top:20px;font-size:20px;font-weight:600;color:#0B1C24">IA Portal</div></body></html>`;

const browser = await chromium.launch();
for (const s of SPLASH) {
  const page = await browser.newPage({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: s.dpr });
  await page.setContent(html);
  const out = path.join(ROOT, "public", "splash", `splash-${s.w * s.dpr}x${s.h * s.dpr}.png`);
  await page.screenshot({ path: out });
  await page.close();
  console.log(out);
}
await browser.close();
for (const s of SPLASH) {
  console.log(`<link rel="apple-touch-startup-image" media="(device-width: ${s.w}px) and (device-height: ${s.h}px) and (-webkit-device-pixel-ratio: ${s.dpr}) and (orientation: portrait)" href="/splash/splash-${s.w * s.dpr}x${s.h * s.dpr}.png" />`);
}
