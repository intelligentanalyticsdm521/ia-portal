// scripts/howto-video/voice.mjs - the How-to video maker's voice (HH4,
// SCOPE_HOWTO_VIDEO_MAKER_2026-11-10). One interface, two voices:
//
//   azureVoice({ key, region, voice })  Azure Speech HD voice, pay per use (per character).
//                                        The key is NOT provisioned yet (Brandon's step 1).
//   stubVoice()                          no key: silent audio exactly as long as the words
//                                        would take (150 words a minute + a pause), so the
//                                        timing, captions and the mp4's audio track are the
//                                        same shape as a voiced run. Nothing is billed.
//   voiceFromEnv(env)                    Azure when AZURE_SPEECH_KEY + AZURE_SPEECH_REGION
//                                        are set, otherwise the stub. Never a half-set voice.
//
// A voice: { name, billed, voice, synthesize(text) -> { wav: Buffer, ms, chars, ssml } }.
// Audio is 24 kHz 16-bit mono PCM WAV (Azure "riff-24khz-16bit-mono-pcm"), so the
// length of a clip and the joined track are worked out from the bytes, with no ffmpeg.
//
// Azure facts (learn.microsoft.com, read 10 Nov 2026): REST POST
// https://{region}.tts.speech.microsoft.com/cognitiveservices/v1, header
// Ocp-Apim-Subscription-Key, Content-Type application/ssml+xml, X-Microsoft-OutputFormat;
// HD voices "<name>:DragonHDLatestNeural" use the same REST API; billed per character.

import { ssmlFor, estimateMs, DEFAULT_VOICE } from "./lib.mjs";

export const SAMPLE_RATE = 24000;
export const OUTPUT_FORMAT = "riff-24khz-16bit-mono-pcm";

/** A 16-bit mono PCM WAV of `ms` silence. PURE. */
export function silentWav(ms, rate = SAMPLE_RATE) {
  const samples = Math.max(0, Math.round((ms / 1000) * rate));
  return wavOf(Buffer.alloc(samples * 2), rate);
}

/** A WAV file around raw 16-bit mono PCM bytes. PURE. */
export function wavOf(pcm, rate = SAMPLE_RATE) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0, "ascii");
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write("WAVE", 8, "ascii");
  h.write("fmt ", 12, "ascii");
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); // PCM
  h.writeUInt16LE(1, 22); // mono
  h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write("data", 36, "ascii");
  h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

/** The PCM bytes and format of a WAV (walks the chunks; Azure may add a LIST chunk). PURE. */
export function readWav(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") throw new Error("not a WAV file");
  let at = 12, fmt = null, data = null;
  while (at + 8 <= buf.length) {
    const id = buf.toString("ascii", at, at + 4);
    const size = buf.readUInt32LE(at + 4);
    const body = at + 8;
    if (id === "fmt ") fmt = { channels: buf.readUInt16LE(body + 2), rate: buf.readUInt32LE(body + 4), bits: buf.readUInt16LE(body + 14) };
    // Streamed WAVs can carry a data size of 0 or 0xFFFFFFFF: the data runs to the end.
    if (id === "data") { data = buf.subarray(body, size === 0 || size === 0xffffffff || body + size > buf.length ? buf.length : body + size); break; }
    at = body + size + (size % 2);
  }
  if (!fmt || !data) throw new Error("WAV without fmt or data");
  if (fmt.channels !== 1 || fmt.bits !== 16) throw new Error(`WAV is ${fmt.channels} channel(s) ${fmt.bits}-bit; expected mono 16-bit`);
  return { ...fmt, pcm: data };
}

/** A WAV's length in milliseconds. PURE. */
export function wavMs(buf) {
  const w = readWav(buf);
  return Math.round((w.pcm.length / 2 / w.rate) * 1000);
}

/** Clips joined into one track, each padded with silence to its step's length. PURE. */
export function joinWavs(clips, stepMs) {
  const parts = [];
  let rate = SAMPLE_RATE;
  clips.forEach((c, i) => {
    const w = readWav(c);
    rate = w.rate;
    const want = Math.round(((stepMs?.[i] ?? 0) / 1000) * rate) * 2;
    parts.push(w.pcm);
    if (want > w.pcm.length) parts.push(Buffer.alloc(want - w.pcm.length));
  });
  return wavOf(Buffer.concat(parts), rate);
}

/** Characters billed for one clip: Azure counts the spoken text (SSML tags are not billed). PURE. */
export function billedChars(text) {
  return String(text ?? "").replace(/\s+/g, " ").trim().length;
}

/** The no-key voice: silence as long as the words would take. Never billed. */
export function stubVoice({ voice = DEFAULT_VOICE } = {}) {
  return {
    name: "stub",
    billed: false,
    voice,
    async synthesize(text) {
      const ssml = ssmlFor(text, voice);
      const ms = estimateMs(text);
      return { wav: silentWav(ms), ms, chars: billedChars(text), ssml };
    },
  };
}

/** Azure Speech (HD voice). `fetchImpl` is for tests. Fails loudly on a non-200; never silently falls back to the stub mid-run. */
export function azureVoice({ key, region, voice = DEFAULT_VOICE, fetchImpl = globalThis.fetch } = {}) {
  if (!key || !region) throw new Error("Azure Speech needs a key and a region.");
  if (!/^[a-z0-9]+$/.test(region)) throw new Error(`not an Azure region: ${region}`);
  return {
    name: "azure",
    billed: true,
    voice,
    async synthesize(text) {
      const ssml = ssmlFor(text, voice);
      const res = await fetchImpl(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: "POST",
        headers: { "Ocp-Apim-Subscription-Key": key, "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": OUTPUT_FORMAT, "User-Agent": "ida-howto-video" },
        body: ssml,
      });
      if (!res.ok) throw new Error(`Azure Speech answered ${res.status}`);
      const wav = Buffer.from(await res.arrayBuffer());
      return { wav, ms: wavMs(wav), chars: billedChars(text), ssml };
    },
  };
}

/** Azure when both settings are present, else the stub. */
export function voiceFromEnv(env = process.env, fetchImpl) {
  const voice = env.AZURE_SPEECH_VOICE || DEFAULT_VOICE;
  if (env.AZURE_SPEECH_KEY && env.AZURE_SPEECH_REGION) return azureVoice({ key: env.AZURE_SPEECH_KEY, region: env.AZURE_SPEECH_REGION, voice, fetchImpl });
  return stubVoice({ voice });
}

/**
 * What a run costs. The HD price is read from AZURE_SPEECH_HD_USD_PER_MILLION_CHARS
 * (Azure pricing page, read before the first paid run); with no price, the cost is null
 * and only the characters are reported. Nothing here holds a price. PURE.
 */
export function costOf(chars, usdPerMillion) {
  const p = Number(usdPerMillion);
  return { chars, usd: Number.isFinite(p) && p > 0 ? Math.round((chars / 1e6) * p * 10000) / 10000 : null };
}
