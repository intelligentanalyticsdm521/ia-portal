// idaWebsiteChanges.ts - changing a Website Studio website by asking IDA (PLAN_IDA_WORK 7.6;
// mockup walks/MOCKUP_WEBSITE_CHANGES_BY_ARGUS_2026-11-10.html, refreshed 16 Nov: "Ask IDA").
//
// LUMEN sends a website change as a permission card (kind website.publish) with a `website` part:
// the page, the change before and after (or the new page's sections), and the Preview address.
// The Portal draws it as the mockup draws it (components/argus/do/WebsiteChangeCard.tsx):
//
//   A change      "Here is the change for the Contact page", the words struck out and the new
//                 words, then Approve | Preview the page | Change it | No, and
//                 "Uses a little of your AI usage this month."
//   A new page    "A new page, Gutter Cleaning, is ready to look at", what it holds, "Nothing is
//                 on your site until you approve it.", then Approve and publish | Preview the page
//                 | Keep as a draft
//
// Approve is the owner's allow once (ARION saves the change in Website Studio as a kept version);
// the answer's done card carries publish { siteId } when nothing else unpublished would go live with
// it, and the Portal then publishes the website with the same compile as the Publish button
// (arion/sites/useIdaWebsitePublisher.ts). Undo does the same in reverse.
//
// PURE: no React, no MSAL, no import.meta (test/ida-website-changes.test.mjs imports it directly).

export interface WebsiteDiffRow { where: string; label: string; before: string; after: string }

export interface WebsiteCard {
  proposalId: string;
  siteId: string;
  pageId: string;
  pageTitle: string;
  newPage: boolean;
  diff: WebsiteDiffRow[];
  /** A new page's sections ("Intro", "What we do", "Prices", "Quote form"). */
  parts: string[];
  menu: { label: string; href: string } | null;
  preview: string | null;
}

/** What a done card or an Undo asks the Portal to publish. */
export interface WebsitePublish { siteId: string; env: "production" }

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A Portal page address (never another site's link on a card). */
const portalPath = (v: unknown): string | null => {
  const s = str(v);
  return s.startsWith("/app/") && !s.startsWith("//") ? s : null;
};

/** The card's website part, or null when the request is not a website change. PURE. */
export function readWebsiteCard(v: unknown): WebsiteCard | null {
  if (!isRec(v)) return null;
  const proposalId = str(v.proposalId).toLowerCase();
  if (!GUID.test(proposalId)) return null;
  const diff = arr(v.diff).filter(isRec).slice(0, 12).map((r) => ({
    where: str(r.where), label: str(r.label), before: typeof r.before === "string" ? r.before : "", after: typeof r.after === "string" ? r.after : "",
  }));
  const menu = isRec(v.menu) && str(v.menu.label) ? { label: str(v.menu.label), href: str(v.menu.href) } : null;
  return {
    proposalId, siteId: str(v.siteId), pageId: str(v.pageId), pageTitle: str(v.pageTitle) || "the page",
    newPage: v.newPage === true, diff, parts: arr(v.parts).map(str).filter(Boolean).slice(0, 8), menu, preview: portalPath(v.preview),
  };
}

/** publish { siteId } on a done card or an Undo answer, or null. PURE. */
export function readWebsitePublish(v: unknown): WebsitePublish | null {
  if (!isRec(v)) return null;
  const siteId = str(v.siteId);
  return GUID.test(siteId) ? { siteId, env: "production" } : null;
}

/** The mockup's words, in one place (a test reads them against the mockup). */
export const WEBSITE_CARD_WORDS = Object.freeze({
  changeTitle: (page: string) => `Here is the change for the ${page} page`,
  pageTitle: (page: string) => `A new page, ${page}, is ready to look at`,
  approve: "Approve",
  approvePage: "Approve and publish",
  preview: "Preview the page",
  change: "Change it",
  no: "No",
  keep: "Keep as a draft",
  usage: "Uses a little of your AI usage this month.",
  nothingYet: "Nothing is on your site until you approve it.",
  changePlaceholder: "For example: say 7am instead of 7",
  changeLabel: "What should IDA change?",
  previewTitle: (page: string) => `Preview: ${page}`,
  previewNote: "This is how the page will look with the change. Nothing on your website has changed yet.",
  previewLoading: "Getting the preview ready...",
  previewGone: "The preview could not be shown. Nothing on your website has changed.",
  publishing: "Publishing your website...",
  published: (version: number | null) => `Published${version ? `: version ${version} is live` : ""}. Website Studio keeps the earlier version.`,
  publishFailed: (why: string) => `The change is saved in Website Studio but it did not publish: ${why} Press Publish in Website Studio to try again.`,
});

const SECTION_WORDS = ["", "One section", "Two sections", "Three sections", "Four sections", "Five sections", "Six sections"];

/** "Three sections: what we do, prices, and a quote form." (the new-page card's line). PURE. */
export function pageLine(parts: readonly string[]): string | null {
  const p = parts.map((x) => x.toLowerCase());
  if (!p.length) return null;
  const list = p.length === 1 ? p[0] : `${p.slice(0, -1).join(", ")}, and ${p[p.length - 1]}`;
  return `${SECTION_WORDS[p.length] || `${p.length} sections`}: ${list}.`;
}

/** The new page's line from what it holds: the mockup reads "what we do, prices ... and a quote form". PURE. */
export function newPageWords(card: Pick<WebsiteCard, "parts" | "menu">): string[] {
  const out: string[] = [];
  const line = pageLine(card.parts.filter((x) => x.toLowerCase() !== "intro"));
  if (line) out.push(line);
  if (card.menu) out.push(`It goes at the end of your ${card.menu.label === "Main" ? "main" : card.menu.label} menu.`);
  return out;
}

/** The buttons, in the mockup's order, for each card. PURE. */
export function websiteButtons(card: Pick<WebsiteCard, "newPage">): Array<{ key: "approve" | "preview" | "change" | "no"; label: string; choice: "allow_once" | "no" | null }> {
  return card.newPage
    ? [
      { key: "approve", label: WEBSITE_CARD_WORDS.approvePage, choice: "allow_once" },
      { key: "preview", label: WEBSITE_CARD_WORDS.preview, choice: null },
      { key: "no", label: WEBSITE_CARD_WORDS.keep, choice: "no" },
    ]
    : [
      { key: "approve", label: WEBSITE_CARD_WORDS.approve, choice: "allow_once" },
      { key: "preview", label: WEBSITE_CARD_WORDS.preview, choice: null },
      { key: "change", label: WEBSITE_CARD_WORDS.change, choice: null },
      { key: "no", label: WEBSITE_CARD_WORDS.no, choice: "no" },
    ];
}

/** What a card says once it was answered. PURE. */
export function websiteAnsweredWords(card: Pick<WebsiteCard, "newPage">, choice: string, change: string | null): string {
  if (change) return `You asked for a change: ${change}`;
  if (choice === "allow_once") return card.newPage ? "Approved. IDA is putting the page on your website." : "Approved. IDA is putting the change on your website.";
  return card.newPage ? "Kept as a draft." : "Not changed.";
}

/** GET /argus/do/website/changes/:id, for Preview the page. PURE. */
export interface WebsiteChangeView { proposalId: string; pageId: string; pageTitle: string; newPage: boolean; status: string; design: unknown | null; conflict: string | null }
export function readWebsiteChangeView(body: unknown): WebsiteChangeView | null {
  const d = isRec(body) && isRec(body.data) ? body.data : body;
  if (!isRec(d)) return null;
  const proposalId = str(d.proposalId).toLowerCase();
  if (!GUID.test(proposalId)) return null;
  return {
    proposalId, pageId: str(d.pageId), pageTitle: str(d.pageTitle) || "the page", newPage: d.newPage === true, status: str(d.status),
    design: isRec(d.design) ? d.design : null, conflict: str(d.conflict) || null,
  };
}

export const websiteChangePath = (proposalId: string) => `/api/v1/argus/do/website/changes/${encodeURIComponent(proposalId)}`;

// -- the publish after Approve or Undo ----------------------------------------------------------------

/**
 * Who publishes: the chat that is open registers the Portal's own publish (it has the site's
 * operations, the Brand kit and the compile). One at a time; the store calls it only for an answer
 * that just came back, never for a conversation read again, so nothing republishes on a reload.
 */
export type WebsitePublisher = (p: WebsitePublish) => Promise<{ ok: true; version: number | null } | { ok: false; why: string }>;
let publisher: WebsitePublisher | null = null;

export function setWebsitePublisher(fn: WebsitePublisher | null): () => void {
  publisher = fn;
  return () => { if (publisher === fn) publisher = null; };
}

/** Publish, and the sentence the chat shows (null when there is nothing to publish or nobody to do it). */
export async function publishWebsite(p: WebsitePublish | null | undefined): Promise<{ words: string; ok: boolean } | null> {
  if (!p || !publisher) return null;
  try {
    const r = await publisher(p);
    return r.ok ? { ok: true, words: WEBSITE_CARD_WORDS.published(r.version) } : { ok: false, words: WEBSITE_CARD_WORDS.publishFailed(r.why) };
  } catch (e) {
    return { ok: false, words: WEBSITE_CARD_WORDS.publishFailed(String((e as Error)?.message || "something went wrong.")) };
  }
}
