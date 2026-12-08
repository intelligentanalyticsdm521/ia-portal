// Hotfix 8 Dec 2026 (D-STATIC-SITE-BRAND-FONTS-NOT-LOADED, found on IA Game Lab's live site): the AI website builder
// saves the Brand kit's fonts as bare families ("Oswald"), the page's CSS says --ds-font-heading:Oswald,..., but the
// compiler only loaded fonts it matched by the Typography list's exact stack, so no font link was written and every
// heading fell back to the system font. A bare family, or a stack whose first family is a web font, now loads.
import test from "node:test";
import assert from "node:assert/strict";
import { fontChoice, webFontsUsed, webFontLink } from "../src/design/fonts.ts";
import { compileSite } from "../src/design/compile.ts";
import { iaSampleSite, IA_SAMPLE_KIT } from "../src/design/samples/iaHome.ts";

test("a bare family or a stack picks the web font; a system font or an unknown family does not", () => {
  assert.equal(fontChoice("Oswald")?.label, "Oswald");
  assert.equal(fontChoice("oswald")?.label, "Oswald");
  assert.equal(fontChoice("Oswald,system-ui,sans-serif")?.label, "Oswald");
  assert.equal(fontChoice("'Playfair Display', serif")?.label, "Playfair Display");
  assert.equal(fontChoice("Georgia")?.kind, undefined);
  assert.equal(fontChoice("Comic Sans MS"), undefined);
  assert.deepEqual(webFontsUsed(["Oswald", "Inter", "'Oswald', sans-serif"]).map((f) => f.label), ["Inter", "Oswald"]);
  assert.match(webFontLink(webFontsUsed(["Oswald"])), /fonts\.googleapis\.com\/css2\?family=Oswald:wght@/);
});

test("a site drawn with a Brand kit whose fonts are bare families loads them", () => {
  const kit = { ...IA_SAMPLE_KIT, fonts: { ...IA_SAMPLE_KIT.fonts, heading: "Oswald", body: "Inter" } };
  const page = compileSite(iaSampleSite(), { kit }).pages[0];
  assert.match(page.html, /fonts\.googleapis\.com\/css2\?[^"]*family=Oswald/);
  assert.match(page.html, /fonts\.googleapis\.com\/css2\?[^"]*family=Inter/);
});
