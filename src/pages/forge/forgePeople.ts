/**
 * forgePeople.ts — the screen rules for HESTIA's people work (Phase 3, stream V:
 * volunteer hours D7, demographics and units of service D8, outcomes D9, and
 * the "Needs review" mark).
 *
 * THE API ENFORCES; THIS ONLY DECIDES WHAT A SCREEN SHOWS. forge-api never
 * sends a demographic field to board or read-only, refuses hours outside 0-24
 * and an outcome tied to another client's assistance. What is decided here is
 * which fields a form asks for (the organisation's "Collect demographics" and
 * "Record units of service" switches, both OFF by default, so a form does not
 * change until an administrator turns them on), how a date of birth is shown
 * (an age band, never the date), and the words for an outcome's result.
 *
 * Pure: only type imports, no React, no import.meta.env, so the rules are
 * tested directly (test/forge-people.test.mjs).
 */
import type { EntityConfig, FieldDef, RelatedDef } from './forgeConfig';

/* ------------------------------------------------------------- the switches */

/** What this organisation's forms ask, from its settings. Off until read. */
export interface OrgFeatures {
  /** "Collect demographics": the client form asks date of birth, gender, … */
  demographics: boolean;
  /** "Record units of service": the service form asks how many, and of what. */
  units: boolean;
  /** "Track funder reports sent" (stream P, D15): the Funding Applications form asks when each report was sent. */
  funder_reports: boolean;
}

export const FEATURES_OFF: OrgFeatures = { demographics: false, units: false, funder_reports: false };

export type FormSwitchKey = 'collect_demographics' | 'record_service_units' | 'track_funder_reports';

/** The two switches on Organization Setup, in the words that page shows. */
export const FORM_SWITCHES: Array<{ key: FormSwitchKey; label: string; help: string }> = [
  {
    key: 'collect_demographics',
    label: 'Collect demographics',
    help: 'The client form asks for date of birth, gender, race and ethnicity, veteran status, household size, '
      + 'household income and primary language. Every one is optional. Board members and read-only members never '
      + 'see them. The record and the list show a date of birth as an age band, like 35-44; staff and administrators '
      + 'see the date itself on the edit form, in History and in exports.',
  },
  {
    key: 'record_service_units',
    label: 'Record units of service',
    help: 'The service form asks how many were delivered, and of what — hours, visits, sessions. Optional.',
  },
  {
    key: 'track_funder_reports',
    label: 'Track funder reports sent',
    help: 'The Funding Applications form asks the date each report was sent to the funder. A report marked sent '
      + 'is no longer listed as due. Without it, a report counts as due until its date passes.',
  },
];

/** What a switch says once it has saved. */
export function switchSavedText(key: FormSwitchKey, on: boolean): string {
  if (key === 'collect_demographics') {
    return on
      ? 'Saved. The client form now asks for demographics.'
      : 'Saved. The client form no longer asks for demographics. Anything already recorded is kept.';
  }
  if (key === 'track_funder_reports') {
    return on
      ? 'Saved. The Funding Applications form now asks when each report was sent.'
      : 'Saved. The Funding Applications form no longer asks when reports were sent. Dates already recorded are kept.';
  }
  return on
    ? 'Saved. The service form now asks for units of service.'
    : 'Saved. The service form no longer asks for units of service. Anything already recorded is kept.';
}

/** The switches from GET /forge/settings. Anything but a plain true is off. */
export function featuresFromSettings(settings: Record<string, unknown> | null | undefined): OrgFeatures {
  return {
    demographics: settings?.collect_demographics === true,
    units: settings?.record_service_units === true,
    funder_reports: settings?.track_funder_reports === true,
  };
}

/**
 * One record type's configuration as THIS organisation and THIS person see
 * it. A field tagged with a feature that is off is not on the form, the
 * record, the list or the file; a sensitive field is not shown to someone the
 * API does not send it to (board, read-only), so they never see a column of
 * blanks. Everything else is untouched — with both switches off and the
 * viewer able to see everything, the configuration is returned AS IT IS.
 */
export function applyOrgFeatures(
  cfg: EntityConfig, features: OrgFeatures & Partial<Record<AdminFeature, boolean>>, viewer: { seeSensitive: boolean },
): EntityConfig {
  const keep = (f: FieldDef) => {
    if (f.feature && features[f.feature] !== true) return false;
    if (f.sensitive && !viewer.seeSensitive) return false;
    return true;
  };
  /* A tab tagged with an administrator's feature (volunteer hours, outcomes)
     is there only while it is on — unknown counts as off. */
  const keepTab = (r: RelatedDef) => !r.feature || features[r.feature] === true;
  const related = cfg.related;
  if (cfg.fields.every(keep) && (!related || related.every(keepTab))) return cfg;
  return {
    ...cfg,
    fields: cfg.fields.filter(keep),
    ...(related ? { related: related.filter(keepTab) } : {}),
  };
}

/** The features under Customize → Features that hide a tab or a column. */
export type AdminFeature = 'volunteer_hours' | 'outcomes' | 'assistance_payments';

/**
 * The record configuration as the RELEASE allows it. Hours, outcomes,
 * demographics, units and the review filter need forge-api's migrations
 * 019-021; until the release turns them on, every field, tab and filter they
 * add is taken out, so every screen shows exactly what it did before. The full
 * configuration itself is never changed.
 */
export function releasePeopleFeatures<K extends string>(
  entities: Record<K, EntityConfig>, enabled: boolean,
): Record<K, EntityConfig> {
  if (enabled) return entities;
  const out = {} as Record<K, EntityConfig>;
  for (const key of Object.keys(entities) as K[]) {
    const cfg = entities[key];
    const { reviewFilter: _review, ...rest } = cfg;
    out[key] = {
      ...rest,
      fields: cfg.fields.filter((f) => !f.feature && !f.release),
      ...(cfg.related ? { related: cfg.related.filter((r) => !r.release) } : {}),
    } as EntityConfig;
  }
  return out;
}

/* ------------------------------------------------------- date of birth */

const BANDS: Array<[number, number | null, string]> = [
  [0, 17, 'Under 18'], [18, 24, '18-24'], [25, 34, '25-34'], [35, 44, '35-44'],
  [45, 54, '45-54'], [55, 64, '55-64'], [65, 74, '65-74'], [75, null, '75 and over'],
];

/** Whole years between a date of birth and today, in calendar dates (no time zone drift). */
export function ageOn(dob: string, today: Date): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dob ?? ''));
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const ty = today.getUTCFullYear();
  const tm = today.getUTCMonth() + 1;
  const td = today.getUTCDate();
  let age = ty - y;
  if (tm < mo || (tm === mo && td < d)) age -= 1;
  return age < 0 ? null : age;
}

/**
 * The age band a screen shows instead of a date of birth: "35-44", "Under
 * 18", "75 and over". The date itself is only ever on the edit form, which
 * only staff and administrators open. '—' when there is no date.
 */
export function ageBand(dob: unknown, today: Date = new Date()): string {
  if (dob === null || dob === undefined || dob === '') return '—';
  const age = ageOn(String(dob), today);
  if (age === null) return '—';
  const band = BANDS.find(([lo, hi]) => age >= lo && (hi === null || age <= hi));
  return band ? band[2] : '—';
}

/* ------------------------------------------------------------- outcomes */

/** An outcome's result, in the words a screen shows. Stored as the key. */
export const RESULT_CHOICES: Array<{ value: string; label: string }> = [
  { value: 'achieved', label: 'Achieved' },
  { value: 'improved', label: 'Improved' },
  { value: 'maintained', label: 'Maintained' },
  { value: 'declined', label: 'Declined' },
  { value: 'not_achieved', label: 'Not achieved' },
];

/** The label for a stored choice; the stored text itself if it is not one of them. */
export function choiceLabel(choices: Array<{ value: string; label: string }> | undefined, v: unknown): string {
  if (v === null || v === undefined || v === '') return '—';
  return choices?.find((c) => c.value === String(v))?.label ?? String(v);
}

/** Pill tone for a result: good news green, no change slate, bad news amber. */
export function resultTone(v: unknown): 'green' | 'slate' | 'amber' {
  if (v === 'achieved' || v === 'improved') return 'green';
  if (v === 'declined' || v === 'not_achieved') return 'amber';
  return 'slate';
}

/* ---------------------------------------------------------------- hours */

const hoursWord = (n: number) => `${Number.isInteger(n) ? n : Number(n.toFixed(2))} ${n === 1 ? 'hour' : 'hours'}`;

/** "1 hour", "12.5 hours" — never "12.500000001". */
export function formatHours(v: unknown): string {
  const n = Number(v);
  return Number.isFinite(n) ? hoursWord(Math.round(n * 100) / 100) : '—';
}

/**
 * What a volunteer's Hours tab says above its entries: the total, and this
 * calendar year's part of it. The rows are the tab's own (archived entries are
 * not in them), so this is the same sum the Volunteers list and the API's
 * totals give.
 */
export function hoursSummary(rows: Array<Record<string, unknown>>, today: Date = new Date()): string {
  if (!rows.length) return 'No hours recorded yet.';
  const year = String(today.getUTCFullYear());
  let all = 0;
  let thisYear = 0;
  for (const r of rows) {
    const h = Number(r.hours);
    if (!Number.isFinite(h)) continue;
    all += h;
    if (String(r.worked_on ?? '').slice(0, 4) === year) thisYear += h;
  }
  const entries = `${rows.length} ${rows.length === 1 ? 'entry' : 'entries'}`;
  return `${formatHours(all)} in total across ${entries} · ${formatHours(thisYear)} this year (${year}).`;
}

/** A new hours entry starts on today's date, as the person entering it sees the calendar. */
export function todayIso(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/* ---------------------------------------------------------- needs review */

/** A row flagged for review — the API sends needs_review as true/false (or 1/0). */
export const isFlagged = (row: Record<string, unknown>) => row.needs_review === true || row.needs_review === 1;

/** The list query for "Needs review" (?needs_review=1), or the query unchanged. */
export function withReview<T extends Record<string, unknown>>(query: T, on: boolean): T & { needs_review?: number } {
  return on ? { ...query, needs_review: 1 } : query;
}

/**
 * A picker narrowed by another field (an outcome's Assistance offers only its
 * Client's awards) is emptied when that field changes: the award chosen for
 * the old client is not one of the new client's, and the save was refused
 * for it (clicked, 10 Oct).
 */
export function withDependentsCleared(
  fields: FieldDef[], next: Record<string, unknown>, changed: string, before: unknown,
): Record<string, unknown> {
  if (String(next[changed] ?? '') === String(before ?? '')) return next;
  const out = { ...next };
  for (const f of fields) if (f.pickerFilter?.from === changed) out[f.key] = '';
  return out;
}
