// The agency's name comes from DATA, the platform's name from the brand
// (defect 13 Nov 2026; Brandon 12 Nov: "every release carries both paths ...
// Intelligent Analytics is an AGENCY, whose name must come from data, not
// code"). On UAT the IDA brand path showed "Intelligent Analytics — Consultant
// Mode", the "IA Access Log", "connected to your Intelligent Analytics CRM",
// "IA builds ..." on 42 ARION cards and more, all from code.
//
//   src/lib/agencyWords.ts   fillAgency / agencyOrNeutral: page text writes the
//                            agency as {agency}; the name is filled from
//                            platform-api GET /consulting/agency (lib/agencyName.ts)
//   src/help/brandHelpWords.ts  the generated help index's "IA Insights" words
//                            in the page's brand
//   ConsultantModeBanner     drawn with the agency's name, no em dash
//
// Mutations (each made once, this file red, restored byte for byte):
//   agencyWords.ts fillAgency: `if (n) return n;` -> `if (n) return "IA";`        -> "fillAgency names ..." RED
//   agencyWords.ts fillAgency: the sentence-start branch returns the lower-case words -> "... capitalized ..." RED
//   ConsultantModeBanner.tsx: `{fillAgency("{agency} · Consultant Mode ...", agencyName)}` -> the old
//     "Intelligent Analytics — Consultant Mode ..." text                          -> "the Consultant Mode bar ..." RED
//   SeoOverview.tsx: one `{fillAgency("... {agency} ...", agencyName)}` -> the bare string -> "every {agency} ..." RED
//   brandHelpWords.ts: PLATFORM_WORDS without Cross-Platform                     -> "the help index ..." RED
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import { fillAgency, agencyOrNeutral, AGENCY_TOKEN, NEUTRAL_AGENCY_WORDS } from "../src/lib/agencyWords.ts";
import { brandHelpWords, brandHelpText } from "../src/help/brandHelpWords.ts";

const ROOT = new URL("../", import.meta.url);

describe("the agency's words", () => {
  test("fillAgency names the agency from data wherever {agency} is written", () => {
    assert.equal(AGENCY_TOKEN, "{agency}");
    assert.equal(fillAgency("{agency} builds a 90-day plan.", "Cardinal Digital Agency"), "Cardinal Digital Agency builds a 90-day plan.");
    assert.equal(fillAgency("Let {agency} close the gap. Ask {agency}.", " Northwind "), "Let Northwind close the gap. Ask Northwind.");
    assert.equal(fillAgency("{agency}'s team crafts replies", "Northwind"), "Northwind's team crafts replies");
  });

  test("with no name the words say your service provider, capitalized at the start of a sentence", () => {
    assert.equal(NEUTRAL_AGENCY_WORDS, "your service provider");
    assert.equal(fillAgency("{agency} manages it end-to-end.", null), "Your service provider manages it end-to-end.");
    assert.equal(fillAgency("Multi-location SEO is hard. {agency} manages it.", ""), "Multi-location SEO is hard. Your service provider manages it.");
    assert.equal(fillAgency("Want {agency} to run your SEO?", undefined), "Want your service provider to run your SEO?");
    assert.equal(agencyOrNeutral(null), "your service provider");
    assert.equal(agencyOrNeutral(" Cardinal "), "Cardinal");
  });

  test("a title made of the name reads as the plain title when the name is not known", () => {
    assert.equal(fillAgency("{agency} Consulting · Project hub", null), "Consulting · Project hub");
    assert.equal(fillAgency("{agency} Consulting · Project hub", "Cardinal"), "Cardinal Consulting · Project hub");
    assert.equal(fillAgency("{agency} Access", ""), "Consulting Access");
    assert.equal(fillAgency("{agency} Access", "Cardinal"), "Cardinal Access");
  });

  test("text without the token is returned exactly", () => {
    assert.equal(fillAgency("Talk to us today", "Cardinal"), "Talk to us today");
  });
});

describe("the help index in the page's brand", () => {
  test("IA Insights / IA Cross-Platform read in the brand; the plugin keeps its name; IA is unchanged", () => {
    const idx = { pages: [{ name: "IA Insights — Health", answer: "Open IA Cross-Platform Insights. Install the IA Plugin." }], n: 3 };
    const ida = brandHelpWords(idx, "IDA");
    assert.equal(ida.pages[0].name, "IDA Insights — Health");
    assert.equal(ida.pages[0].answer, "Open IDA Cross-Platform Insights. Install the IA Plugin.");
    assert.equal(ida.n, 3);
    assert.equal(brandHelpWords(idx, "IA"), idx, "the IA white label: the same object, untouched");
    assert.equal(brandHelpText("ARION IA Insights at a glance", "IDA"), "ARION IDA Insights at a glance");
    assert.equal(brandHelpText("IADM Insights", "IDA"), "IADM Insights", "never inside a word");
  });

  test("the app reads the help index through brandHelpWords", () => {
    const src = fs.readFileSync(new URL("src/hooks/useFreeAnswers.ts", ROOT), "utf8");
    // 13 Dec 2026 (Home release): the index is narrowed to the topics this build registers (liveTopicsOnly) before the brand words.
    assert.match(src, /export const HELP_INDEX = brandHelpWords\(\s*liveTopicsOnly\(HELP_INDEX_JSON as unknown as HelpIndex, new Set\(HELP_TOPICS\.map\(\(t\) => t\.id\)\)\),\s*BRAND\.platformShortName,\s*\);/);
  });
});

describe("every {agency} the source writes is filled", () => {
  test("each line that writes {agency} fills it (fillAgency) or hands it to ConsultingUpsell, which fills it", () => {
    const files = [];
    const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(ts|tsx)$/.test(e.name)) files.push(p); } };
    walk(fileURLToPath(new URL("src", ROOT)));
    const bad = [];
    let seen = 0;
    for (const f of files) {
      if (/lib[\\/]agency(Words|Name)\.ts$/.test(f)) continue;
      const src = fs.readFileSync(f, "utf8");
      if (!src.includes("{agency}")) continue;
      const usesUpsell = /<ConsultingUpsell\b/.test(src) || /function ConsultingUpsell\b/.test(src);
      src.split(/\r?\n/).forEach((line, i) => {
        if (!line.includes("{agency}") || /^\s*(\/\/|\*|\/\*)/.test(line)) return;
        seen++;
        if (line.includes("fillAgency(")) return;
        if (usesUpsell && /\b(headline|subtext)=/.test(line)) return;
        bad.push(`${path.relative(fileURLToPath(ROOT), f)}:${i + 1}`);
      });
    }
    assert.ok(seen >= 60, `the agency is written as {agency} on the fixed pages (${seen})`);
    assert.deepEqual(bad, [], "an {agency} that is never filled would show the token");
  });
});

// ── the Consultant Mode bar, drawn ──────────────────────────────────────────
const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/c/x" });
for (const k of ["window", "document", "navigator", "HTMLElement", "Node", "Event", "MouseEvent", "sessionStorage", "localStorage"]) {
  if (globalThis[k] === undefined) globalThis[k] = k === "window" ? dom.window : dom.window[k];
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const NodeMessageChannel = globalThis.MessageChannel;
globalThis.MessageChannel = class {
  constructor() {
    const port1 = { onmessage: null, close() {} };
    this.port1 = port1;
    this.port2 = { postMessage: (data) => setImmediate(() => port1.onmessage?.({ data })), close() {} };
  }
};
globalThis.__agencyWorld = { name: null };

describe("the Consultant Mode bar", () => {
let ui;
before(async () => {
  const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");
  const stubs = {
    name: "agency-stubs",
    setup(b) {
      b.onResolve({ filter: /app\/AppState$/ }, () => ({ path: "appstate", namespace: "stub" }));
      b.onResolve({ filter: /lib\/agencyName$/ }, () => ({ path: "agencyname", namespace: "stub" }));
      b.onLoad({ filter: /^appstate$/, namespace: "stub" }, () => ({ loader: "js", contents: `
        export function useAppState() { return { active: { tenant: { tenantName: "Lakeview Family Dental" } }, bootstrap: { homeTenantId: "H" } }; }` }));
      b.onLoad({ filter: /^agencyname$/, namespace: "stub" }, () => ({ loader: "js", resolveDir: fileURLToPath(new URL("src/lib/", ROOT)), contents: `
        export { fillAgency, agencyOrNeutral } from "./agencyWords.ts";
        export function useAgencyName() { return globalThis.__agencyWorld.name; }` }));
    },
  };
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { ConsultantModeBanner } from "./src/components/consulting/ConsultantModeBanner.tsx";
        export { act };
        export async function mount() {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          await act(async () => { root.render(createElement(ConsultantModeBanner)); });
          return { host, unmount: () => act(() => root.unmount()) };
        }`,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
    plugins: [stubs],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "agency-render-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; });

  test("the Consultant Mode bar names the agency from data, never Intelligent Analytics, with no em dash", async () => {
    dom.window.sessionStorage.setItem("iadm.portal.consultantWorkspace.v1", "true");
    globalThis.__agencyWorld.name = "Cardinal Digital Agency";
    const a = await ui.mount();
    const t = a.host.textContent;
    assert.match(t, /Working in: Lakeview Family Dental/);
    assert.match(t, /Cardinal Digital Agency · Consultant Mode · Your edits are attributed to you\./);
    assert.equal(/Intelligent Analytics|—/.test(t), false);
    a.unmount();

    globalThis.__agencyWorld.name = null;
    const b = await ui.mount();
    assert.match(b.host.textContent, /Your service provider · Consultant Mode/);
    b.unmount();
  });
});
