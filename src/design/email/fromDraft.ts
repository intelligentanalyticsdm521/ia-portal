/**
 * design/email/fromDraft.ts — an agent's campaign draft opened in Email Studio
 * (scope SCOPE_DRAFT_PREVIEW_AND_BUILDER_EDIT 2026-10-27 §1.2): the draft's own
 * design when it has one (document_json), else its HTML read into the
 * builder's blocks by htmlToWidgets, with its subject and preview line. No
 * model call: the words the agent wrote become the builder's document here.
 */
import type { DesignSite, Section } from "../schema";
import { readStudioDesign } from "./finish";
import { blankEmail } from "./samples";
import { htmlToWidgets } from "./webFormat";
import { siteHoldsWords } from "./heldWords";
import { plainOf } from "../../lib/heldEdit";

export function emailDesignFromDraft(
  draft: { documentJson?: unknown; bodyHtml?: string | null; subject?: string | null; preheader?: string | null },
  businessName: string,
  /** The words a hold names. A saved design that lacks them while the draft's HTML has them is not what was held: the HTML is shown. */
  heldWords: string[] = [],
): DesignSite {
  const own = readStudioDesign(draft.documentJson);
  const subject = (draft.subject || "").trim();
  const preheader = (draft.preheader || "").trim();
  const withMeta = (site: DesignSite): DesignSite => ({
    ...site,
    pages: site.pages.map((p, i) => (i === 0
      ? { ...p, email: { ...p.email, ...(subject ? { subject } : {}), ...(preheader ? { preheader } : {}) } }
      : p)),
  });
  const bodyText = plainOf(draft.bodyHtml).toLowerCase();
  const heldInHtmlOnly = !!own && heldWords.length > 0 && !siteHoldsWords(own, heldWords) && heldWords.some((q) => bodyText.includes(q.trim().toLowerCase()));
  if (own && !heldInHtmlOnly) return withMeta(own);
  const base = blankEmail(businessName, "email");
  const { widgets } = htmlToWidgets(draft.bodyHtml || "");
  if (!widgets.length) return withMeta(base);
  const doc = base.pages[0];
  const sections: Section[] = doc.sections.map((s) => (s.id === "main"
    ? { ...s, columns: [{ ...s.columns[0], widgets }] }
    : s));
  return withMeta({ ...base, pages: [{ ...doc, title: subject || doc.title, sections }] });
}
