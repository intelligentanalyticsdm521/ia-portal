/**
 * design/studioOpen.ts — what Website Studio opens, decided in one place
 * (D-STUDIO-REOPENS-LAST-CACHED, Brandon 6 Nov 2026: "There is still that bug
 * where even if I hit back and then I hit open website studio it goes to the
 * last cached thing").
 *
 * THE CAUSE (read in the code of feat/design-parity-p2):
 *   1. The Studio was one switch, `?design=website`, that named nothing: the
 *      builder opened the whole website on whatever page its own state started
 *      at, so no button could say "this page".
 *   2. The builder read this browser's copy of the website
 *      (`ia.design.site.v1:<business>:<site>`) and opened it IN PLACE of the
 *      copy the screen that opened it had chosen (`fromBrowser ?? initial`),
 *      and every save that did not reach the account wrote what was on the
 *      screen to that same key. So the next opening, whatever was asked for,
 *      came back to the last thing that had been on the screen.
 *
 * THE RULE NOW: the address names what opens (`?studio=page&id=<page id>`,
 * `post`, `header`, `footer`); the builder opens exactly that page of the copy
 * the opener chose; a builder opened by Website Studio never opens or writes a
 * browser copy of its own (the opener keeps the whole website when a save
 * fails, and offers it by name). Pure.
 */
import type { DesignSite } from "./schema";

export interface BuilderStartInput {
  /** The builder keeps its work on the account. */
  account: boolean;
  /** The account row of the design being opened (null or absent: a new design). */
  accountId?: string | null;
  /** false: Website Studio, which chose the copy itself. */
  browserCopy?: boolean;
  /** What this browser holds under the builder's key (null: nothing). */
  saved: DesignSite | null;
  /** The copy the opener chose. */
  initial: DesignSite | null;
  /** Open on this page (index). */
  initialPage?: number;
}

/**
 * The site and the page the builder opens on, and whether it came from this browser.
 *
 * ONE RULE FOR EVERY STUDIO (one Creative Studio, Brandon 11 Nov 2026: "email
 * studio still has the cache opens whatever you had opened last ... should be
 * same opening as the others. Select from available template or open blank"):
 * the builder opens what the screen that opened it asked for, or nothing (the
 * shared start screen: a template or blank). The only copy of this browser's
 * ever opened is the copy of THE design being opened, by its account row,
 * left there when its last save did not reach the account. A new design, an
 * email, a newsletter issue, a document: never what was on the screen last.
 */
export function builderStart(i: BuilderStartInput): { site: DesignSite | null; page: number; fromBrowser: boolean } {
  const own = i.browserCopy !== false;
  const fromBrowser = i.account && own && !!i.accountId ? i.saved : null;
  const site = fromBrowser ?? i.initial ?? null;
  const last = Math.max(0, (site?.pages.length ?? 1) - 1);
  const page = Math.max(0, Math.min(i.initialPage ?? 0, last));
  return { site, page, fromBrowser: !!fromBrowser };
}

/** The index of the page with this id (""/absent: the home page), or -1 when it is not on the website. */
export function pageIndexOf(site: Pick<DesignSite, "pages">, id: string | null | undefined): number {
  if (!id) return site.pages.length ? 0 : -1;
  return site.pages.findIndex((p) => p.id === id);
}
