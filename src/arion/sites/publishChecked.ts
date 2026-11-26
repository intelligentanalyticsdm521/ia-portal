/**
 * arion/sites/publishChecked.ts - what a publish tells the owner it left out (N-PUBLISH-DROPS-UNKNOWN-WIDGETS-SILENTLY,
 * 26 Nov 2026). A widget type the compiler does not know draws nothing on the published page; before this the
 * Publish bar said "Version N is live" and nobody was told. This file only READS the design (it never changes what
 * the compiler makes) and sits outside the compiler bundle arion-api carries.
 */
import { compileAndPublish } from './sitePublish';
import { unknownWidgets, publishWarningLines, type PublishWarning } from './unknownWidgets';
// Kept here for the screens and tests that import them from this file (moved to unknownWidgets.ts, 26 Nov 2026).
export { unknownWidgets, publishWarningLines };
export type { PublishWarning };

/** compileAndPublish (unchanged), and the warnings handed back with its result. The publish itself still goes ahead. */
export async function compileAndPublishChecked(...args: Parameters<typeof compileAndPublish>): Promise<Awaited<ReturnType<typeof compileAndPublish>> & { warnings?: PublishWarning[] }> {
  const result = await compileAndPublish(...args);
  const warnings = unknownWidgets(args[1].site);
  return warnings.length ? { ...result, warnings } : result;
}
