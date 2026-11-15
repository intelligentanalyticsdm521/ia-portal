/**
 * components/spark/emailTemplateRow.ts — a SPARK email template
 * (lumen.message_template, channel email) as Email Studio opens and saves it.
 *
 * One Creative Studio (Brandon, 11 Nov 2026): the template door opens the
 * same Design Studio every studio is (design/ui/EmailStudio), so this file is
 * only what a TEMPLATE has that an email does not: its row, its name, its
 * category and who it comes from. What a payload looks like is decided here,
 * pure, and driven by `node --test`.
 *
 *   · open:  the row's design (blocks_json: an Email Studio design, an older
 *            builder design, or nothing) and its body_html, through the one
 *            door a stored email comes through (fromBuilderEmail.openStoredEmail);
 *   · save:  the compiled HTML and plain text the senders use, and the design
 *            in blocks_json, the column that has always held it.
 */
import type { FinishedEmail } from "../../design/email/finish";
import type { StoredEmail } from "../../design/email/fromBuilderEmail";
import { isStudioDesign } from "../../design/email/finish";
import { isOldBuilderEmail } from "../../design/email/fromBuilderEmail";

export type TemplateCategory = "transactional" | "marketing" | "system";

export interface EmailTemplateRow {
  id?: number;
  template_key?: string | null;
  name?: string | null;
  description?: string | null;
  category?: TemplateCategory | null;
  subject?: string | null;
  preheader?: string | null;
  body_html?: string | null;
  body_text?: string | null;
  /** THE design: an Email Studio design, an older builder's, or null. */
  blocks_json?: unknown;
  from_name?: string | null;
  from_email?: string | null;
  reply_to?: string | null;
  is_active?: boolean;
  is_system?: boolean;
}

export interface TemplateSettings {
  /** The template's name (only the team sees it). */
  name: string;
  category: TemplateCategory;
  description: string;
  from_name: string;
  from_email: string;
  reply_to: string;
  is_active: boolean;
}

export const DEFAULT_TEMPLATE_SETTINGS: TemplateSettings = {
  name: "",
  category: "marketing",
  description: "",
  from_name: "",
  from_email: "",
  reply_to: "",
  is_active: true,
};

export function settingsFromRow(row: EmailTemplateRow | null | undefined): TemplateSettings {
  if (!row) return { ...DEFAULT_TEMPLATE_SETTINGS };
  return {
    name: row.name || "",
    category: (row.category as TemplateCategory) || "marketing",
    description: row.description || "",
    from_name: row.from_name || "",
    from_email: row.from_email || "",
    reply_to: row.reply_to || "",
    is_active: row.is_active !== false,
  };
}

/** The row, as Email Studio opens it (openStoredEmail). */
export function storedOfTemplate(row: EmailTemplateRow): StoredEmail {
  return { design: row.blocks_json ?? null, html: row.body_html ?? null, subject: row.subject ?? null, preheader: row.preheader ?? null };
}

/** Was this row designed (in Email Studio or the older builder), or is it a body somebody typed? */
export function hasDesign(row: { blocks_json?: unknown } | null | undefined): boolean {
  const v = row?.blocks_json;
  if (v == null || v === "") return false;
  return isStudioDesign(v) || isOldBuilderEmail(v);
}

/**
 * A stable handle for a template, from its name. Derived ONCE, on create, so
 * a rename never repoints what code sends by key.
 */
export function slugifyTemplateKey(name: string): string {
  return (name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 100);
}

function designFields(f: FinishedEmail, s: TemplateSettings) {
  return {
    name: s.name.trim(),
    subject: f.subject,
    preheader: f.preheader || null,
    // Compiled from the design, so every existing sender keeps working.
    body_html: f.html,
    body_text: f.text,
    // THE design, in the column that has always held it.
    blocks_json: f.document_json,
  };
}

export function templateCreateBody(f: FinishedEmail, s: TemplateSettings): Record<string, unknown> {
  const key = slugifyTemplateKey(s.name);
  return {
    ...designFields(f, s),
    template_key: key || null,
    category: s.category,
    description: s.description || null,
    from_name: s.from_name || null,
    from_email: s.from_email || null,
    reply_to: s.reply_to || null,
  };
}

/** An update never sends template_key: a rename must not repoint a transactional send. */
export function templatePatchBody(f: FinishedEmail, s: TemplateSettings): Record<string, unknown> {
  return {
    ...designFields(f, s),
    category: s.category,
    description: s.description || null,
    from_name: s.from_name || null,
    from_email: s.from_email || null,
    reply_to: s.reply_to || null,
    is_active: s.is_active,
  };
}

/** What a template needs before it can be saved, in words. */
export function templateBlockers(f: Pick<FinishedEmail, "subject">, s: Pick<TemplateSettings, "name">): string[] {
  const out: string[] = [];
  if (!s.name.trim()) out.push("a name (This template, on the right)");
  if (!String(f.subject || "").trim()) out.push("a subject line");
  return out;
}
