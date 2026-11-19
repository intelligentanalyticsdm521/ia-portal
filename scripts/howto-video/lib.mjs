// scripts/howto-video/lib.mjs - the How-to video maker's pure parts (HH4,
// SCOPE_HOWTO_VIDEO_MAKER_2026-11-10). PROTOTYPE: no screen, nothing in the app uses it.
//
//   narrationOf(steps)      the words spoken per Tour step (title + body, plain)
//   ssmlFor(text, voice)    Azure Speech SSML for one step (DragonHD supports <voice>, <p>, <s>, <break>)
//   estimateMs(text)        a step's length when there is no voice yet (150 words a minute + a pause)
//   vttOf(cues)             WebVTT captions from [{ startMs, endMs, text }]
//   tourHash(steps)         a fingerprint of what the video shows: when the Tour's words, targets
//                           or routes change, the hash changes and the video is re-recorded
//
// Azure facts (learn.microsoft.com, page updated 24 Sep 2026): HD voices are named
// voicename:DragonHDLatestNeural (e.g. en-US-Ava:DragonHDLatestNeural), work with the
// same REST API as other voices, real-time synthesis only; DragonHD supports <break>.

import crypto from "node:crypto";

export const DEFAULT_VOICE = "en-US-Ava:DragonHDLatestNeural";

const plain = (s) => String(s ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").replace(/\s+([.,!?;:])/g, "$1").trim();

/** One narration line per step. */
export function narrationOf(steps) {
  return (steps || []).map((s, i) => {
    const title = plain(s.title);
    const body = plain(s.body);
    const text = body.toLowerCase().startsWith(title.toLowerCase()) ? body : [title.replace(/[.:]?$/, "."), body].filter(Boolean).join(" ");
    return { index: i, title, text };
  });
}

const xml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

// PRONUNCIATION (Brandon, 13 Nov 2026: "it's still saying I D A not the name Ida"): the name is
// written "IDA" in the captions and on screen and SAID as the name Ida (EYE-duh), never the letters
// (this replaces the letters rule of 23de3b88). The product names are written in caps and said as
// words. Same rule as LUMEN services/ida/voice/speech.js (IDA Presence). Checked on Azure 13 Nov 2026
// (Ava Multilingual): the "Ida" alias reads the same as the word Ida and the IPA phoneme.
// ARION is the IPA phoneme (AIR-ee-on, second stress on "on"), the same as LUMEN speech.js SAY_AS and the
// knowledge base maker voice-lines.mjs. Checked 16 Nov 2026 with Azure speech-to-text: 12 of 12 HD takes (Emma HD,
// Ava HD) say AIR-ee-on; the old /\u02c8\u025bri\u0251n/ and the plain alias "Arion" were heard as "Ryan".
// Written as escapes so this file stays ASCII.
export const ARION_IPA = "\u02c8\u025b\u0279i\u02cc\u0251n";
export const SAY_AS = Object.freeze({ IDA: "Ida", ARION: "Arion", SPARK: "Spark", OLIVER: "Oliver", STELLA: "Stella", FORGE: "Forge", ARGUS: "Argus" });
const SAY_AS_RE = /\bI\.D\.A\.(?![A-Za-z])|\b(IDA|ARION|SPARK|OLIVER|STELLA|FORGE|ARGUS)(&apos;s)?(?![A-Za-z])/g;
const IDA_SAID = '<sub alias="Ida">IDA</sub>';

/** XML-escaped words with the names wrapped for Azure: <sub alias="Ida">IDA</sub>. PURE. */
export function pronounceSsml(escaped) {
  return String(escaped).replace(SAY_AS_RE, (_m, word, poss) => {
    const w = word || "IDA";
    // ARION's possessive is ONE unit (the IPA with the z), never the name then a loose 's.
    if (w === "ARION") return poss ? `<phoneme alphabet="ipa" ph="${ARION_IPA}z">ARION&apos;s</phoneme>` : `<phoneme alphabet="ipa" ph="${ARION_IPA}">ARION</phoneme>`;
    return `<sub alias="${SAY_AS[w]}">${w}</sub>${poss || ""}`;
  });
}

/** True when SSML would not say IDA as the name Ida: any IDA outside <sub alias="Ida">IDA</sub>, or the letters ("I D A" alias or words). PURE. */
export function speaksBareIda(ssml) {
  const s = String(ssml);
  if (/alias="\s*I\.?\s+D\.?\s+A\.?\s*"/i.test(s)) return true;
  const spoken = s.split(IDA_SAID).join(" ").replace(/<[^>]*>/g, " ");
  return /\bIDA\b/.test(spoken) || /\bI\.?\s+D\.?\s+A\b/.test(spoken);
}

export function ssmlFor(text, voice = DEFAULT_VOICE) {
  if (!/^[a-z]{2}-[A-Za-z]{2}-[A-Za-z0-9-]+(:[A-Za-z]+)?$/.test(voice)) throw new Error(`not a voice name: ${voice}`);
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US"><voice name="${xml(voice)}"><p>${pronounceSsml(xml(plain(text)))}</p><break time="600ms"/></voice></speak>`;
}

export function estimateMs(text) {
  const words = plain(text).split(" ").filter(Boolean).length;
  return Math.max(2500, Math.round((words / 150) * 60000) + 800);
}

const ts = (ms) => {
  const t = Math.max(0, Math.round(ms));
  const h = Math.floor(t / 3600000), m = Math.floor((t % 3600000) / 60000), s = Math.floor((t % 60000) / 1000), x = t % 1000;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(x).padStart(3, "0")}`;
};

/** Captions: lines of at most 42 characters, two lines per cue, the step's time shared by its cues. */
export function vttOf(cues) {
  const out = ["WEBVTT", ""];
  let n = 0;
  for (const c of cues || []) {
    const lines = [];
    let cur = "";
    for (const w of plain(c.text).split(" ").filter(Boolean)) {
      if (cur && (cur + " " + w).length > 42) { lines.push(cur); cur = w; } else cur = cur ? cur + " " + w : w;
    }
    if (cur) lines.push(cur);
    const groups = [];
    for (let i = 0; i < lines.length; i += 2) groups.push(lines.slice(i, i + 2).join("\n"));
    const span = (c.endMs - c.startMs) / Math.max(1, groups.length);
    groups.forEach((g, i) => {
      n += 1;
      out.push(String(n), `${ts(c.startMs + i * span)} --> ${ts(c.startMs + (i + 1) * span)}`, g, "");
    });
  }
  return out.join("\n");
}

/** What the video shows, fingerprinted (words, targets, routes, placement). */
export function tourHash(steps) {
  const shape = (steps || []).map((s) => [plain(s.title), plain(s.body), s.targetSelector || "", s.route || "", s.placement || ""]);
  return crypto.createHash("sha256").update(JSON.stringify(shape)).digest("hex").slice(0, 16);
}

/**
 * Re-record when a screen changes: compares every topic's Tour fingerprint now with
 * the one its stored video was made from (howto/index.json).
 *   current: [{ topicId, tourHash }]   index: { topics: { id: { tourHash } } }
 * Returns { toRecord: [{ topicId, reason: "new"|"changed", was, now }], unchanged: [ids],
 * gone: [ids whose Tour no longer exists: their video must come off the Help page] }. PURE.
 */
export function staleTopics(current, index) {
  const have = (index && index.topics) || {};
  const toRecord = [], unchanged = [];
  const seen = new Set();
  for (const c of current || []) {
    seen.add(c.topicId);
    const was = have[c.topicId]?.tourHash || null;
    if (!was) toRecord.push({ topicId: c.topicId, reason: "new", was: null, now: c.tourHash });
    else if (was !== c.tourHash) toRecord.push({ topicId: c.topicId, reason: "changed", was, now: c.tourHash });
    else unchanged.push(c.topicId);
  }
  const gone = Object.keys(have).filter((id) => !seen.has(id)).sort();
  return { toRecord, unchanged, gone };
}

/** The two frames every video is made in. */
export const FORMATS = Object.freeze({
  landscape: { name: "16x9", width: 1280, height: 720 },
  portrait: { name: "9x16", width: 720, height: 1280 },
});
