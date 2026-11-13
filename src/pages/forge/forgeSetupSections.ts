/**
 * forgeSetupSections — the list on the left of Organization Setup (HESTIA,
 * mockup D5 passed 13 Nov 2026: "We don't want tons of scrolling").
 *
 * The page was one 3,200 px column of nine cards. It is now a list of eight
 * sections in three groups (the website form key lives inside Intake
 * requests), each with a short status worked out from the real settings, and
 * only the chosen section shows on the right. The choice is kept in the
 * address (?section=legal) so a link and a reload land on it.
 *
 * Pure: no React, so the order, the words and the statuses are tested by
 * importing this file (test/forge-setup-sections.test.mjs).
 */
import type { OrgSettings } from '../../lib/forgeApi';
import { FORM_SWITCHES } from './forgePeople';
import { capDraftFrom, moneyText } from './forgeProgram';
import { zoneWords } from './forgeEmail';

export type SetupSectionId = 'legal' | 'fiscal' | 'receipt' | 'forms' | 'intake' | 'limit' | 'donate' | 'fin';

export interface SetupSection { id: SetupSectionId; label: string }
export interface SetupGroup { label: string; sections: SetupSection[] }

/** The mockup's three groups and eight rows, in its order. */
export const SETUP_GROUPS: SetupGroup[] = [
  {
    label: 'Your organization',
    sections: [
      { id: 'legal', label: 'Legal identity' },
      { id: 'fiscal', label: 'Fiscal year and time zone' },
      { id: 'receipt', label: 'Receipt wording' },
    ],
  },
  {
    label: 'Clients and intake',
    sections: [
      { id: 'forms', label: 'What your forms ask' },
      { id: 'intake', label: 'Intake requests' },
      { id: 'limit', label: 'Yearly assistance limit' },
    ],
  },
  {
    label: 'Money',
    sections: [
      { id: 'donate', label: 'Taking donations' },
      { id: 'fin', label: 'Financial statements' },
    ],
  },
];

export const SETUP_SECTION_IDS: SetupSectionId[] = SETUP_GROUPS.flatMap((g) => g.sections.map((s) => s.id));

export const sectionLabel = (id: SetupSectionId): string =>
  SETUP_GROUPS.flatMap((g) => g.sections).find((s) => s.id === id)?.label ?? '';

/** Which rows this organization's HESTIA offers (a section whose feature is not released is not listed). */
export interface SetupOffered { forms: boolean; intake: boolean; limit: boolean }

export function offeredGroups(offered: SetupOffered): SetupGroup[] {
  return SETUP_GROUPS
    .map((g) => ({ ...g, sections: g.sections.filter((s) => (s.id === 'forms' || s.id === 'intake' || s.id === 'limit') ? offered[s.id] : true) }))
    .filter((g) => g.sections.length > 0);
}

/** ?section=… read back: an unknown or unoffered value, or none, is the first row. */
export function pickSection(param: string | null | undefined, groups: SetupGroup[] = SETUP_GROUPS): SetupSectionId {
  const ids = groups.flatMap((g) => g.sections.map((s) => s.id));
  return (ids as string[]).includes(param ?? '') ? (param as SetupSectionId) : ids[0];
}

/**
 * The fields each of the three typed sections saves on its own Save. The form
 * switches, the yearly limit, intake, the charity-rate buttons and the import
 * log keep their own saves, exactly as before.
 */
export const SECTION_FIELDS = {
  legal: ['legal_name', 'ein', 'website', 'street', 'city', 'state_province', 'postal_code', 'phone', 'email'],
  fiscal: ['fiscal_year_start_month', 'time_zone'],
  receipt: ['receipt_signer_name', 'receipt_signer_title', 'receipt_prefix', 'receipt_statement'],
} as const satisfies Record<'legal' | 'fiscal' | 'receipt', ReadonlyArray<keyof OrgSettings>>;

export type TypedSection = keyof typeof SECTION_FIELDS;

const norm = (v: unknown) => (v === null || v === undefined ? '' : String(v));

/** True when what is typed in a section differs from what was last saved. */
export function sectionDirty(section: TypedSection, draft: Partial<OrgSettings>, saved: Partial<OrgSettings>): boolean {
  return SECTION_FIELDS[section].some((k) => norm(draft[k]) !== norm(saved[k]));
}

/** Only the section's own fields, for its Save. */
export function sectionBody(section: TypedSection, values: Partial<OrgSettings>): Partial<OrgSettings> {
  const out: Record<string, unknown> = {};
  for (const k of SECTION_FIELDS[section]) if (k in values) out[k] = values[k];
  return out as Partial<OrgSettings>;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

export type PillTone = 'slate' | 'green' | 'amber' | 'red';
export interface SectionStatus { text: string; tone: PillTone }

export interface StatusInputs {
  /** The settings as last saved (not the typing). */
  saved: Partial<OrgSettings>;
  /** null until the intake setting is read. */
  intakeOn: boolean | null;
  /** null until the payment account is read. */
  stripeConnected: boolean | null;
  periods: number;
}

/** The short pill beside each row, from the real settings. */
export function sectionStatus(id: SetupSectionId, s: StatusInputs): SectionStatus | null {
  const v = s.saved;
  switch (id) {
    case 'legal':
      return v.legal_name && v.ein ? { text: 'Set', tone: 'green' } : { text: 'Not set yet', tone: 'amber' };
    case 'fiscal': {
      const m = Number(v.fiscal_year_start_month ?? 1);
      const month = MONTHS[(m >= 1 && m <= 12 ? m : 1) - 1];
      return { text: `${month} · ${zoneWords(v.time_zone).replace(/ time$/, '')}`, tone: 'green' };
    }
    case 'receipt':
      return v.receipt_signer_name && v.receipt_statement ? { text: 'Set', tone: 'green' } : { text: 'Not set yet', tone: 'amber' };
    case 'forms': {
      const on = FORM_SWITCHES.filter((sw) => v[sw.key] === true).length;
      return { text: `${on} of ${FORM_SWITCHES.length} on`, tone: 'slate' };
    }
    case 'intake':
      if (s.intakeOn === null) return null;
      return s.intakeOn ? { text: 'On', tone: 'green' } : { text: 'Off', tone: 'slate' };
    case 'limit': {
      const d = capDraftFrom(v as Record<string, unknown>);
      return d.on ? { text: moneyText(Number(d.amount)).replace(/\.00$/, ''), tone: 'green' } : { text: 'Off', tone: 'slate' };
    }
    case 'donate':
      if (s.stripeConnected === null) return null;
      return s.stripeConnected ? { text: 'Stripe connected', tone: 'green' } : { text: 'Not connected', tone: 'amber' };
    case 'fin':
      return s.periods === 0 ? { text: 'None yet', tone: 'slate' }
        : { text: `${s.periods} ${s.periods === 1 ? 'period' : 'periods'}`, tone: 'slate' };
    default:
      return null;
  }
}

/** Said in place of the status when a section holds typing that is not saved. */
export const UNSAVED_STATUS: SectionStatus = { text: 'Unsaved changes', tone: 'amber' };
