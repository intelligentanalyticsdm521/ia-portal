/**
 * arion/sites/publishChecked.ts - what a publish tells the owner it left out (N-PUBLISH-DROPS-UNKNOWN-WIDGETS-SILENTLY,
 * 26 Nov 2026). A widget type the compiler does not know draws nothing on the published page; before this the
 * Publish bar said "Version N is live" and nobody was told. This file only READS the design (it never changes what
 * the compiler makes) and sits outside the compiler bundle arion-api carries.
 */
import { eachWidget, normalizeSite, type DesignSite } from '../../design/schema';
import { WIDGETS } from '../../design/widgets';
import { compileAndPublish } from './sitePublish';

/** A widget the compiler did not know: its spot is empty on the published page. */
export interface PublishWarning { kind: 'unknown-widget'; type: string; widgetId: string; page: string }

/** Every widget on every page (inside Boxes and Tabs too) whose type the compiler has no definition for. */
export function unknownWidgets(site: DesignSite): PublishWarning[] {
  const out: PublishWarning[] = [];
  normalizeSite(site).pages.forEach((doc, i) => {
    eachWidget(doc.sections ?? [], (w) => {
      if (!WIDGETS[w.type]) out.push({ kind: 'unknown-widget', type: w.type, widgetId: w.id, page: String(doc.title || doc.meta?.slug || `Page ${i + 1}`) });
    });
  });
  return out;
}

/** The plain sentences a publish shows for what was left out (one per page and widget type). */
export function publishWarningLines(warnings: PublishWarning[] | undefined): string[] {
  const groups: Array<{ page: string; type: string; n: number }> = [];
  for (const w of warnings ?? []) {
    const g = groups.find((x) => x.page === w.page && x.type === w.type);
    if (g) g.n += 1; else groups.push({ page: w.page, type: w.type, n: 1 });
  }
  return groups.map(({ page, type, n }) =>
    `The page "${page}" has ${n === 1 ? 'a' : n} "${type}" widget${n === 1 ? '' : 's'} this version of Website Studio cannot publish, so ${n === 1 ? 'its spot is' : 'their spots are'} empty on your website. Remove ${n === 1 ? 'it' : 'them'} or update the app, then publish again.`);
}

/** compileAndPublish (unchanged), and the warnings handed back with its result. The publish itself still goes ahead. */
export async function compileAndPublishChecked(...args: Parameters<typeof compileAndPublish>): Promise<Awaited<ReturnType<typeof compileAndPublish>> & { warnings?: PublishWarning[] }> {
  const result = await compileAndPublish(...args);
  const warnings = unknownWidgets(args[1].site);
  return warnings.length ? { ...result, warnings } : result;
}
