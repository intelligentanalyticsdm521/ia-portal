// scripts/test-ts-hooks.mjs — module customization hooks for `npm test`.
// Registered by test-ts-loader.mjs; see the note there.
import { readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const TS_EXTS = [".ts", ".tsx"];

/**
 * VITE'S `?url` IMPORTS, under `node --test`.
 *
 * `import url from "…/bebas-neue-latin-400-normal.woff2?url"` is how a module
 * asks Vite for an ASSET'S ADDRESS rather than its contents — the studio's
 * font embedder (adapters/mybrand/fontEmbed.ts) uses it so a missing font file
 * is a BUILD failure rather than a silent fallback in front of a customer.
 *
 * Node has no idea what a .woff2 is and refuses to load one, which took the
 * whole suite down rather than the one module. It is not Node's job to know:
 * the suite tests what the module DOES with the address, never the bytes at
 * it. So the address is handed over as a module exporting the specifier, which
 * is exactly the shape Vite produces and enough for every assertion about it.
 */
const ASSET_URL_QUERY = "?url";

async function isFile(url) {
  try { return (await stat(fileURLToPath(url))).isFile(); } catch { return false; }
}

/** Resolve `./x` / `../x` the way Vite (moduleResolution: Bundler) does. */
export async function resolve(specifier, context, next) {
  if (specifier.endsWith(ASSET_URL_QUERY)) {
    return { url: `data:text/javascript,export default ${JSON.stringify(specifier.slice(0, -ASSET_URL_QUERY.length))}`, shortCircuit: true };
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL) {
    const base = new URL(specifier, context.parentURL).href;
    for (const cand of [base, ...TS_EXTS.map((e) => base + e), ...TS_EXTS.map((e) => `${base}/index${e}`)]) {
      if (await isFile(cand)) return { url: cand, shortCircuit: true };
    }
  }
  return next(specifier, context);
}

/** Transpile .ts/.tsx on the fly (types erased, ESM preserved). */
export async function load(url, context, next) {
  if (TS_EXTS.some((e) => url.endsWith(e))) {
    const source = await readFile(fileURLToPath(url), "utf8");
    const { outputText } = ts.transpileModule(source, {
      fileName: fileURLToPath(url),
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
        verbatimModuleSyntax: false,
      },
    });
    // Vite's import.meta.env does not exist under node: a module that reads it
    // at load (SubNav -> forgeSoftware reads VITE_FORGE_HESTIA_PHASE2) took the
    // whole import chain down, so no test could build the journeys. It reads as
    // an empty, non-DEV environment here (31 Oct 2026, test/help-topics.test.mjs).
    const source2 = outputText.includes("import.meta.env")
      ? outputText.replace(/import\.meta\.env/g, '(globalThis.__TEST_VITE_ENV__ || { MODE: "test", DEV: false, PROD: false, SSR: false })')
      : outputText;
    return { format: "module", source: source2, shortCircuit: true };
  }
  // A plain `import x from "./tokens.json"` (Vite's resolveJsonModule) with no
  // `with { type: "json" }`: hand it over as a default export, the shape Vite
  // produces. config/breakpoints.json is read this way by lib/breakpoints.ts
  // and by tailwind.config.js, so the numbers have one home (mobile app, 23 Oct 2026).
  if (url.startsWith("file:") && url.endsWith(".json") && !context.importAttributes?.type) {
    const source = await readFile(fileURLToPath(url), "utf8");
    return { format: "module", source: `export default ${source};`, shortCircuit: true };
  }
  return next(url, context);
}
