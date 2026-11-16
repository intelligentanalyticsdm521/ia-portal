// arion/sites/landingList.ts - the Posts hub's landing pages right after a save.
//
// Seen on production 16 Nov 2026: Website > Posts > New landing page > Save said the page was
// ready, but the Landing pages card kept "0 of 5 used" (and "Bring posts over from WordPress"
// stayed hidden) until the page was reloaded. The hub only asked the server again; a read that
// came back without the new page (or not at all) left the card as it was. The save's own answer
// is the truth, so the list is changed from it at once, and the reload that follows only adds to it.
// PURE: no hooks, no fetch.
import type { PostLanding, PostsState } from './siteOpsApi';

export type LandingChange = { saved: PostLanding } | { deleted: string };

const same = (a: string, b: string) => String(a).toLowerCase() === String(b).toLowerCase();

/** The state with one landing page added, replaced (an edit keeps its post count) or removed. */
export function applyLandingChange(state: PostsState | null, change: LandingChange | null): PostsState | null {
  if (!state || !change) return state;
  if ('deleted' in change) return { ...state, landings: state.landings.filter((l) => !same(l.landingId, change.deleted)) };
  const at = state.landings.findIndex((l) => same(l.landingId, change.saved.landingId));
  if (at < 0) return { ...state, landings: [...state.landings, { ...change.saved, posts: change.saved.posts ?? 0 }] };
  const landings = state.landings.slice();
  landings[at] = { ...state.landings[at], ...change.saved, posts: state.landings[at].posts ?? change.saved.posts ?? 0 };
  return { ...state, landings };
}

/**
 * A reload's answer with the save's change applied again: a server read that was made before the
 * save was visible to it must not take the new page (or bring a deleted one) back off the card.
 */
export function reconcileReload(fresh: PostsState, change: LandingChange | null): PostsState {
  return applyLandingChange(fresh, change) ?? fresh;
}
