// scripts/server-publish-build.mjs - bundle the Website Studio compiler for arion-api and hash its source
// (used by scripts/build-server-publish.mjs and test/server-publish-bundle.test.mjs).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { build } from "esbuild";

export const ENTRY = "src/arion/sites/serverPublishEntry.ts";

/** { code, inputs }: the bundle and the Portal source files in it (node_modules left out of the hash). */
export async function buildServerPublish(root) {
  const r = await build({
    absWorkingDir: root,
    entryPoints: [ENTRY],
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node20",
    write: false,
    metafile: true,
    logLevel: "silent",
    legalComments: "none",
  });
  const inputs = Object.keys(r.metafile.inputs).filter((p) => !p.includes("node_modules")).map((p) => p.replace(/\\/g, "/")).sort();
  return { code: r.outputFiles[0].text, inputs };
}

/** sha256 over each source file's path and text (line endings as LF, so a Windows checkout hashes the same). */
export function sourceHash(root, inputs) {
  const h = crypto.createHash("sha256");
  for (const rel of inputs) {
    h.update(rel);
    h.update("\0");
    h.update(fs.readFileSync(path.join(root, rel), "utf8").replace(/\r\n/g, "\n"));
    h.update("\0");
  }
  return h.digest("hex");
}
