// scripts/dev/argus-do-mutation-check.mjs
//
// ARGUS does it, the Portal's screens (scope SCOPE_ARGUS_DOES_IT_2026-11-06):
// a green guard proves nothing until it is made to fail on purpose
// (feedback_mutation_test_your_guards).
//
// Each mutation below BREAKS one rule this build added, runs the test that is
// supposed to catch it, and asserts that test goes RED. Then it puts the file
// back, byte for byte, and at the end proves the restore by running every
// guard test green again.
//
//   node --import ./scripts/test-ts-loader.mjs scripts/dev/argus-do-mutation-check.mjs   (every line must say RED)
//
// Before any mutation, every guard test must be GREEN as it stands: a test that
// cannot even load would otherwise "catch" every mutation and prove nothing.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const abs = (p) => path.join(REPO, p);
const LIB = "test/argus-do-lib.test.mjs";
const UI = "test/argus-do-render.test.mjs";
const GATEB = "test/argus-do-tutorials.test.mjs";
const TOPICS = "test/help-topics.test.mjs";
const INVOICE = "test/argus-do-invoice-link.test.mjs";

const MUTATIONS = [
  // The gate
  { id: "M1", what: "the bubble swaps to ARGUS doing it without the server's yes", file: "src/components/argus/AskArgusPanel.tsx",
    find: "const doOn = useArgusDoEnabled(businessId) === true;", to: "const doOn = true;", test: UI },
  { id: "M2", what: "anything truthy reads as enabled", file: "src/lib/argusDo.ts",
    find: "return isRec(d) && d.enabled === true;", to: "return isRec(d) && !!d.enabled;", test: LIB },
  { id: "M16", what: "Home draws the summary card for every business", file: "src/pages/OverviewPage.tsx",
    find: "{argusDoOn && <ArgusDailySummary api={argusDoApi} />}", to: "{<ArgusDailySummary api={argusDoApi} />}", test: UI },
  { id: "M17", what: "the What ARGUS may do row shows for every business", file: "src/components/SubNav.tsx",
    find: ".filter((it) => !it.argusDo || argusDoOn)", to: ".filter((it) => !!it || argusDoOn)", test: UI },
  // Reading the answers
  { id: "M3", what: "a link to another site (or javascript:) is drawn as a link", file: "src/lib/argusDo.ts",
    find: 'return typeof href === "string" && /^\\/(?!\\/)/.test(href) && !/[\\s<>"]/.test(href);', to: 'return typeof href === "string";', test: LIB },
  { id: "M4", what: "an unknown Part is shown raw", file: "src/lib/argusDo.ts",
    find: "    default:\n      return null;\n  }\n}\n\nexport function readTurn", to: "    default:\n      return { type: \"text\", text: JSON.stringify(v) };\n  }\n}\n\nexport function readTurn", test: LIB },
  { id: "M21", what: "outside the pilot list the raw refusal is shown", file: "src/lib/argusDo.ts",
    find: '  if (/"code"\\s*:\\s*"not_enabled"/.test(msg)) return { words: DO_OFF_WORDS, tone: "warn" };\n', to: "", test: LIB },
  // The permission card
  { id: "M5", what: "Change something's Send allows it instead of sending the change", file: "src/components/argus/do/ArgusDoParts.tsx",
    find: 'onChoose(request.id, "no", words);', to: 'onChoose(request.id, "allow_once", words);', test: UI },
  { id: "M6", what: "Always and No send Allow once", file: "src/components/argus/do/ArgusDoParts.tsx",
    find: "onClick={() => onChoose(request.id, b.key as PermissionChoice)}", to: 'onClick={() => onChoose(request.id, "allow_once")}', test: UI },
  { id: "M13", what: "an answered card keeps its buttons", file: "src/components/argus/do/ArgusDoParts.tsx",
    find: "      {done ? (", to: "      {false ? (", test: UI },
  { id: "M7", what: "with a card waiting, the box's words go out as a new question", file: "src/components/argus/do/ArgusDoChat.tsx",
    find: '    if (pending && raw === undefined) { choose(pending, "no", text); return; }\n', to: "", test: UI },
  { id: "M14", what: "a failed answer leaves the card answered (no buttons, nothing done)", file: "src/lib/argusDoStore.ts",
    find: "          delete answered[requestId];\n", to: "", test: LIB },
  // Suggestions, Undo, the conversation
  { id: "M19", what: "Show me first sends the plain Do it", file: "src/components/argus/do/ArgusDoParts.tsx",
    find: "onClick={() => onAsk(showMeFirstAsk(s.ask))}", to: "onClick={() => onAsk(s.ask)}", test: UI },
  { id: "M18", what: "Undo calls nothing real", file: "src/components/argus/do/ArgusDoParts.tsx",
    find: "onClick={() => onUndo(part.undo!.actionId)}", to: 'onClick={() => onUndo("")}', test: UI },
  { id: "M15", what: "the conversation's id is not sent (every question starts a new one)", file: "src/lib/argusDoStore.ts",
    find: "const a = await api.ask(words, { conversationId: state.conversationId, page: page || null });", to: "const a = await api.ask(words, { conversationId: null, page: page || null });", test: LIB },
  { id: "M8", what: "how-do-I questions go to ARGUS instead of the free help", file: "src/lib/argusDo.ts",
    find: "  if (!asksAboutThisPage(t) && !FREE_HELP.test(t)) return { kind: \"do\" };", to: "  return { kind: \"do\" };", test: UI },
  // The rules
  { id: "M9", what: "Always without a limit is allowed on a kind that sends or refunds", file: "src/lib/argusDo.ts",
    find: "  if (!value || value < 1) {", to: "  if (false) {", test: UI },
  { id: "M10", what: "read can be changed", file: "src/pages/argus/ArgusPermissionsPage.tsx",
    find: "disabled={fixed}", to: "disabled={false}", test: UI },
  { id: "M11", what: "money limits are sent in dollars, not cents", file: "src/lib/argusDo.ts",
    find: 'const n = field === "maxAmountCents" ? Math.round(Number(t) * 100) : Number(t);', to: "const n = Number(t);", test: UI },
  { id: "M12", what: "a refused save says Saved.", file: "src/pages/argus/ArgusPermissionsPage.tsx",
    find: "      return doFailure(err).words;\n    }\n  };", to: "      return null;\n    }\n  };", test: UI },
  { id: "M20", what: "the summary asks for today, not yesterday", file: "src/components/argus/do/ArgusDailySummary.tsx",
    find: "const date = useMemo(() => yesterdayIso(now || new Date()), [now]);", to: "const date = useMemo(() => (now || new Date()).toISOString().slice(0, 10), [now]);", test: UI },
  // Gate B
  { id: "G1", what: "the Self Guided presses a button that does something", file: "src/journeys/argusDoJourney.ts",
    find: '        advance: "next",\n        waitForMs: 4000,\n        title: "When you ask for work",', to: '        advance: "click",\n        waitForMs: 4000,\n        title: "When you ask for work",', test: GATEB },
  { id: "G2", what: "a Tour stop points at a hook no screen draws", file: "src/journeys/argusDoJourney.ts",
    find: "        targetSelector: '[data-tour=\"argus-do-new\"]',", to: "        targetSelector: '[data-tour=\"argus-do-start-over\"]',", test: GATEB },
  { id: "G3", what: "the two topics leave Help", file: "src/help/topics.ts",
    find: "askArgusDoIt, argusPermissions, ", to: "", test: TOPICS },
  // The invoice link
  { id: "I1", what: "?invoice= is read but the drawer never opens", file: "src/pages/oliver/OliverInvoicesPage.tsx",
    find: "    setDetailId(open.invoiceId);\n", to: "", test: INVOICE },
  { id: "I2", what: "any ?invoice= value is trusted", file: "src/lib/invoiceDeepLink.ts",
    find: " || !/^[A-Za-z0-9_-]{1,64}$/.test(id)", to: "", test: INVOICE },
];

const LOADER = path.join(REPO, "scripts", "test-ts-loader.mjs");
function run(test) {
  const r = spawnSync(process.execPath, ["--import", `file:///${LOADER.replace(/\\/g, "/")}`, "--test", test], { cwd: REPO, encoding: "utf8" });
  return r.status === 0;
}

const TESTS = [...new Set(MUTATIONS.map((m) => m.test))];
for (const t of TESTS) {
  if (!run(t)) { console.error(`GREEN FIRST failed: ${t} is red before any mutation. Fix it first.`); process.exit(2); }
}

let bad = 0;
for (const m of MUTATIONS) {
  const file = abs(m.file);
  const before = fs.readFileSync(file, "utf8");
  const crlf = before.includes("\r\n");
  const find = crlf ? m.find.replace(/\n/g, "\r\n") : m.find;
  const to = crlf ? m.to.replace(/\n/g, "\r\n") : m.to;
  const count = before.split(find).length - 1;
  if (count !== 1) { console.log(`${m.id} SKIPPED: the text to break is in ${m.file} ${count} times (want 1)`); bad += 1; continue; }
  fs.writeFileSync(file, before.replace(find, () => to));
  let red;
  try { red = !run(m.test); } finally { fs.writeFileSync(file, before); }
  console.log(`${m.id} ${red ? "RED  " : "GREEN"} ${m.what} (${m.test})`);
  if (!red) bad += 1;
}
for (const t of TESTS) {
  if (!run(t)) { console.error(`RESTORE failed: ${t} is red after putting every file back.`); process.exit(3); }
}
console.log(bad ? `${bad} mutation(s) not caught` : `all ${MUTATIONS.length} mutations caught; every file restored and green`);
process.exit(bad ? 1 : 0);
