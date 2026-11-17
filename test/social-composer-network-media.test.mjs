// test/social-composer-network-media.test.mjs
//
// 16 Nov 2026 (D-SOCIAL-LINKEDIN-TEXT-ONLY, the composer half): the composer stops
// offering a network that cannot publish the post's attachments, and X (dropped
// 16 Nov) is never offered. LinkedIn takes text, 1 to 20 JPG/PNG/GIF pictures, or
// ONE MP4 video, never pictures and a video together (arion-func publishLinkedIn).
//
// MUTATIONS (each made, red here, restored):
//   M1 mediaProblem allows a video with pictures            -> "LinkedIn rules" red
//   M2 the destination box ignores mediaBlock (selectable)  -> "the composer wires it" red
//   M3 X back in the offered list                           -> "X is never offered" red
//   M4 Live Previews back on PLATFORMS (17 Nov, D-COMPOSER-X-PREVIEW) -> "no X preview card" red
//   M5 networksShown keeps a retired network unasked        -> "no X preview card" red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { mediaProblem, isVideo, LINKEDIN_MAX_PICTURES, networksShown, RETIRED_NETWORKS } from "../src/lib/socialNetworkMedia.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const COMPOSER = readFileSync(path.join(ROOT, "src/components/myBrand/SocialComposerModal.tsx"), "utf8");

const pic = (t = "image/png") => ({ kind: "image", mime_type: t });
const vid = (t = "video/mp4") => ({ kind: "video", mime_type: t });

test("LinkedIn rules: text, pictures, or one MP4 video; never both", () => {
  assert.equal(mediaProblem("linkedin", []), null);
  assert.equal(mediaProblem("linkedin", [pic()]), null);
  assert.equal(mediaProblem("linkedin", [pic("image/jpeg"), pic("image/gif"), { kind: "logo", mime_type: "image/png" }]), null);
  assert.equal(mediaProblem("linkedin", [vid()]), null);
  assert.equal(mediaProblem("linkedin", [vid(), pic()]), "Pictures or one video, not both");
  assert.equal(mediaProblem("linkedin", [vid(), vid()]), "One video per post");
  assert.equal(mediaProblem("linkedin", [vid("video/quicktime")]), "MP4 videos only");
  assert.equal(mediaProblem("linkedin", [pic("image/webp")]), "JPG, PNG or GIF pictures only");
  assert.equal(mediaProblem("linkedin", Array.from({ length: LINKEDIN_MAX_PICTURES + 1 }, () => pic())), "Up to 20 pictures");
  assert.ok(isVideo({ kind: "image", mime_type: "video/mp4" }));
  for (const net of ["facebook", "instagram"]) assert.equal(mediaProblem(net, [vid(), pic()]), null, `${net} keeps its own rules`);
});

test("the composer wires it: a blocked network is greyed with the reason and dropped from the ticks", () => {
  assert.match(COMPOSER, /import \{ mediaProblem, networksShown \} from "\.\.\/\.\.\/lib\/socialNetworkMedia";/);
  assert.match(COMPOSER, /o\[def\.key\] = mediaProblem\(def\.key, attachedAssets\);/);
  assert.match(COMPOSER, /const selectable = connected && typeAllowed && !blocked;/);
  assert.match(COMPOSER, /for \(const p of prev\) if \(!mediaBlock\[p\]\) next\.add\(p\);/);
  assert.match(COMPOSER, /data-media-block=\{def\.key\}>\{blocked\}</);
});

test("X is never offered (dropped 16 Nov 2026), and no screen words name it beside LinkedIn", () => {
  assert.match(COMPOSER, /const OFFERED_PLATFORMS: PlatformDef\[\] = PLATFORMS\.filter\(\(d\) => d\.key !== "x"\);/);
  assert.match(COMPOSER, /\{OFFERED_PLATFORMS\.map\(\(def\) => \{/);
  assert.ok(!/LinkedIn and X are feed-post platforms/.test(COMPOSER));
});

test("no X preview card (D-COMPOSER-X-PREVIEW, 17 Nov 2026): Live Previews and the per-network tabs skip a retired network", () => {
  const all = ["facebook", "instagram", "x", "linkedin"].map((key) => ({ key }));
  assert.deepEqual(RETIRED_NETWORKS, ["x"]);
  assert.deepEqual(networksShown(all, new Set()).map((d) => d.key), ["facebook", "instagram", "linkedin"]);
  assert.deepEqual(networksShown(all, new Set(["facebook"])).map((d) => d.key), ["facebook", "instagram", "linkedin"]);
  // An old post that named X still opens with its card.
  assert.deepEqual(networksShown(all, new Set(["x"])).map((d) => d.key), ["facebook", "instagram", "x", "linkedin"]);
  // The composer draws both lists through it; PLATFORMS is mapped nowhere else.
  assert.match(COMPOSER, /\{!draft && networksShown\(PLATFORMS, destinations\)\.map\(\(def\) => \{/);
  assert.match(COMPOSER, /\{networksShown\(PLATFORMS, destinations\)\.map\(\(def\) => \{\s*const overflowing/);
  assert.equal((COMPOSER.match(/\bPLATFORMS\.map\(/g) || []).length, 0, "no list maps every network");
});
