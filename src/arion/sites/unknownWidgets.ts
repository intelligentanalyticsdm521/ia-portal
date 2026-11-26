/**
 * arion/sites/unknownWidgets.ts - which widgets a publish leaves empty, and the sentences that say so. Pure (design
 * schema and widget registry only, no network), so the compiler bundle arion-api carries can export it too: a scheduled
 * publish names the widget it left out the same way the Publish bar does. Moved out of publishChecked.ts, unchanged.
 */
import { eachWidget, normalizeSite, type DesignSite } from '../../design/schema';
import { WIDGETS } from '../../design/widgets';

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
