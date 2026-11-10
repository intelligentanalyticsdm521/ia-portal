#!/usr/bin/env node
// scripts/howto-video/record-tour.mjs - How-to video maker, PROTOTYPE (HH4,
// SCOPE_HOWTO_VIDEO_MAKER_2026-11-10). Records one Help topic's Tour as a video
// in 16:9 and 9:16, with narration (Azure Speech HD voice, pay per use) and captions.
// Nothing in the app calls this; it is a developer tool until Brandon approves the scope.
//
//   node scripts/howto-video/record-tour.mjs --topic find-your-way-around --out <dir> [--base-url <portal>] [--static]
//
//   --base-url  a running Portal to record (the real app). Its sign-in must already be
//               done in --storage <state.json> (a Playwright storage state); without it
//               the Portal shows its sign-in page and the run stops and says so.
//   --static    no Portal: a plain stand-in page draws each Tour step (title, words,
//               menu path) so the narration, captions, timing and both frames can be
//               checked. The video says "Stand-in page" in its corner.
//   Voice: AZURE_SPEECH_KEY + AZURE_SPEECH_REGION (+ AZURE_SPEECH_VOICE, default
//   en-US-Ava:DragonHDLatestNeural). Without them the video is silent, the SSML is
//   written next to it, and manifest.json says "voice": null.
//   Tools: Playwright (PLAYWRIGHT_MODULE, else the Portal's or a sibling repo's), ffmpeg
//   (FFMPEG_PATH, else on PATH) for the mp4 with the caption track.
//
// Outputs in --out: <topic>-16x9.mp4, <topic>-9x16.mp4 (or .webm when ffmpeg is missing),
// <topic>.vtt, narration/step-N.ssml (+ .mp3 with a voice), manifest.json (with tourHash:
// re-record when the Tour's hash changes).

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, readdirSync, renameSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { narrationOf, ssmlFor, estimateMs, vttOf, tourHash, FORMATS, DEFAULT_VOICE } from "./lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");

function arg(name, fallback = null) {
  const i = process.argv.indexOf(`--${name}`);
  if (i < 0) return fallback;
  const v = process.argv[i + 1];
  return v && !v.startsWith("--") ? v : true;
}

async function loadPlaywright() {
  const tries = [process.env.PLAYWRIGHT_MODULE, path.join(ROOT, "package.json"), path.resolve(ROOT, "..", "gA-arion", "package.json")].filter(Boolean);
  for (const t of tries) {
    try {
      const p = t.endsWith(".json") ? createRequire(t).resolve("playwright") : t;
      const mod = await import(pathToFileURL(p).href);
      return mod.chromium ? mod : mod.default;
    } catch { /* next */ }
  }
  throw new Error("Playwright is not installed where this script can find it (set PLAYWRIGHT_MODULE).");
}

function ffmpegPath() {
  const p = process.env.FFMPEG_PATH || "ffmpeg";
  try { execFileSync(p, ["-version"], { stdio: "ignore" }); return p; } catch { return null; }
}

function tourOf(topic) {
  const out = execFileSync(process.execPath, ["--import", "./scripts/test-ts-loader.mjs", "scripts/howto-video/export-tour.mjs", topic], { cwd: ROOT, encoding: "utf8" });
  return JSON.parse(out);
}

async function speak(ssml, file) {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!key || !region) return false;
  const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: { "Ocp-Apim-Subscription-Key": key, "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "audio-24khz-96kbitrate-mono-mp3", "User-Agent": "ia-howto-video" },
    body: ssml,
  });
  if (!res.ok) throw new Error(`Azure Speech answered ${res.status}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  return true;
}

function mediaMs(ffmpeg, file) {
  try { execFileSync(ffmpeg, ["-i", file], { stdio: "pipe" }); } catch (e) {
    const m = /Duration: (\d+):(\d+):(\d+\.\d+)/.exec(String(e.stderr || ""));
    if (m) return Math.round(((+m[1]) * 3600 + (+m[2]) * 60 + Number(m[3])) * 1000);
  }
  return null;
}

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The stand-in page for one step (static mode). */
function standIn(step, i, total, title, frame) {
  const narrow = frame.width < frame.height;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  body{margin:0;font-family:Segoe UI,system-ui,sans-serif;background:#F8FAFC;color:#0F172A;height:100vh;display:grid;grid-template-columns:${narrow ? "1fr" : "220px 1fr"}}
  nav{background:#0F172A;color:#CBD5E1;padding:18px 14px;${narrow ? "display:none" : ""}} nav b{color:#fff;display:block;margin-bottom:14px}
  main{padding:${narrow ? "28px 22px" : "36px 44px"};display:flex;flex-direction:column;gap:18px}
  .path{font-size:${narrow ? 22 : 15}px;color:#475569}
  .card{background:#fff;border:3px solid #EF6C33;border-radius:14px;padding:${narrow ? 26 : 22}px;box-shadow:0 0 0 9999px rgba(15,23,42,.08)}
  .card h1{margin:0 0 10px;font-size:${narrow ? 40 : 28}px} .card p{margin:0;font-size:${narrow ? 30 : 19}px;line-height:1.45}
  .n{font-size:${narrow ? 20 : 13}px;color:#475569} .tag{position:fixed;right:12px;bottom:10px;font-size:12px;color:#94A3B8}
  </style></head><body><nav><b>Intelligent Analytics</b>${esc(step.sectionLabel || title)}</nav><main>
  <div class="path">${esc(title)}${step.sectionLabel ? ` &gt; ${esc(step.sectionLabel)}` : ""}${step.route ? ` &middot; ${esc(step.route)}` : ""}</div>
  <div class="card"><div class="n">Step ${i + 1} of ${total}</div><h1>${esc(step.title)}</h1><p>${esc(step.body)}</p></div>
  </main><div class="tag">Stand-in page (no Portal reachable), Tour: ${esc(title)}</div></body></html>`;
}

/** The highlight drawn on the real app (live mode): a ring on the target and the step's words. */
const HIGHLIGHT = `(([sel, title, body]) => {
  document.getElementById('__ia_hl')?.remove();
  const box = document.createElement('div'); box.id = '__ia_hl';
  const el = sel ? document.querySelector(sel) : null;
  const r = el ? el.getBoundingClientRect() : null;
  box.innerHTML = (r ? '<div style="position:fixed;left:'+(r.left-6)+'px;top:'+(r.top-6)+'px;width:'+(r.width+12)+'px;height:'+(r.height+12)+'px;border:3px solid #EF6C33;border-radius:10px;box-shadow:0 0 0 9999px rgba(15,23,42,.35);z-index:99998"></div>' : '')
    + '<div style="position:fixed;left:24px;right:24px;bottom:24px;background:#fff;border-radius:12px;padding:16px 18px;font:16px Segoe UI,system-ui;z-index:99999;box-shadow:0 8px 24px rgba(0,0,0,.2)"><b>'+title.replace(/</g,'&lt;')+'</b><div>'+body.replace(/</g,'&lt;')+'</div></div>';
  document.body.appendChild(box);
  return !!el;
})`;

async function recordFrame(pw, { frame, steps, durations, title, outDir, baseUrl, storage }) {
  const browser = await pw.chromium.launch({ headless: true });
  const tmp = path.join(outDir, `.rec-${frame.name}`);
  mkdirSync(tmp, { recursive: true });
  const context = await browser.newContext({ viewport: { width: frame.width, height: frame.height }, recordVideo: { dir: tmp, size: { width: frame.width, height: frame.height } }, ...(storage ? { storageState: storage } : {}) });
  const page = await context.newPage();
  const missing = [];
  let at = null;
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    if (baseUrl) {
      if (s.route && s.route !== at) {
        await page.goto(new URL(s.route, baseUrl).toString(), { waitUntil: "networkidle" });
        at = s.route;
        if (/login|signin|b2clogin|ciamlogin/i.test(page.url())) throw new Error("The Portal asked for a sign-in: pass --storage with a signed-in Playwright state.");
      }
      if (s.waitMs) await page.waitForTimeout(s.waitMs);
      const found = await page.evaluate(`${HIGHLIGHT}(${JSON.stringify([s.targetSelector || null, s.title, s.body])})`);
      if (s.targetSelector && !found) missing.push({ step: i + 1, selector: s.targetSelector });
    } else {
      await page.setContent(standIn(s, i, steps.length, title, frame));
    }
    await page.waitForTimeout(durations[i]);
  }
  await context.close();
  await browser.close();
  const webm = readdirSync(tmp).find((f) => f.endsWith(".webm"));
  return { file: path.join(tmp, webm), missing };
}

async function main() {
  const topic = arg("topic");
  const outDir = path.resolve(String(arg("out", path.join(ROOT, "howto-video-out"))));
  const baseUrl = typeof arg("base-url") === "string" ? arg("base-url") : null;
  const storage = typeof arg("storage") === "string" ? arg("storage") : null;
  if (!topic || topic === true) throw new Error("Name a Help topic: --topic <id>.");
  if (!baseUrl && !arg("static")) throw new Error("Pass --base-url <a running Portal> or --static.");
  mkdirSync(path.join(outDir, "narration"), { recursive: true });

  const tour = tourOf(topic);
  const steps = tour.steps;
  const lines = narrationOf(steps);
  const voice = process.env.AZURE_SPEECH_VOICE || DEFAULT_VOICE;
  const ffmpeg = ffmpegPath();
  let voiced = !!(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION);
  const durations = [];
  for (const l of lines) {
    const ssml = ssmlFor(l.text, voice);
    writeFileSync(path.join(outDir, "narration", `step-${l.index + 1}.ssml`), ssml);
    let ms = null;
    if (voiced) {
      const mp3 = path.join(outDir, "narration", `step-${l.index + 1}.mp3`);
      await speak(ssml, mp3);
      ms = ffmpeg ? mediaMs(ffmpeg, mp3) : null;
    }
    durations.push((ms || estimateMs(l.text)) + 400);
  }
  const cues = [];
  let t = 0;
  for (let i = 0; i < lines.length; i++) { cues.push({ startMs: t, endMs: t + durations[i] - 200, text: lines[i].text }); t += durations[i]; }
  const vtt = path.join(outDir, `${topic}.vtt`);
  writeFileSync(vtt, vttOf(cues));

  if (voiced && ffmpeg) {
    const list = lines.map((l) => `file '${path.join(outDir, "narration", `step-${l.index + 1}.mp3`).replace(/\\/g, "/")}'`).join("\n");
    writeFileSync(path.join(outDir, "narration", "list.txt"), list);
    execFileSync(ffmpeg, ["-y", "-f", "concat", "-safe", "0", "-i", path.join(outDir, "narration", "list.txt"), "-c", "copy", path.join(outDir, "narration", "all.mp3")], { stdio: "ignore" });
  } else voiced = false;

  const pw = await loadPlaywright();
  const outputs = {};
  const missing = {};
  for (const frame of [FORMATS.landscape, FORMATS.portrait]) {
    const rec = await recordFrame(pw, { frame, steps, durations, title: tour.title, outDir, baseUrl, storage });
    missing[frame.name] = rec.missing;
    const base = path.join(outDir, `${topic}-${frame.name}`);
    if (ffmpeg) {
      const args = ["-y", "-i", rec.file, ...(voiced ? ["-i", path.join(outDir, "narration", "all.mp3")] : []), "-i", vtt,
        "-map", "0:v", ...(voiced ? ["-map", "1:a"] : []), "-map", `${voiced ? 2 : 1}:s`,
        "-c:v", "libx264", "-pix_fmt", "yuv420p", ...(voiced ? ["-c:a", "aac"] : []), "-c:s", "mov_text", "-metadata:s:s:0", "language=eng", "-shortest", `${base}.mp4`];
      execFileSync(ffmpeg, args, { stdio: "ignore" });
      outputs[frame.name] = `${base}.mp4`;
    } else {
      renameSync(rec.file, `${base}.webm`);
      outputs[frame.name] = `${base}.webm`;
    }
  }
  const manifest = {
    topicId: tour.topicId, title: tour.title, tourHash: tourHash(steps), steps: steps.length, totalMs: t,
    mode: baseUrl ? "live" : "static stand-in", baseUrl, voice: voiced ? voice : null, captions: path.basename(vtt), outputs,
    targetsNotFound: missing, recordedAt: new Date().toISOString(),
  };
  writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2));
  console.log(JSON.stringify(manifest, null, 2));
}

main().catch((e) => { console.error(e.message); process.exit(1); });
