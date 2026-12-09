// lib/leadFit.ts - the pure half of the lead fit check ("Is it a fit?"), so
// test/lead-fit.test.mjs imports it directly.
//
// Scope: knowledge-base\scopes-and-research\SCOPE_LEAD_FIT_CHECK_2026-11-18.md
// Mockup: knowledge-base\walks\MOCKUP_LEAD_FIT_CHECK_2026-11-18.html (screens 1-4;
// screen 3 is the global version of 18 Nov: up to five yes/no "strong fit
// questions" per saved search, each Must have / Nice to have / Deal-breaker).
//
// The verdict is worked out by LUMEN (a fixed rule over quoted facts; no model
// decides it). This file only READS what the server sends and draws it:
//   lead.fit_verdict    'strong' | 'maybe' | 'not_a_fit' | 'not_checked' | null
//   lead.fit_json       JSON string (Pro and up; null for Standard)
//   lead.fit_shows_json JSON string (every plan): the chips "What their website shows"
//   lead.fit_checked_at ISO or null
// and builds what the screens send back: the bulk Check fit chunks (25 ids a
// call) and a saved search's fit_questions.
//
// Words: plain, American spelling, no em dashes, never "tenant" or "credits".
// The platform that pays for the deeper read is named from the brand file.

import { BRAND } from "../config/brand";

/** Who pays for the deeper read: the platform (scope Q3), by its brand's initials. */
export const FIT_PAYER = BRAND.platformShortName;

export type FitVerdict = "strong" | "maybe" | "not_a_fit" | "not_checked";
export type FitWeight = "must" | "nice" | "dealbreaker";
export type FitOrigin = "ida" | "preset" | "you";
export type FitTone = "yes" | "missing" | "no";

export interface FitSource { label: string; url: string | null }
export interface FitReason { tone: FitTone; text: string; source: FitSource | null }
export interface FitAnswer {
  question: string;
  weight: FitWeight;
  answer: "yes" | "no" | "unclear";
  quote: string | null;
  page: string | null;
}
export interface FitJson {
  version: number;
  verdict: FitVerdict | null;
  depth: "free" | "deep";
  summary: string;
  reasons: FitReason[];
  answers: FitAnswer[];
  opener: string | null;
  checked_at: string | null;
  pages_read: number;
  questions_asked: number;
}
export interface FitChip { key: string; label: string; on: boolean }
export interface FitShows { chips: FitChip[]; checked_at: string | null; depth: "free" | "deep" }

// `all` (server, 18 Nov 2026): every lead the list shows, including those with no website or that are a person.
export type FitCounts = { strong: number; maybe: number; not_a_fit: number; not_checked: number; all?: number };
export interface FitCheckMeta { cost_per_lead: number; cap_per_day: number; used_today: number }

/** The four verdicts in the order the chips and the Call list filter show them. */
export const FIT_VERDICTS: readonly FitVerdict[] = Object.freeze(["strong", "maybe", "not_a_fit", "not_checked"] as FitVerdict[]);

/** The pill's words (Brandon's words, 18 Nov 2026, scope Q5). */
export const FIT_LABEL: Readonly<Record<FitVerdict, string>> = Object.freeze({
  strong: "Strong fit",
  maybe: "Maybe",
  not_a_fit: "Not a fit",
  not_checked: "Not checked",
});

/** The pill's look: Strong fit green, Maybe amber, Not a fit gray, Not checked a dashed outline (mockup .f-*). */
export const FIT_PILL_CLASS: Readonly<Record<FitVerdict, string>> = Object.freeze({
  strong: "bg-emerald-100 text-emerald-800",
  maybe: "bg-amber-100 text-amber-800",
  not_a_fit: "bg-slate-200 text-slate-700",
  not_checked: "border border-dashed border-slate-300 bg-white text-slate-500",
});

/** The one line under the pill when the server sent no summary (mockup screen 2). */
export const FIT_DEFAULT_SUMMARY: Readonly<Record<FitVerdict, string>> = Object.freeze({
  strong: "Their website shows every must have this search asks for.",
  maybe: "Some of what this search asks for is not on their website.",
  not_a_fit: "Today's score gates or a deal-breaker rule this one out.",
  not_checked: "Only the free check has run.",
});

export const FIT_TONE_DOT: Readonly<Record<FitTone, string>> = Object.freeze({
  yes: "bg-emerald-600",
  missing: "bg-amber-500",
  no: "bg-slate-500",
});

/**
 * The score fields Check fit's answer carries since 17 Nov 2026 (the score
 * counts the fit, so a check re-scores the lead). Only the fields that came
 * with a value: an older LUMEN, a re-score that did not run, or a plan that may
 * not see the score sends none, and the lead window keeps what it shows.
 */
export interface LeadScoreFields {
  composite_score?: number;
  hot_warm_cold?: "hot" | "warm" | "cold";
  score_contact_accessibility?: number;
  score_business_health?: number;
  score_findability?: number;
  score_enrichment_depth?: number;
  score_reasons_json?: string;
}
const SCORE_NUMBER_FIELDS = ["composite_score", "score_contact_accessibility", "score_business_health", "score_findability", "score_enrichment_depth"] as const;
export function scoreFieldsOf(data: unknown): LeadScoreFields {
  const d = data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  if (!d || typeof d.composite_score !== "number" || !Number.isFinite(d.composite_score)) return {};
  const out: LeadScoreFields = {};
  for (const k of SCORE_NUMBER_FIELDS) {
    const v = d[k];
    if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
  }
  if (d.hot_warm_cold === "hot" || d.hot_warm_cold === "warm" || d.hot_warm_cold === "cold") out.hot_warm_cold = d.hot_warm_cold;
  if (typeof d.score_reasons_json === "string") out.score_reasons_json = d.score_reasons_json;
  return out;
}

/** A verdict the server sent, or null for anything else. */
export function verdictOf(raw: unknown): FitVerdict | null {
  const v = String(raw ?? "").trim().toLowerCase();
  return (FIT_VERDICTS as readonly string[]).includes(v) ? (v as FitVerdict) : null;
}

/** The pill for a verdict; null draws nothing (no website, a homeowner, Standard). */
export function fitPill(raw: unknown): { verdict: FitVerdict; label: string; className: string } | null {
  const v = verdictOf(raw);
  return v ? { verdict: v, label: FIT_LABEL[v], className: FIT_PILL_CLASS[v] } : null;
}

function obj(raw: unknown): Record<string, unknown> | null {
  if (raw == null || raw === "") return null;
  let v: unknown = raw;
  if (typeof raw === "string") {
    try { v = JSON.parse(raw); } catch { return null; }
  }
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const strOrNull = (v: unknown): string | null => (str(v) || null);
const num = (v: unknown): number => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : 0; };

/** Only a plain web address is ever made a link (the page text is untrusted). */
export function safeUrl(raw: unknown): string | null {
  const s = str(raw);
  return /^https?:\/\/[^\s"'<>]+$/i.test(s) ? s : null;
}

const TONES: readonly FitTone[] = ["yes", "missing", "no"];
const WEIGHTS: readonly FitWeight[] = ["must", "nice", "dealbreaker"];

/** lead.fit_json, parsed and checked; a reason without words is dropped. null when there is none. */
export function parseFitJson(raw: unknown): FitJson | null {
  const o = obj(raw);
  if (!o) return null;
  const reasons: FitReason[] = [];
  for (const r of Array.isArray(o.reasons) ? o.reasons : []) {
    if (!r || typeof r !== "object") continue;
    const x = r as Record<string, unknown>;
    const text = str(x.text);
    if (!text) continue;
    const tone = (TONES as readonly string[]).includes(String(x.tone)) ? (x.tone as FitTone) : "missing";
    const s = x.source && typeof x.source === "object" ? (x.source as Record<string, unknown>) : null;
    const source = s && (str(s.label) || safeUrl(s.url)) ? { label: str(s.label) || "their website", url: safeUrl(s.url) } : null;
    reasons.push({ tone, text, source });
  }
  const answers: FitAnswer[] = [];
  for (const a of Array.isArray(o.answers) ? o.answers : []) {
    if (!a || typeof a !== "object") continue;
    const x = a as Record<string, unknown>;
    const question = str(x.question);
    if (!question) continue;
    answers.push({
      question,
      weight: (WEIGHTS as readonly string[]).includes(String(x.weight)) ? (x.weight as FitWeight) : "nice",
      answer: x.answer === "yes" || x.answer === "no" ? x.answer : "unclear",
      quote: strOrNull(x.quote),
      page: strOrNull(x.page),
    });
  }
  return {
    version: num(o.version) || 1,
    verdict: verdictOf(o.verdict),
    depth: o.depth === "deep" ? "deep" : "free",
    summary: str(o.summary),
    reasons,
    answers,
    opener: strOrNull(o.opener),
    checked_at: strOrNull(o.checked_at),
    pages_read: num(o.pages_read),
    questions_asked: num(o.questions_asked),
  };
}

/** lead.fit_shows_json, parsed and checked; a chip without words is dropped. null when there is none. */
export function parseFitShows(raw: unknown): FitShows | null {
  const o = obj(raw);
  if (!o) return null;
  const chips: FitChip[] = [];
  for (const c of Array.isArray(o.chips) ? o.chips : []) {
    if (!c || typeof c !== "object") continue;
    const x = c as Record<string, unknown>;
    const label = str(x.label);
    if (!label) continue;
    chips.push({ key: str(x.key) || label, label, on: x.on === true });
  }
  return { chips, checked_at: strOrNull(o.checked_at), depth: o.depth === "deep" ? "deep" : "free" };
}

/** The pill's hover (title): the reasons, one after another. Empty when there are none. */
export function fitTip(fitJsonRaw: unknown): string {
  const f = parseFitJson(fitJsonRaw);
  if (!f) return "";
  const lines = f.reasons.map((r) => r.text);
  return (lines.length ? lines.join(" ") : f.summary).trim();
}

/** The summary line under the pill: the server's, else the plain default for the verdict. */
export function fitSummary(f: FitJson | null, verdict: FitVerdict | null): string {
  if (f && f.summary) return f.summary;
  return verdict ? FIT_DEFAULT_SUMMARY[verdict] : "";
}

// ── Who gets a verdict ─────────────────────────────────────────────────────

export interface FitLeadFields {
  kind?: string | null;
  domain?: string | null;
}

/** The sentence the lead window shows instead of a verdict (scope 2b, approved 18 Nov). */
export const FIT_NOT_FOR_THIS_LEAD = "Fit is checked for business leads with a website. Homeowner leads get no verdict.";

/** A homeowner lead: any kind that is set and is not a business ('person', 'household', 'b2c', ...). */
export function isHomeownerLead(l: FitLeadFields): boolean {
  const k = String(l.kind ?? "").trim().toLowerCase();
  return k !== "" && k !== "business";
}

/**
 * The lead's type, shown beside "Is it a fit?", and why a lead with no verdict has none (Codex nov r2, why-this-lead-score:
 * "this lead's type is not explicitly identified there"). type is null while the lead's kind is not set.
 */
export function fitLeadType(l: FitLeadFields): { type: "Homeowner" | "Business" | null; why: string | null } {
  if (isHomeownerLead(l)) return { type: "Homeowner", why: "This lead is a Homeowner. Fit is checked for business leads with a website, so a Homeowner gets no verdict." };
  const hasSite = String(l.domain ?? "").trim() !== "";
  const kind = String(l.kind ?? "").trim() !== "" ? "Business" : null;
  if (hasSite) return { type: kind, why: null };
  return { type: kind, why: `${kind ? "This lead is a Business" : "This lead"} with no website on file. Fit is read from the website, so there is no verdict until one is added.` };
}

/** Fit is checked for business leads with a website only. */
export function canCheckFit(l: FitLeadFields): boolean {
  return !isHomeownerLead(l) && String(l.domain ?? "").trim() !== "";
}

/** The verdict a list row shows: the stored one, else Not checked for a business lead with a website the check
 * has never reached (LUMEN counts and filters it as Not checked), else nothing (D-LEAD-FIT-PILL-BLANK-NEVER-CHECKED). */
export function listFitVerdict(l: FitLeadFields & { fit_verdict?: string | null }): FitVerdict | null {
  const v = verdictOf(l.fit_verdict);
  if (v) return v;
  return canCheckFit(l) ? "not_checked" : null;
}

// ── The footer and the cost words ──────────────────────────────────────────

/** "about $0.13": the cost of n deeper reads at the server's per-lead estimate, 2 decimals. */
export function costDollars(n: number, costPerLead: number): string {
  const cents = Math.round(Math.max(0, n) * Math.max(0, costPerLead) * 100 + 1e-9);
  return (cents / 100).toFixed(2);
}

/** The bulk bar's line (mockup screen 1). */
export function bulkCostLine(n: number, costPerLead: number): string {
  return `${n} picked. Check fit reads up to 3 more pages of each website: about $${costDollars(n, costPerLead)} in all, paid by ${FIT_PAYER}.`;
}

/** The short cost words (scope section 6): "25 leads, about $0.13". */
export function costShort(n: number, costPerLead: number): string {
  return `${n} lead${n === 1 ? "" : "s"}, about $${costDollars(n, costPerLead)}`;
}

/** The lead window's line after only the free check (approved words). */
export const FIT_FREE_ONLY_LINE = `Free check only. Check fit reads up to 3 more pages of their website (About, Team, Careers): about half a cent, paid by ${FIT_PAYER}.`;
/** A lead the check never ran on (an older lead). */
export const FIT_NEVER_CHECKED_LINE = `Not checked yet. Check fit reads up to 3 more pages of their website (About, Team, Careers): about half a cent, paid by ${FIT_PAYER}.`;

function dateWords(iso: string | null | undefined, locale?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString(locale);
}

/**
 * The footer: "Checked 11/18/2026 from 3 pages" after the deeper read, the free-only line after the
 * free check, the never-checked line when nothing ran. `deep` is true only after the deeper read.
 */
export function fitFooter(
  f: FitJson | null,
  shows: FitShows | null,
  checkedAt: string | null | undefined,
  locale?: string,
): { deep: boolean; text: string } {
  const depth = f?.depth ?? shows?.depth ?? null;
  if (depth === "deep") {
    const when = dateWords(f?.checked_at || checkedAt || shows?.checked_at, locale);
    const n = f?.pages_read ?? 0;
    const pages = n > 0 ? ` from ${n} page${n === 1 ? "" : "s"}` : "";
    return { deep: true, text: `Checked${when ? ` ${when}` : ""}${pages}` };
  }
  if (depth === "free" || f || shows || checkedAt) return { deep: false, text: FIT_FREE_ONLY_LINE };
  return { deep: false, text: FIT_NEVER_CHECKED_LINE };
}

// ── The Lead Inbox chips and the bulk calls ────────────────────────────────

export type FitFilter = "all" | FitVerdict;
export const FIT_FILTERS: readonly FitFilter[] = Object.freeze(["all", ...FIT_VERDICTS] as FitFilter[]);

/** A chip's count: All is every lead the list shows (the server's `all`; an older server: the four added up); null counts draw no number (never a made-up one). */
export function fitChipCount(counts: Partial<FitCounts> | null | undefined, key: FitFilter): number | null {
  if (!counts) return null;
  if (key === "all") return counts.all != null ? Number(counts.all) || 0 : FIT_VERDICTS.reduce((s, v) => s + (Number(counts[v]) || 0), 0);
  return Number(counts[key]) || 0;
}

/** "Strong fit (3)", "All (8)"; without counts just the words. */
export function fitChipLabel(key: FitFilter, counts: Partial<FitCounts> | null | undefined): string {
  const words = key === "all" ? "All" : FIT_LABEL[key];
  const n = fitChipCount(counts, key);
  return n == null ? words : `${words} (${n})`;
}

/** The ?fit= value the list sends; "all" sends nothing. */
export function fitQueryValue(f: FitFilter): string | null {
  return f === "all" ? null : f;
}

/** The bulk Check fit sends at most 25 ids a call. */
export const FIT_BULK_CHUNK = 25;

export function chunkIds(ids: number[], size: number = FIT_BULK_CHUNK): number[][] {
  const n = Math.max(1, Math.floor(size));
  const out: number[][] = [];
  for (let i = 0; i < ids.length; i += n) out.push(ids.slice(i, i + n));
  return out;
}

export interface FitBulkChunkResult {
  data?: Array<{ lead_id: number; ok: boolean; fit_verdict?: string | null; error?: string }>;
  checked?: number;
  refused?: number;
  message?: string | null;
}

/** The one green line after a bulk Check fit: how many were checked, how many could not be, and the server's sentence. */
export function bulkResultLine(results: FitBulkChunkResult[]): string {
  let checked = 0, refused = 0;
  let message: string | null = null;
  for (const r of results) {
    checked += Number(r.checked) || 0;
    refused += Number(r.refused) || 0;
    if (r.message) message = r.message;
  }
  const parts = [`Checked the fit of ${checked} lead${checked === 1 ? "" : "s"}.`];
  if (refused > 0) parts.push(`${refused} could not be checked.`);
  if (message) parts.push(message);
  return parts.join(" ");
}

/** After a single Check fit: "Fit checked: Strong fit." */
export function singleResultLine(verdict: unknown): string {
  const v = verdictOf(verdict);
  return v ? `Fit checked: ${FIT_LABEL[v]}.` : "Fit checked.";
}

// ── Find leads: the strong fit questions (mockup screen 3) ─────────────────

export const FIT_MAX_QUESTIONS = 5;
export const FIT_QUESTION_MAX_CHARS = 160;
export const FIT_ASK_MAX_CHARS = 200;

export const FIT_WEIGHTS: ReadonlyArray<{ key: FitWeight; label: string }> = Object.freeze([
  { key: "must", label: "Must have" },
  { key: "nice", label: "Nice to have" },
  { key: "dealbreaker", label: "Deal-breaker" },
]);

export const FIT_QUESTIONS_HELP =
  "The free check runs on every new lead at no cost. The deeper read (your questions, answered from up to 3 more pages of their website) runs when you click Check fit. Business leads with a website only: homeowner leads get no verdict.";

export type FitRowStatus = "accepted" | "suggested" | "removed";

export interface FitQuestionRow {
  text: string;
  weight: FitWeight;
  origin: FitOrigin;
  why?: string;
  status: FitRowStatus;
  /** What it was before Remove, so Undo puts it back. */
  was?: Exclude<FitRowStatus, "removed">;
  editing?: boolean;
}

export interface FitQuestionsPayload {
  questions: Array<{ text: string; weight: FitWeight; origin: FitOrigin; why?: string }>;
  ask: string | null;
  preset: string | null;
}

export interface FitSuggestion { text: string; weight: FitWeight; why?: string; origin?: FitOrigin }
export interface FitPreset { key: string; label: string; questions: Array<{ text: string; weight: FitWeight; why?: string }>; ask: string | null }
export interface FitSuggestResponse {
  suggestions: FitSuggestion[];
  enough_data: boolean;
  note: string | null;
  based_on: { won_deals: number; paid_invoices: number; job_types: number } | null;
  presets: FitPreset[];
}

const weightOf = (w: unknown): FitWeight => ((WEIGHTS as readonly string[]).includes(String(w)) ? (w as FitWeight) : "must");
const originOf = (o: unknown): FitOrigin => (o === "ida" || o === "preset" || o === "you" ? o : "you");
const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function acceptedCount(rows: FitQuestionRow[]): number {
  return rows.filter((r) => r.status === "accepted").length;
}

/** Rows still on the list (not removed). */
export function liveCount(rows: FitQuestionRow[]): number {
  return rows.filter((r) => r.status !== "removed").length;
}

/** Room for another question: fewer than five on the list (removed ones do not count). */
export function canAddQuestion(rows: FitQuestionRow[]): boolean {
  return liveCount(rows) < FIT_MAX_QUESTIONS;
}

/** "2 more questions can be added." */
export function roomLine(rows: FitQuestionRow[]): string {
  const n = Math.max(0, FIT_MAX_QUESTIONS - liveCount(rows));
  return `${n} more question${n === 1 ? "" : "s"} can be added.`;
}

/** Accept a suggestion; refused (unchanged) when five are already in use. */
export function acceptRow(rows: FitQuestionRow[], i: number): FitQuestionRow[] {
  const r = rows[i];
  if (!r || r.status !== "suggested" || acceptedCount(rows) >= FIT_MAX_QUESTIONS) return rows;
  return rows.map((x, j) => (j === i ? { ...x, status: "accepted" } : x));
}

export function removeRow(rows: FitQuestionRow[], i: number): FitQuestionRow[] {
  const r = rows[i];
  if (!r || r.status === "removed") return rows;
  return rows.map((x, j) => (j === i ? { ...x, status: "removed", was: x.status as Exclude<FitRowStatus, "removed">, editing: false } : x));
}

/** Undo a Remove: back to what it was; an accepted one comes back suggested when five are already in use. */
export function undoRemove(rows: FitQuestionRow[], i: number): FitQuestionRow[] {
  const r = rows[i];
  if (!r || r.status !== "removed") return rows;
  const want = r.was ?? "suggested";
  const status: FitRowStatus = want === "accepted" && acceptedCount(rows) >= FIT_MAX_QUESTIONS ? "suggested" : want;
  return rows.map((x, j) => (j === i ? { ...x, status, was: undefined } : x));
}

export function setWeight(rows: FitQuestionRow[], i: number, weight: FitWeight): FitQuestionRow[] {
  return rows.map((x, j) => (j === i ? { ...x, weight } : x));
}

export function startEdit(rows: FitQuestionRow[], i: number): FitQuestionRow[] {
  return rows.map((x, j) => (j === i ? { ...x, editing: true } : x));
}

/**
 * Done editing: the new words (trimmed, 160 characters at most) and the row is in use. A question whose
 * words changed is the business's own ("you"); unchanged, it keeps where it came from. Blank words keep
 * the old ones. A suggestion edited is accepted only while there is room.
 */
export function finishEdit(rows: FitQuestionRow[], i: number, text: string): FitQuestionRow[] {
  const r = rows[i];
  if (!r) return rows;
  const t = String(text ?? "").trim().slice(0, FIT_QUESTION_MAX_CHARS);
  const next = t || r.text;
  const changed = !sameText(next, r.text);
  const room = r.status === "accepted" || acceptedCount(rows) < FIT_MAX_QUESTIONS;
  return rows.map((x, j) => (j === i
    ? { ...x, text: next, origin: changed ? "you" : x.origin, editing: false, status: room ? "accepted" : x.status }
    : x));
}

/** Add a question: a new row in use, open for typing, Must have. Refused when five are on the list. */
export function addQuestion(rows: FitQuestionRow[]): FitQuestionRow[] {
  if (!canAddQuestion(rows) || acceptedCount(rows) >= FIT_MAX_QUESTIONS) return rows;
  return [...rows, { text: "", weight: "must", origin: "you", status: "accepted", editing: true }];
}

/** IDA's suggestions as dashed rows; one already on the list (same words) is not added twice. */
export function addSuggestions(rows: FitQuestionRow[], suggestions: FitSuggestion[]): { rows: FitQuestionRow[]; added: number } {
  const out = [...rows];
  let added = 0;
  for (const s of suggestions || []) {
    const text = str(s?.text).slice(0, FIT_QUESTION_MAX_CHARS);
    if (!text || out.some((r) => sameText(r.text, text))) continue;
    out.push({ text, weight: weightOf(s.weight), origin: "ida", why: str(s.why) || undefined, status: "suggested" });
    added++;
  }
  return { rows: out, added };
}

/** Start from a preset: its questions in use (five at most); what was in use before stays as removed rows, so Undo brings it back. */
export function applyPreset(rows: FitQuestionRow[], preset: FitPreset): FitQuestionRow[] {
  const fromPreset: FitQuestionRow[] = (preset.questions || [])
    .map((q) => ({ text: str(q.text).slice(0, FIT_QUESTION_MAX_CHARS), weight: weightOf(q.weight), origin: "preset" as const, why: str(q.why) || undefined, status: "accepted" as const }))
    .filter((q) => q.text)
    .slice(0, FIT_MAX_QUESTIONS);
  const kept = rows
    .filter((r) => r.text.trim() && r.status === "accepted" && !fromPreset.some((p) => sameText(p.text, r.text)))
    .map((r) => ({ ...r, status: "removed" as const, was: "accepted" as const, editing: false }));
  return [...fromPreset, ...kept];
}

/** What a saved search sends: the questions in use (words set), five at most; the ask; the preset. */
export function fitQuestionsPayload(rows: FitQuestionRow[], ask: string, preset: string | null): FitQuestionsPayload {
  const questions = rows
    .filter((r) => r.status === "accepted" && r.text.trim())
    .slice(0, FIT_MAX_QUESTIONS)
    .map((r) => ({
      text: r.text.trim().slice(0, FIT_QUESTION_MAX_CHARS),
      weight: r.weight,
      origin: r.origin,
      ...(r.why ? { why: r.why } : {}),
    }));
  const a = String(ask ?? "").trim().slice(0, FIT_ASK_MAX_CHARS);
  return { questions, ask: a || null, preset: preset || null };
}

/** A saved search's fit_questions back into the form (every saved question in use). */
export function fitRowsFromSaved(saved: unknown): { rows: FitQuestionRow[]; ask: string; preset: string | null } {
  const o = obj(saved);
  if (!o) return { rows: [], ask: "", preset: null };
  const rows: FitQuestionRow[] = [];
  for (const q of Array.isArray(o.questions) ? o.questions : []) {
    if (!q || typeof q !== "object") continue;
    const x = q as Record<string, unknown>;
    const text = str(x.text).slice(0, FIT_QUESTION_MAX_CHARS);
    if (!text) continue;
    rows.push({ text, weight: weightOf(x.weight), origin: originOf(x.origin), why: str(x.why) || undefined, status: "accepted" });
    if (rows.length >= FIT_MAX_QUESTIONS) break;
  }
  return { rows, ask: str(o.ask).slice(0, FIT_ASK_MAX_CHARS), preset: strOrNull(o.preset) };
}

/** GET /leads/fit-questions/suggest's data, checked. */
export function parseSuggest(raw: unknown): FitSuggestResponse {
  const o = obj(raw) || {};
  const sugg: FitSuggestion[] = [];
  for (const s of Array.isArray(o.suggestions) ? o.suggestions : []) {
    if (!s || typeof s !== "object") continue;
    const x = s as Record<string, unknown>;
    const text = str(x.text);
    if (text) sugg.push({ text, weight: weightOf(x.weight), why: str(x.why) || undefined, origin: "ida" });
  }
  const presets: FitPreset[] = [];
  for (const p of Array.isArray(o.presets) ? o.presets : []) {
    if (!p || typeof p !== "object") continue;
    const x = p as Record<string, unknown>;
    const key = str(x.key);
    const label = str(x.label);
    if (!key || !label) continue;
    const qs = (Array.isArray(x.questions) ? x.questions : [])
      .filter((q): q is Record<string, unknown> => !!q && typeof q === "object")
      .map((q) => ({ text: str(q.text), weight: weightOf(q.weight), why: str(q.why) || undefined }))
      .filter((q) => q.text);
    presets.push({ key, label, questions: qs, ask: strOrNull(x.ask) });
  }
  const b = o.based_on && typeof o.based_on === "object" ? (o.based_on as Record<string, unknown>) : null;
  return {
    suggestions: sugg,
    enough_data: o.enough_data !== false,
    note: strOrNull(o.note),
    based_on: b ? { won_deals: num(b.won_deals), paid_invoices: num(b.paid_invoices), job_types: num(b.job_types) } : null,
    presets,
  };
}

/** "IDA read your own data: 11 won deals, 38 paid invoices, 6 kinds of job." (mockup screen 3) */
export function basedOnLine(b: FitSuggestResponse["based_on"]): string | null {
  if (!b) return null;
  const p = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  return `IDA read your own data: ${p(b.won_deals, "won deal", "won deals")}, ${p(b.paid_invoices, "paid invoice", "paid invoices")}, ${p(b.job_types, "kind of job", "kinds of job")}.`;
}

// ── The Call list (mockup screen 4) ────────────────────────────────────────

export interface CallFit { verdict: FitVerdict; opener: string | null; reasons: string[] }

/** A call row's fit, checked; null when there is none. */
export function normalizeCallFit(raw: unknown): CallFit | null {
  const o = obj(raw);
  if (!o) return null;
  const verdict = verdictOf(o.verdict);
  if (!verdict) return null;
  const reasons = (Array.isArray(o.reasons) ? o.reasons : []).map((r) => str(r)).filter(Boolean);
  return { verdict, opener: strOrNull(o.opener), reasons };
}
