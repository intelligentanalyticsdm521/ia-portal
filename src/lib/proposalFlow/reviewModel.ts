/**
 * lib/proposalFlow/reviewModel.ts — the review screen's Slice 2 rules
 * (proposal flow; Brandon approved 17 Nov 2026; mockup screens 7, 10 and 11;
 * scope sections 8, 8.2, 8.3 and 10.4).
 *
 *   More             Change locations · Save as template · Download PDF ·
 *                    Update information · Open in Document Studio
 *   Preview as       a customer picker: change the customer and it refills
 *   The save choice  "You updated the template RII Snow Removal (standard)":
 *                    Save template updates | Save for this customer only
 *   Update information  last year's proposal, this year's numbers, as a NEW
 *                    draft (Brandon, 18 Nov 2026: "create a copy/refresh which
 *                    creates a new one and then you can refresh it with
 *                    current dates, prices, etc.")
 *
 * Pure: no React, no fetch. The server decides what changed
 * (oliver-api lib/proposalFold.js, lib/proposalFill.js refreshPlan).
 */

export interface TemplateEdit {
  template_name: string;
  source_kind: "saved" | "starter" | "built";
  can_update: boolean;
  customer_only: boolean;
  changes: Array<{ key: string; what: "added" | "removed" | "changed"; text: string }>;
}

export interface MenuItem { key: "locations" | "template" | "pdf" | "refresh" | "studio"; label: string; tour: string }

/** The More menu, in the mockup's order, for a draft or a proposal already sent. */
export function moreMenu(status: string | null | undefined): MenuItem[] {
  const draft = (status || "draft") === "draft";
  const items: MenuItem[] = [];
  if (draft) items.push({ key: "locations", label: "Change locations", tour: "proposal-review-change-locations" });
  items.push({ key: "template", label: "Save as template", tour: "proposal-review-save-template" });
  items.push({ key: "pdf", label: draft ? "Download PDF (marked Draft)" : "Download PDF", tour: "proposal-review-pdf" });
  items.push({ key: "refresh", label: "Update information", tour: "proposal-review-update-information" });
  if (draft) items.push({ key: "studio", label: "Open in Document Studio (one-off design)", tour: "proposal-review-studio" });
  return items;
}

/** The PDF's file name: PROP-00156-draft.pdf for a draft. */
export function pdfFileName(number: string | null | undefined, status: string | null | undefined): string {
  const base = String(number || "proposal").replace(/[^A-Za-z0-9._-]+/g, "-");
  return `${base}${(status || "draft") === "draft" ? "-draft" : ""}.pdf`;
}

/** Does Save draft (or Send) ask first? Only a draft whose edit changed something the template owns. */
export function saveChoiceNeeded(check: { status?: string; template_edit?: TemplateEdit | null } | null | undefined): boolean {
  return !!check && (check.status || "draft") === "draft" && !!check.template_edit && check.template_edit.changes.length > 0;
}

/** The box's words (mockup screen 10). */
export function saveChoiceWords(edit: TemplateEdit, customerName: string) {
  const own = edit.source_kind === "saved" && edit.can_update;
  const copyName = `${edit.template_name.replace(/\s*\(your copy\)$/i, "")} (your copy)`;
  return {
    title: `You updated the template ${edit.template_name}`,
    changedHead: "What changed",
    updateLabel: own ? "Save template updates" : "Save as your own template",
    updateLine: own
      ? "Future proposals from this template get these changes. This proposal keeps them too. No customer names, addresses or measurements go into the template."
      : `IDA templates are the same for every business, so your changes become your own template, ${copyName}. This proposal keeps them too. No customer names, addresses or measurements go into it.`,
    customerLabel: "Save for this customer only",
    customerLine: `Only ${customerName || "this customer"}'s proposal changes. The template stays as it is.`,
  };
}

/** "The template was updated on 18 Nov." under What's wrong, with Update information beside it. */
export function templateUpdatedLine(u: { on: string; template_name: string } | null | undefined): string | null {
  if (!u) return null;
  const d = new Date(u.on);
  const day = Number.isNaN(d.getTime()) ? "" : ` on ${d.toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" }).replace(/^(\w+) (\d+)$/, "$2 $1")}`;
  return `The template ${u.template_name} was updated${day}. This draft is as it was made.`;
}

/* ── Update information ───────────────────────────────────────────────── */

export interface RefreshChange { id: string; kind: string; text: string; before?: string; after?: string; why?: string; default: boolean; map?: string }
export interface RefreshPlan {
  changes: RefreshChange[]; location_changes: RefreshChange[]; untouched: string[];
  totals_before: { per_storm: number; once_a_season: number };
  totals_after: { per_storm: number; once_a_season: number };
  current: boolean;
}

/** Ticked to begin with: what the server marks default. A hand-set price and every location change start unticked. */
export function refreshDefaults(plan: RefreshPlan | null): string[] {
  if (!plan) return [];
  return [...plan.changes, ...plan.location_changes].filter((c) => c.default).map((c) => c.id);
}

/** Tick or untick one change. */
export function toggleChange(ticked: string[], id: string): string[] {
  return ticked.includes(id) ? ticked.filter((x) => x !== id) : [...ticked, id];
}

/** The save button's words. */
export function refreshSaveLabel(ticked: number): string {
  return ticked ? `Save as a new proposal (${ticked} change${ticked === 1 ? "" : "s"})` : "Save as a new proposal (no changes)";
}

/** Nothing to update. */
export const NOTHING_TO_UPDATE = "Everything on this proposal is current.";

export const REFRESH_INTRO = "Same template, same layout. Nothing is saved yet. Saving makes a NEW draft; this proposal stays exactly as it is.";

export default {
  moreMenu, pdfFileName, saveChoiceNeeded, saveChoiceWords, templateUpdatedLine,
  refreshDefaults, toggleChange, refreshSaveLabel, NOTHING_TO_UPDATE, REFRESH_INTRO,
};
