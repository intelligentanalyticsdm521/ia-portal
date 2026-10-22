// scripts/dev/email-studio-mutation-check.mjs
//
// Email Studio (22 Oct 2026): a green guard proves nothing until it is made to
// fail on purpose (feedback_mutation_test_your_guards).
//
// Each mutation below BREAKS one guard or rule this build added, runs
// test/design-email.test.mjs, and asserts it goes RED. Then it puts the file
// back, byte for byte, and proves the restore by running the test green again.
//
//   node scripts/dev/email-studio-mutation-check.mjs      (every line must say RED)
//
// The test must be GREEN before any mutation: a test that cannot load would
// otherwise "catch" every mutation and prove nothing.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const TEST = "test/design-email.test.mjs";
const G = "src/design/email/guards.ts";
const C = "src/design/email/compileEmail.ts";

const MUTATIONS = [
  { id: "G1", what: "Gmail's clipping size is forgotten", file: G, find: "export const GMAIL_CLIP_BYTES = 102 * 1024;", to: "export const GMAIL_CLIP_BYTES = 1e9;" },
  { id: "G2", what: "no warning before the clipping size", file: G, find: "export const SIZE_WARN_BYTES = 80 * 1024;", to: "export const SIZE_WARN_BYTES = 102 * 1024;" },
  { id: "G3", what: "a picture without alt text passes", file: G, find: "if (!i.alt.trim()) out.push(", to: "if (false) out.push(" },
  { id: "G4", what: "a picture with an address inboxes cannot reach passes", file: G, find: "else if (!i.absolute) out.push(", to: "else if (false) out.push(" },
  { id: "G5", what: "an expiring library address passes", file: G, find: "else if (i.expiring) out.push(", to: "else if (false) out.push(" },
  { id: "G6", what: "more pictures than words passes", file: G, find: "export const MIN_TEXT_PER_IMAGE = 200;", to: "export const MIN_TEXT_PER_IMAGE = 0;" },
  { id: "G7", what: "any number of pictures passes", file: G, find: "export const MAX_IMAGES = 12;", to: "export const MAX_IMAGES = 1000;" },
  { id: "G8", what: "any number of links passes", file: G, find: "export const MAX_LINKS = 25;", to: "export const MAX_LINKS = 1000;" },
  { id: "G9", what: "spam words are never found", file: G, find: "  return SPAM_PHRASES.filter(", to: "  return [] || SPAM_PHRASES.filter(" },
  { id: "G10", what: "an empty plain-text part passes", file: G, find: "out.push(plain.length >= 20", to: "out.push(true" },
  { id: "G11", what: "a marketing email without the unsubscribe footer passes", file: G, find: "if (marketing && !c.hasFooter) out.push(", to: "if (false) out.push(" },
  { id: "G12", what: "a personal merge tag without a fallback passes", file: G, find: "else if (u.personal && !u.hasFallback) out.push(", to: "else if (false) out.push(" },
  { id: "G13", what: "nothing ever blocks Use or Send", file: G, find: '  return guards.filter((g) => g.level === "stop" && g.id !== "size");', to: "  return guards.filter(() => false);" },
  { id: "G14", what: "clipping blocks the send instead of warning", file: G, find: '  return guards.filter((g) => g.level === "stop" && g.id !== "size");', to: '  return guards.filter((g) => g.level === "stop");' },
  { id: "C1", what: "the footer's unsubscribe link loses its placeholder", file: C, find: '<p style="margin:0"><a href="${UNSUBSCRIBE_TOKEN}"', to: '<p style="margin:0"><a href="#"' },
  { id: "C2", what: "a widget an inbox cannot show is compiled anyway", file: C, find: "    if (!def || !allowed) {", to: "    if (!def) {" },
  { id: "C3", what: "pure black is used as is (not dark-mode safe)", file: C, find: '  if (h === "#000000") return "#111111";', to: "" },
  { id: "C4", what: "a library picture keeps its expiring address", file: C, find: "    let s = lasting || safeSrc(img.src);", to: "    let s = safeSrc(img.src);" },
  { id: "C4b", what: "a finished library picture with no lasting address passes", file: C, find: "    const covered = !!img.assetId && (this.o.imageUrl ? !!lasting : true);", to: "    const covered = !!img.assetId;" },
  { id: "C5", what: "a picture loses its width (Outlook draws it full size)", file: C, find: '}" width="${w}"${h ? ` height="${h}"` : ""} style="${style}"', to: '}"${h ? ` height="${h}"` : ""} style="${style}"' },
  { id: "C6", what: "web fonts load without being asked for", file: C, find: "const fontsLink = webFonts ? googleFontsLink(this.kit) : \"\";", to: "const fontsLink = googleFontsLink(this.kit);" },
  { id: "C7", what: "the plain-text part drops the button's address", file: C, find: "    this.say(href ? `${label}: ${href}` : label);", to: "    this.say(label);" },
  { id: "P1", what: "the Outlook preview keeps rounded corners", file: "src/design/email/inboxPreview.ts", find: '      .replace(/border-radius:[^;"]+;?/g, "")\n', to: "" },
  { id: "P2", what: "the Gmail preview never clips", file: "src/design/email/inboxPreview.ts", find: "    if (byteLength(sent) > GMAIL_CLIP_BYTES) {", to: "    if (false) {" },
  { id: "W1", what: "the unsubscribe footer is published to the website", file: "src/design/email/webFormat.ts", find: '      case "email-footer": left.add("The unsubscribe footer is left out: it only means something in an email."); return;', to: '      case "email-footer": blocks.push({ id: w.id, label: "Footer", html: "<p>Unsubscribe</p>" }); return;' },
  { id: "W2", what: "a pulled post keeps links that only work on the website", file: "src/design/email/webFormat.ts", find: '.replace(/<a href="([^"]*)"/g, (_m, h: string) => `<a href="${esc(absolute(h, base))}"`)', to: "" },
  { id: "U1", what: "the composer never locks Email Studio", file: "src/components/spark/SparkCampaignComposerModal.tsx", find: 'const studioLocked = featureGate.ready && featureGate.locked("spark_email_studio");', to: "const studioLocked = false;" },
  { id: "U2", what: "the builder's Use ignores the stops", file: "src/design/ui/DesignBuilder.tsx", find: "    if (isEmail && stops.length) { setMessage(`Fix this first:", to: "    if (false) { setMessage(`Fix this first:" },
  { id: "U3", what: "Publish to site skips the re-format step", file: "src/pages/spark/SparkNewsletterPage.tsx", find: "              <button onClick={(e) => { e.stopPropagation(); setToWeb(n); }} disabled={publishing === n.id}\n                      title=\"Re-format this issue as a website post, check it, then publish\"", to: "              <button onClick={(e) => { e.stopPropagation(); publish(n.id); }} disabled={publishing === n.id}\n                      title=\"Re-format this issue as a website post, check it, then publish\"" },
];

function runTest() {
  const r = spawnSync(process.execPath, ["--import", "./scripts/test-ts-loader.mjs", "--test", TEST], { cwd: REPO, encoding: "utf8" });
  return r.status === 0;
}

if (!runTest()) { console.error(`${TEST} is not green as it stands; fix it first.`); process.exit(1); }
let bad = 0;
for (const m of MUTATIONS) {
  const p = path.join(REPO, m.file);
  const orig = fs.readFileSync(p, "utf8");
  if (!orig.includes(m.find)) { console.log(`${m.id}  NOT APPLIED (text not found)  ${m.what}`); bad++; continue; }
  fs.writeFileSync(p, orig.replace(m.find, m.to));
  let green;
  try { green = runTest(); } finally { fs.writeFileSync(p, orig); }
  console.log(`${m.id}  ${green ? "GREEN (NOT CAUGHT)" : "RED"}  ${m.what}`);
  if (green) bad++;
}
const restored = runTest();
console.log(`restored: ${restored ? "GREEN" : "RED"}`);
process.exit(bad || !restored ? 1 : 0);
