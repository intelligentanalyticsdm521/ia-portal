// Template versions (Brandon, 8 Dec 2026, Q17): Document Studio > Your templates > Versions on a proposal template.
// Each "Save template updates" keeps the template as it was before that update, who changed it and when
// (oliver-api routes/proposalTemplates.js, migration 361). This is the pure half: the paths, the words, the outline
// View shows. Nothing here reads or writes; the picker and the studio do, and a test asks these.

export interface TemplateVersion {
  version_id: string;
  version_number: number;
  changed_by: string | null;
  changed_at: string | null;
  /** The plain list of what that update changed. */
  changes: string[];
  can_put_back: boolean;
}
export interface TemplateVersionView extends TemplateVersion {
  /** The template as it was before that update. */
  document: unknown;
}

export const versionsPath = (templateId: string) => `/proposal-templates/${encodeURIComponent(templateId)}/versions`;
export const versionPath = (templateId: string, versionId: string) => `${versionsPath(templateId)}/${encodeURIComponent(versionId)}`;
export const restorePath = (templateId: string, versionId: string) => `${versionPath(templateId, versionId)}/restore`;

export const VERSIONS_LABEL = "Versions";
export const VERSIONS_EMPTY = "No saved versions yet. A version is kept each time you press Save template updates on a proposal made from this template.";

/** "Update 3: Dana, 3 Dec 2026 2:10 PM". */
export function versionLine(v: Pick<TemplateVersion, "version_number" | "changed_by" | "changed_at">): string {
  const when = v.changed_at ? new Date(v.changed_at) : null;
  const date = when && !Number.isNaN(when.getTime())
    ? when.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })
    : "date not recorded";
  return `Update ${v.version_number}: ${v.changed_by || "someone"}, ${date}`;
}

/**
 * The second line on each of "Your templates": when it was last edited and that its earlier wording is kept
 * ("Edited Dec 3 · earlier wording kept, see versions"). The date is the row's own; no date, no "Edited".
 */
export function templateHistoryLine(updatedAt?: string | null): string {
  const when = updatedAt ? new Date(updatedAt) : null;
  const kept = "earlier wording kept, see versions";
  if (!when || Number.isNaN(when.getTime())) return kept[0].toUpperCase() + kept.slice(1);
  return `Edited ${when.toLocaleString("en-US", { month: "short", day: "numeric" })} · ${kept}`;
}

/** The question Put back asks (the app's Just checking window). */
export function putBackAsk(templateName: string, v: Pick<TemplateVersion, "version_number">) {
  return {
    title: `Put back the version from before update ${v.version_number}?`,
    body: `${templateName} goes back to how it was before update ${v.version_number}. What it is now is kept as a new version, so you can put it back again. Proposals already made from it do not change.`,
    confirmLabel: "Yes, put it back",
  };
}

interface Widget { kind?: string; props?: Record<string, unknown> }
interface Section { label?: string; columns?: Array<{ widgets?: Widget[] }> }

/** A plain outline of a saved document: each section, its headings, and how many blocks it holds. */
export function outlineOf(document: unknown): string[] {
  const doc = document as { sections?: Section[] } | null;
  if (!doc || !Array.isArray(doc.sections)) return [];
  return doc.sections.map((s, i) => {
    const widgets = (s.columns || []).flatMap((c) => c.widgets || []);
    const heads = widgets.filter((w) => w.kind === "heading" && typeof w.props?.text === "string").map((w) => String(w.props!.text));
    const name = (s.label && String(s.label)) || heads[0] || `Section ${i + 1}`;
    return `${name}: ${widgets.length} ${widgets.length === 1 ? "block" : "blocks"}`;
  });
}
