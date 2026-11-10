// HH4 How-to video maker: the voice interface (Azure HD voice, stub when no key),
// the store (folder / Azure Blob), and the re-record check.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { staleTopics, tourHash, estimateMs } from "../scripts/howto-video/lib.mjs";
import { stubVoice, azureVoice, voiceFromEnv, silentWav, wavMs, readWav, joinWavs, wavOf, billedChars, costOf } from "../scripts/howto-video/voice.mjs";
import { localStore, blobStore, storeFromEnv, readIndex, writeIndex, recordingPath } from "../scripts/howto-video/store.mjs";

test("the stub voice speaks silence exactly as long as the words would take, and is never billed", async () => {
  const v = stubVoice();
  const out = await v.synthesize("The left rail. Each button is a product.");
  assert.equal(v.billed, false);
  assert.equal(out.ms, estimateMs("The left rail. Each button is a product."));
  assert.equal(wavMs(out.wav), out.ms);
  assert.match(out.ssml, /DragonHDLatestNeural/);
  assert.ok(readWav(out.wav).pcm.every((b) => b === 0), "silence");
});

test("no key means the stub; a half-set key also means the stub (never a broken Azure call)", () => {
  assert.equal(voiceFromEnv({}).name, "stub");
  assert.equal(voiceFromEnv({ AZURE_SPEECH_KEY: "k" }).name, "stub");
  assert.equal(voiceFromEnv({ AZURE_SPEECH_REGION: "eastus" }).name, "stub");
  assert.equal(voiceFromEnv({ AZURE_SPEECH_KEY: "k", AZURE_SPEECH_REGION: "eastus" }).name, "azure");
  assert.equal(voiceFromEnv({ AZURE_SPEECH_VOICE: "en-US-Andrew:DragonHDLatestNeural" }).voice, "en-US-Andrew:DragonHDLatestNeural");
});

test("Azure voice: the documented REST call, the key only in a header, WAV out, length from the bytes", async () => {
  const calls = [];
  const clip = silentWav(1500);
  const fetchImpl = async (url, init) => { calls.push({ url, init }); return { ok: true, status: 200, arrayBuffer: async () => clip }; };
  const v = azureVoice({ key: "secret-key", region: "eastus", fetchImpl });
  const out = await v.synthesize("Profit & loss");
  assert.equal(calls[0].url, "https://eastus.tts.speech.microsoft.com/cognitiveservices/v1");
  assert.equal(calls[0].init.headers["Ocp-Apim-Subscription-Key"], "secret-key");
  assert.equal(calls[0].init.headers["X-Microsoft-OutputFormat"], "riff-24khz-16bit-mono-pcm");
  assert.doesNotMatch(calls[0].url, /secret/);
  assert.match(calls[0].init.body, /Profit &amp; loss/);
  assert.equal(out.ms, 1500);
  assert.equal(out.chars, 13);
  assert.equal(v.billed, true);
});

test("Azure voice fails loudly on an error answer and refuses a bad region", async () => {
  const v = azureVoice({ key: "k", region: "eastus", fetchImpl: async () => ({ ok: false, status: 401 }) });
  await assert.rejects(v.synthesize("x"), /answered 401/);
  assert.throws(() => azureVoice({ key: "k", region: "evil.com/x" }), /not an Azure region/);
  assert.throws(() => azureVoice({ region: "eastus" }), /needs a key/);
});

test("WAVs: Azure's extra chunks are walked; clips join padded to each step's length", () => {
  const a = silentWav(1000), b = silentWav(500);
  const list = Buffer.concat([Buffer.from("LIST"), Buffer.from([4, 0, 0, 0]), Buffer.from("INFO")]);
  const withList = Buffer.concat([a.subarray(0, 36), list, a.subarray(36)]);
  assert.equal(wavMs(withList), 1000);
  const joined = joinWavs([a, b], [1400, 900]);
  assert.equal(wavMs(joined), 2300, "each clip padded to its step");
  assert.throws(() => readWav(Buffer.from("nope")), /not a WAV/);
  assert.equal(wavMs(wavOf(Buffer.alloc(48000))), 1000);
});

test("cost: characters always counted; a price only when one is set (none is held in code)", () => {
  assert.equal(billedChars("  two  words "), 9);
  assert.deepEqual(costOf(500000, undefined), { chars: 500000, usd: null });
  assert.deepEqual(costOf(500000, "30"), { chars: 500000, usd: 15 });
});

test("re-record check: new and changed Tours are re-recorded, unchanged are not, removed ones come off", () => {
  const a = [{ title: "T", body: "B", targetSelector: "#x", route: "/a" }];
  const b = [{ title: "T", body: "B2", targetSelector: "#x", route: "/a" }];
  const index = { topics: { one: { tourHash: tourHash(a) }, two: { tourHash: tourHash(a) }, old: { tourHash: "x" } } };
  const r = staleTopics([{ topicId: "one", tourHash: tourHash(a) }, { topicId: "two", tourHash: tourHash(b) }, { topicId: "three", tourHash: tourHash(a) }], index);
  assert.deepEqual(r.unchanged, ["one"]);
  assert.deepEqual(r.toRecord.map((x) => [x.topicId, x.reason]), [["two", "changed"], ["three", "new"]]);
  assert.deepEqual(r.gone, ["old"]);
  assert.deepEqual(staleTopics([], null), { toRecord: [], unchanged: [], gone: [] });
});

test("folder store: recordings by topic and fingerprint, the index round-trips, no path escapes", async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "howto-store-"));
  const s = localStore(dir);
  assert.deepEqual(await readIndex(s), { topics: {} });
  await writeIndex(s, { topics: { one: { tourHash: "abc" } } });
  assert.deepEqual(await readIndex(s), { topics: { one: { tourHash: "abc" } } });
  assert.equal(recordingPath("one", "abc", "one-16x9.mp4"), "howto/one/abc/one-16x9.mp4");
  assert.throws(() => recordingPath("..", "abc", "x"), /not a store path/);
  await assert.rejects(s.put("../escape.txt", Buffer.from("x")), /not a store path/);
  assert.equal(storeFromEnv({}, dir).kind, "folder");
});

test("Blob store: Put Blob as a BlockBlob with the SAS, 404 means no index yet, the container URL is checked", async () => {
  const calls = [];
  const fetchImpl = async (url, init) => { calls.push({ url, init }); return init.method === "GET" ? { ok: false, status: 404 } : { ok: true, status: 201 }; };
  const s = blobStore({ containerUrl: "https://idamedia.blob.core.windows.net/howto-videos", sas: "?sv=1&sig=abc", fetchImpl });
  assert.deepEqual(await readIndex(s), { topics: {} });
  await s.put("howto/one/abc/one.vtt", Buffer.from("WEBVTT"), "text/vtt");
  assert.equal(calls[1].url, "https://idamedia.blob.core.windows.net/howto-videos/howto/one/abc/one.vtt?sv=1&sig=abc");
  assert.equal(calls[1].init.headers["x-ms-blob-type"], "BlockBlob");
  assert.equal(calls[1].init.headers["Content-Type"], "text/vtt");
  assert.throws(() => blobStore({ containerUrl: "https://evil.example.com/x", sas: "s" }), /not a Blob container URL/);
  assert.equal(storeFromEnv({ HOWTO_VIDEO_CONTAINER_URL: "https://a.blob.core.windows.net/c", HOWTO_VIDEO_SAS: "s" }, "x").kind, "blob");
  assert.equal(storeFromEnv({ HOWTO_VIDEO_CONTAINER_URL: "https://a.blob.core.windows.net/c" }, "x").kind, "folder", "half-set = the folder");
});
