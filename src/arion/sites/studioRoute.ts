/**
 * arion/sites/studioRoute.ts — the address names what Website Studio opens
 * (D-STUDIO-REOPENS-LAST-CACHED, 6 Nov 2026; approved mockup "Website: new
 * pages, and headers and footers you build").
 *
 *   ?studio=page&id=<page id>       Website > Pages, a row's Edit; + New page
 *   ?studio=post&id=<post id>       Website > Posts, a row's Edit; + New post
 *   ?studio=header&id=<part id>     Brand & Layout > Headers & footers, Edit;
 *   ?studio=footer&id=<part id>     Edit header / Edit footer in the Studio
 *   &from=page:<id>                 Edit header from a page's Studio: Back
 *                                   returns to that page's Studio
 *
 * Back from the Studio removes these and the screen shows the list it was
 * opened from (it never left it). The old `?design=website` (one switch that
 * named nothing) reads as the home page.
 *
 * Pure: URLSearchParams in, URLSearchParams out.
 */
export type StudioKind = 'page' | 'post' | 'header' | 'footer';
export interface StudioTarget { kind: StudioKind; id: string }

const KINDS: StudioKind[] = ['page', 'post', 'header', 'footer'];
/**
 * The Studio's own keys (the old ones too, so none of them reopens anything by itself).
 *   &guide=<widget id>   IDA's blog page guide opens on that Posts widget (the
 *                        "Create your blog page first" popup, 12 Nov 2026)
 *   &back=post           the guide offers Back to your post (+ New post sent the owner)
 */
const KEYS = ['studio', 'id', 'from', 'design', 'guide', 'back'];

/** What the address asks the Studio to open, or null. */
export function studioTarget(params: URLSearchParams): StudioTarget | null {
  const k = params.get('studio') as StudioKind | null;
  if (k && KINDS.includes(k)) return { kind: k, id: params.get('id') ?? '' };
  if (params.get('design') === 'website') return { kind: 'page', id: '' };
  return null;
}

/** Where Back goes from the Studio: the target it was opened from, or null (the list). */
export function studioFrom(params: URLSearchParams): StudioTarget | null {
  const raw = params.get('from') ?? '';
  const i = raw.indexOf(':');
  if (i < 0) return null;
  const kind = raw.slice(0, i) as StudioKind;
  return KINDS.includes(kind) ? { kind, id: raw.slice(i + 1) } : null;
}

/** The address that opens this target (and nothing else from before). */
export function openStudio(params: URLSearchParams, t: StudioTarget, from?: StudioTarget | null): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const k of KEYS) next.delete(k);
  next.delete('pageId');
  next.set('studio', t.kind);
  next.set('id', t.id);
  if (from) next.set('from', `${from.kind}:${from.id}`);
  return next;
}

/** Back from the Studio: to the Studio it came from, else the list. */
export function closeStudio(params: URLSearchParams): URLSearchParams {
  const from = studioFrom(params);
  if (from) return openStudio(params, from);
  const next = new URLSearchParams(params);
  for (const k of KEYS) next.delete(k);
  return next;
}

/** The blog page's Studio with IDA's guide open on its Posts widget; `back`: + New post sent the owner here. */
export function openBlogGuide(params: URLSearchParams, pageId: string, widgetId: string, back: boolean): URLSearchParams {
  const next = openStudio(params, { kind: 'page', id: pageId });
  next.set('guide', widgetId);
  if (back) next.set('back', 'post');
  return next;
}

/** A stable key for "this opening": a new target is a new Studio, never the one before it. */
export function studioKey(t: StudioTarget): string {
  return `${t.kind}:${t.id}`;
}
