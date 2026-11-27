// test/helpers/sisterRepo.mjs — find a file of a SISTER repo (LUMEN, platform-api) for the twin tests.
//
// 27 Nov 2026 (D-TESTS-RED-ON-MAIN-1127): the twin tests read the sister checkout next to this one, and on
// this machine the generic names (LUMEN-API, platform-api, platform-api-septa) are old working trees (one was
// 1,048 commits behind, one has no db/seed at all), so the tests were red whatever the Portal said. Order now:
//   1. the sister named like this repo (int-portal > int-lumen, int-platform), as it stands in that tree, so a
//      review tree meets its own sister;
//   2. otherwise the sister repo's origin/main, read with `git show` out of the first generic checkout that has
//      one (that is the code this Portal main is deployed beside), whatever branch the tree is on;
//   3. otherwise null, and the test skips with its own message.
// The file is copied into the OS temp folder so a test can require() it. Nothing in any sister repo is written.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";

export function sisterFile(root, family, generics, rel) {
  const named = path.basename(root).replace(/portal$/i, family.suffix);
  const byName = path.resolve(root, "..", named, rel);
  if (named !== path.basename(root) && existsSync(byName)) return byName;
  for (const d of generics) {
    const dir = path.resolve(root, "..", d);
    if (!existsSync(path.join(dir, ".git"))) continue;
    try {
      const text = execFileSync("git", ["-C", dir, "show", `origin/main:${rel.split(path.sep).join("/")}`], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
      const out = path.join(tmpdir(), `portal-sister-${family.suffix}`, rel);
      mkdirSync(path.dirname(out), { recursive: true });
      writeFileSync(out, text);
      return out;
    } catch { /* this checkout has no origin/main or no such file: try the next */ }
  }
  for (const d of generics) { const f = path.resolve(root, "..", d, rel); if (existsSync(f)) return f; }
  return null;
}
export const LUMEN = { suffix: "lumen" };
export const PLATFORM = { suffix: "platform" };
