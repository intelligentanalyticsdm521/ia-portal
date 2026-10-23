// lib/websiteInquiries.ts — the website's own inquiries, and the one switch
// that sends a form's inquiries on to the SPARK inbox.
//
// FEATURES AUDIT row 41 (2026-10-11). An ARION-only business had no screen
// anywhere that showed the inquiries its website took: arion-api stored them
// (arion.site_form_submission, GET /arion/sites/:siteId/forms) and the Portal
// client getForms had no caller. Website → Overview now lists them.
//
// THE CAPTURE SWITCH. An inquiry reaches SPARK when BOTH hold:
//   1. SPARK is in the business's subscription (platform-api decided owned), and
//   2. the business has not turned the form off: no arion.site_form_config row
//      for (site, form_id), or a row with is_active = 1.
// ON BY DEFAULT (Brandon, 23 Oct 2026; iadm-webhooks requireCaptureIntoSpark):
// a business with SPARK gets its website inquiries in the SPARK inbox without
// finding a switch first. IA's own site sent 0 of 82 while "no row" meant off.
// The row's is_active IS "Send this form to my SPARK inbox"; only an explicit
// is_active = 0 (the business turned it off) keeps a form out, so the switch
// shows ON when there is no row (sendsToSparkOf). The switch writes is_active through
// POST /arion/sites/:siteId/forms/config with ONLY form_id + is_active: since
// arion-api 09bcbdc a key the body does not name keeps its stored value, so a
// flip never touches the form's tags, list or consent (configWithSwitch). A send to another product is a cross-product WRITE:
// undecided never lets it through, so the switch is shown only on a DECIDED
// "SPARK is owned" (captureSwitchState).
//
// Pure on purpose: no React, no fetch, so node --test reads every rule
// (test/website-inquiries.test.mjs).

import type { EntitlementPayload } from './entitlements';

export const SWITCH_LABEL = 'Send this form to my SPARK inbox';
export const NOT_IN_PLAN_SENTENCE = 'Inquiries stay here. Add SPARK to send them to a lead inbox.';
export const UNKNOWN_PLAN_SENTENCE =
  "We couldn't check whether SPARK is in your plan just now, so the SPARK inbox switches are hidden. Every inquiry still lands here.";
export const SECTION_TITLE = 'Website inquiries';
export const FORMS_TITLE = 'Forms';

// ── Spam (22 Oct 2026, the spam lockdown) ──────────────────────────────────
// arion-api judges every inquiry (lib/formSpamGuard.js) and keeps spam,
// marked, sent nowhere. The list shows the inbox and the spam on two tabs;
// "Mark as spam" / "Not spam" teach the checks (simple counted patterns).
export const INBOX_TAB = 'Inquiries';
export const SPAM_TAB = 'Spam';
export const MARK_SPAM_LABEL = 'Mark as spam';
export const NOT_SPAM_LABEL = 'Not spam';
export const SPAM_EXPLAINER =
  'Messages our checks or you marked as spam. They are kept here and sent nowhere: not to SPARK, not to your workflows, and no notification. "Not spam" sends one on.';
export const NO_SPAM_SENTENCE = 'No spam. Messages that look like spam are kept here instead of in your inquiries.';

/**
 * Does this SPARK lead come from a form on the business's own website, with
 * the inquiry's id to mark? (lumen.lead.source 'website_form', external_ref =
 * arion-api's submission id, written by LUMEN /internal/intake/website.)
 */
export function websiteSpamTarget(lead: { source?: string | null; external_ref?: string | null } | null | undefined): string | null {
  if (!lead || lead.source !== 'website_form') return null;
  const ref = str(lead.external_ref);
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ref) ? ref : null;
}

export const LEAD_SPAM_TITLE = 'Mark as spam';
export const LEAD_SPAM_BODY =
  'Takes it out of your inbox and teaches your website\'s spam checks: messages like this one go to spam from now on. Kept under Website, Overview, Spam.';

/** What to tell the owner after a mark. */
export function markedSentence(result: { verdict?: string; delivered?: boolean } | null | undefined): string {
  if (result?.verdict === 'spam') return 'Moved to spam. Messages like this one go to spam from now on.';
  if (result?.delivered) return 'Moved back to your inquiries and sent on, as if it had never been held.';
  return 'Moved back to your inquiries. Messages like this one stay out of spam from now on.';
}

/** The plain reasons a stored verdict carries (newest checks' own words). */
export function spamReasonsOf(row: Pick<SubmissionRow, 'spam_reasons' | 'spam_by'>): string[] {
  if (row.spam_by === 'owner') return ['You marked this as spam.'];
  const list = parseJson<Array<{ text?: string }>>(row.spam_reasons);
  return Array.isArray(list) ? list.map((r) => str(r?.text)).filter(Boolean) : [];
}

/** One row of GET /arion/sites/:siteId/forms (arion.site_form_submission). */
export interface SubmissionRow {
  submission_id: string;
  site_id?: string;
  form_id?: string | null;
  form_type?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  phone?: string | null;
  message?: string | null;
  raw_fields?: string | Record<string, unknown> | null;
  submitted_at?: string | null;
  created_at?: string | null;
  spam_verdict?: 'clean' | 'spam' | null;
  spam_reasons?: string | Array<{ code?: string; points?: number; text?: string }> | null;
  spam_by?: 'auto' | 'owner' | null;
}

/** One row of GET /arion/sites/:siteId/forms/config (arion.site_form_config). */
export interface FormConfigRow {
  config_id?: string;
  form_id: string;
  form_name?: string | null;
  form_type?: string | null;
  field_map?: string | Record<string, unknown> | null;
  is_active?: boolean | number | null;
  apply_tags?: string | string[] | null;
  add_to_list_id?: number | null;
  marketing_optin?: boolean | number | null;
}

export interface InquiryRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  form: string;
  receivedAt: string | null;
  message: string;
  /** Why it is in spam, in the checks' own words (empty in the inbox). */
  spamReasons: string[];
}

function parseJson<T>(v: unknown): T | null {
  if (v == null || v === '') return null;
  if (typeof v !== 'string') return v as T;
  try { return JSON.parse(v) as T; } catch { return null; }
}

function str(v: unknown): string {
  return v == null ? '' : String(v).trim();
}

/** A field from raw_fields, by any of the usual names a WordPress form uses. */
function rawField(raw: Record<string, unknown> | null, names: string[]): string {
  if (!raw) return '';
  for (const n of names) {
    const hit = Object.keys(raw).find((k) => k.toLowerCase() === n);
    if (hit && str(raw[hit])) return str(raw[hit]);
  }
  return '';
}

/** What a form is called on screen: its name, else its type, else its id. */
export function formLabel(formName: unknown, formType: unknown, formId: unknown): string {
  const name = str(formName);
  if (name) return name;
  const type = str(formType);
  const id = str(formId);
  if (type && id) return `${type.charAt(0).toUpperCase()}${type.slice(1)} form (${id})`;
  if (id) return `Form ${id}`;
  if (type) return `${type.charAt(0).toUpperCase()}${type.slice(1)} form`;
  return 'Website form';
}

function timeOf(r: SubmissionRow): number {
  const t = Date.parse(String(r.submitted_at || r.created_at || ''));
  return Number.isNaN(t) ? 0 : t;
}

/** The GET /forms envelope ({ data, meta }) or a bare array, as rows. */
export function submissionsOf(resp: unknown): SubmissionRow[] {
  const data = Array.isArray(resp) ? resp : (resp as { data?: unknown })?.data;
  return Array.isArray(data) ? (data as SubmissionRow[]).filter((r) => r && r.submission_id) : [];
}

export function configsOf(resp: unknown): FormConfigRow[] {
  const data = Array.isArray(resp) ? resp : (resp as { data?: unknown })?.data;
  return Array.isArray(data) ? (data as FormConfigRow[]).filter((r) => r && str(r.form_id)) : [];
}

/** Rows for the Website inquiries list, newest first. */
export function inquiryRows(submissions: SubmissionRow[], configs: FormConfigRow[] = []): InquiryRow[] {
  const names = new Map(configs.map((c) => [str(c.form_id), c.form_name]));
  return [...submissions]
    .sort((a, b) => timeOf(b) - timeOf(a))
    .map((r) => {
      const raw = parseJson<Record<string, unknown>>(r.raw_fields);
      const name = [str(r.first_name), str(r.last_name)].filter(Boolean).join(' ')
        || rawField(raw, ['name', 'your-name', 'full_name', 'fullname']);
      return {
        id: String(r.submission_id),
        name,
        email: str(r.email) || rawField(raw, ['email', 'your-email', 'email_address']),
        phone: str(r.phone) || rawField(raw, ['phone', 'your-phone', 'tel', 'telephone']),
        form: formLabel(names.get(str(r.form_id)), r.form_type, r.form_id),
        receivedAt: r.submitted_at || r.created_at || null,
        message: str(r.message) || rawField(raw, ['message', 'your-message', 'comments']),
        spamReasons: r.spam_verdict === 'spam' ? spamReasonsOf(r) : [],
      };
    });
}

export function isActiveFlag(v: unknown): boolean {
  return v === true || v === 1 || v === '1' || v === 'true';
}

/** is_active stored as off (0 / false): the business turned the form off. */
export function isOffFlag(v: unknown): boolean {
  return v === false || v === 0 || v === '0' || v === 'false';
}

/**
 * Does this form send to the SPARK inbox? The same rule as iadm-webhooks
 * requireCaptureIntoSpark: ON unless a row says is_active = 0. No row is ON.
 */
export function sendsToSparkOf(config: Pick<FormConfigRow, 'is_active'> | null | undefined): boolean {
  return !config || !isOffFlag(config.is_active);
}

export interface SeenForm {
  formId: string;
  label: string;
  formType: string | null;
  /** How many of the loaded inquiries came from this form. */
  count: number;
  /** The saved config row, or null (never set: on by default). */
  config: FormConfigRow | null;
  /** Is "Send this form to my SPARK inbox" on? On when there is no row. */
  sendsToSpark: boolean;
}

/**
 * Every form the site has seen: the distinct form_ids among the inquiries,
 * plus any form that has a config row but no inquiry yet. A form whose
 * submissions carry no form_id cannot be matched to a row (the rule keys on
 * form_id), so it has no switch and follows the default (on with SPARK);
 * unidentifiedCount says how many.
 */
export function formsSeen(submissions: SubmissionRow[], configs: FormConfigRow[]): SeenForm[] {
  const byId = new Map<string, SeenForm>();
  for (const c of configs) {
    const id = str(c.form_id);
    if (!id || byId.has(id)) continue;
    byId.set(id, {
      formId: id, label: formLabel(c.form_name, c.form_type, id), formType: c.form_type ?? null,
      count: 0, config: c, sendsToSpark: sendsToSparkOf(c),
    });
  }
  for (const s of submissions) {
    const id = str(s.form_id);
    if (!id) continue;
    const seen = byId.get(id);
    if (seen) { seen.count += 1; if (!seen.formType && s.form_type) seen.formType = s.form_type; continue; }
    byId.set(id, {
      formId: id, label: formLabel(null, s.form_type, id), formType: s.form_type ?? null,
      count: 1, config: null, sendsToSpark: sendsToSparkOf(null),
    });
  }
  return [...byId.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function unidentifiedCount(submissions: SubmissionRow[]): number {
  return submissions.filter((s) => !str(s.form_id)).length;
}

/**
 * Is the switch offered?
 *   'offer'        platform-api DECIDED SPARK is owned  -> the switches
 *   'not_in_plan'  platform-api DECIDED SPARK is not    -> the one sentence + Add SPARK
 *   'unknown'      no answer, or an undecided one       -> no switches (a send to
 *                  another product never goes through on "we don't know")
 */
export type CaptureSwitchState = 'offer' | 'not_in_plan' | 'unknown';

export function captureSwitchState(payload: EntitlementPayload | null | undefined): CaptureSwitchState {
  if (!payload || payload.decided === false) return 'unknown';
  const node = payload.products?.spark;
  if (!node || node.decided !== true) return 'unknown';
  if (node.owned === true) return 'offer';
  if (node.owned === false) return 'not_in_plan';
  return 'unknown';
}

/**
 * The POST /forms/config body that flips "Send this form to my SPARK inbox".
 *
 * ONLY form_id and is_active (2026-10-11 skeptic pass). arion-api 09bcbdc made
 * the route change only the keys a body names ("a switch flip keeps the
 * form's outcomes"); the first version of this file sent back every column as
 * it was when the PAGE LOADED, so tags, list and consent saved anywhere else
 * after that (another tab, the SPARK outcomes editor, IA) were written back
 * over with the old values, and a stored value this file could not parse
 * (apply_tags kept as plain text) was written back as nothing. Naming only the
 * switch means a flip can never touch an outcome.
 *
 * is_active is always sent as a real true/false: the route reads a MISSING
 * is_active on a new row as ON, and turning a form with no row OFF must write
 * a row with is_active = 0 (that row is the only thing that keeps it out). A form with no row yet also names its
 * form_type (from its inquiries) so the new row is not filed as "contact" when
 * it is a booking form; an existing row's type is never sent.
 */
export interface FormSwitchBody {
  form_id: string;
  is_active: boolean;
  form_type?: string;
}

export function configWithSwitch(form: Pick<SeenForm, 'formId' | 'formType' | 'config'>, on: boolean): FormSwitchBody {
  const body: FormSwitchBody = { form_id: form.formId, is_active: on };
  if (!form.config) {
    const type = str(form.formType);
    if (type) body.form_type = type;
  }
  return body;
}

/** "Oct 11, 2026, 9:42 AM" in the viewer's own zone; '' when unknown. */
export function receivedLabel(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}
