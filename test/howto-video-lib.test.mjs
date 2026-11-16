// HH4 How-to video maker (prototype): narration, SSML for the Azure HD voice, captions,
// and the Tour fingerprint that says when a video must be re-recorded.
import { test } from "node:test";
import assert from "node:assert/strict";
import { narrationOf, ssmlFor, estimateMs, vttOf, tourHash, FORMATS, DEFAULT_VOICE, speaksBareIda } from "../scripts/howto-video/lib.mjs";

test("narration says the step title, then its words, plainly", () => {
  const n = narrationOf([{ title: "The left rail", body: "Each button is a <b>product</b>." }, { title: "Help", body: "Help: three ways in." }]);
  assert.equal(n[0].text, "The left rail. Each button is a product.");
  assert.equal(n[1].text, "Help: three ways in.", "a body that starts with the title is not said twice");
});

test("SSML uses the HD voice and escapes the words", () => {
  const s = ssmlFor("Profit & loss <now>");
  assert.match(s, /<voice name="en-US-Ava:DragonHDLatestNeural">/);
  assert.match(s, /Profit &amp; loss/);
  assert.doesNotMatch(s, /<now>/);
  assert.equal(DEFAULT_VOICE, "en-US-Ava:DragonHDLatestNeural");
  assert.throws(() => ssmlFor("x", 'bad" onload="x'));
});

test("the voice says IDA as the name Ida (never the letters) and the products as words; the captions keep IDA", () => {
  const s = ssmlFor("Ask IDA. IDA's answer came from SPARK and OLIVER, not Ida or an idea.");
  assert.match(s, /Ask <sub alias="Ida">IDA<\/sub>\./);
  assert.match(s, /<sub alias="Ida">IDA<\/sub>&apos;s answer/);
  assert.doesNotMatch(s, /I D A|I\. D\. A\./, "Brandon 13 Nov 2026: never the letters");
  assert.match(s, /<sub alias="Spark">SPARK<\/sub> and <sub alias="Oliver">OLIVER<\/sub>/);
  assert.match(s, /not Ida or an idea/, "Ida and idea are left alone");
  assert.equal(speaksBareIda(s), false);
  assert.equal(speaksBareIda('<speak><voice name="x">Ask IDA</voice></speak>'), true, "the guard catches a bare IDA");
  assert.equal(speaksBareIda('<speak><voice name="x">Ask <sub alias="I D A">IDA</sub></voice></speak>'), true, "the guard catches the old letters alias");
  assert.equal(speaksBareIda('<speak><voice name="x">Ask I. D. A. now</voice></speak>'), true, "the guard catches spelled-out letters");
  const v = vttOf([{ startMs: 0, endMs: 3000, text: "Ask IDA" }]);
  assert.match(v, /Ask IDA/, "captions say IDA");
});

test("captions are valid WebVTT, split into short lines, in order", () => {
  const long = "word ".repeat(40).trim();
  const v = vttOf([{ startMs: 0, endMs: 4000, text: "Hello there." }, { startMs: 4000, endMs: 20000, text: long }]);
  assert.match(v, /^WEBVTT\n\n1\n00:00:00\.000 --> 00:00:04\.000\nHello there\.\n/);
  const cueLines = v.split("\n").filter((l) => /^word/.test(l));
  assert.ok(cueLines.every((l) => l.length <= 42), "every caption line fits");
  assert.ok(estimateMs("one two three") >= 2500);
});

test("the Tour fingerprint changes when the screen's words, target or route change, and only then", () => {
  const a = [{ title: "T", body: "B", targetSelector: "#x", route: "/app" }];
  assert.equal(tourHash(a), tourHash([{ ...a[0], sectionLabel: "ignored" }]));
  assert.notEqual(tourHash(a), tourHash([{ ...a[0], body: "B2" }]));
  assert.notEqual(tourHash(a), tourHash([{ ...a[0], targetSelector: "#y" }]));
  assert.notEqual(tourHash(a), tourHash([{ ...a[0], route: "/app/other" }]));
  assert.deepEqual([FORMATS.landscape.name, FORMATS.portrait.name], ["16x9", "9x16"]);
});

test("ARION is said as the IPA phoneme AIR-ee-on (second stress on 'on'), alone and as a possessive; never the plain alias", () => {
  const s = ssmlFor("Meet ARION. ARION's job is being found.");
  assert.ok(s.includes('<phoneme alphabet="ipa" ph="ˈɛɹiˌɑn">ARION</phoneme>'), s);
  assert.ok(s.includes('<phoneme alphabet="ipa" ph="ˈɛɹiˌɑnz">ARION&apos;s</phoneme> job'), s);
  assert.doesNotMatch(s, /alias="Arion"/, "16 Nov 2026: the alias and the old IPA were heard as Ryan");
  assert.ok(!s.includes("ˈɛriɑn"), "the old spelling is gone");
});
