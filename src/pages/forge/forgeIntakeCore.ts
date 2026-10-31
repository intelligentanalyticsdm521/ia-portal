/**
 * forgeIntakeCore.ts — what the Intake screen says and offers (HESTIA Phase 3,
 * scope D6), kept free of React, the router and import.meta.env so the words
 * and the rules are tested directly (test/forge-intake.test.mjs).
 *
 * THE API ENFORCES; THIS ONLY MIRRORS. forge-api allows a request exactly
 * these steps — new -> reviewing -> accepted | declined | withdrawn — and
 * refuses anything else in words (lib/intakeRules.js there). The screen offers
 * only the steps the API would take, so a person is never handed a button that
 * can only be refused; if it is refused anyway (someone else moved it first),
 * the API's own sentence is shown beside the button.
 *
 * Only type imports from the API client — erased when the tests transpile.
 */
import type { IntakeCounts, IntakeSettings, IntakeStatus, IntakeStepResult } from '../../lib/forgeApi';
import { personOutcomeNotice } from './forgePersonOutcome';

/* ---------------------------------------------------------------- words */

export const INTAKE_STATUSES: IntakeStatus[] = ['new', 'reviewing', 'accepted', 'declined', 'withdrawn'];

export const STATUS_LABEL: Record<IntakeStatus, string> = {
  new: 'New', reviewing: 'Reviewing', accepted: 'Accepted', declined: 'Declined', withdrawn: 'Withdrawn',
};

/** For the record form and the list: how a request came in (the scope's "staff entry, phone, referral,
    website"). 'website' is written only by the website form. */
export const INTAKE_SOURCE_OPTIONS: Array<{ value: string; label: string; formHidden?: boolean }> = [
  { value: 'staff', label: 'Entered by staff' },
  { value: 'phone', label: 'By phone' },
  { value: 'referral', label: 'Referral' },
  { value: 'website', label: 'Website form', formHidden: true },
];

export const INTAKE_STATUS_OPTIONS = INTAKE_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }));

/** The pill colour for each status: new waits for someone (amber), accepted is done well (green), declined red. */
export const INTAKE_TONE: Record<IntakeStatus, 'slate' | 'green' | 'amber' | 'red'> = {
  new: 'amber', reviewing: 'slate', accepted: 'green', declined: 'red', withdrawn: 'slate',
};

export const isIntakeStatus = (v: unknown): v is IntakeStatus =>
  typeof v === 'string' && (INTAKE_STATUSES as string[]).includes(v);

/** The chip a link asks for (?status=new from the Overview tile), or New. */
export const chipFromUrl = (v: string | null | undefined): IntakeStatus => (isIntakeStatus(v) ? v : 'new');

/** "New (3)" — a count the API has not given yet is left off rather than shown as 0. */
export function chipLabel(status: IntakeStatus, counts: IntakeCounts | null | undefined): string {
  const n = counts?.[status];
  return typeof n === 'number' ? `${STATUS_LABEL[status]} (${n.toLocaleString()})` : STATUS_LABEL[status];
}

/* ---------------------------------------------------------------- steps */

export type IntakeStep = Exclude<IntakeStatus, 'new'>;

/** The buttons a request offers, in order. Nothing for someone who cannot write, nothing once decided. */
export function stepsFor(status: unknown, canWrite: boolean): Array<{ step: IntakeStep; label: string; primary?: boolean }> {
  if (!canWrite) return [];
  if (status === 'new') return [{ step: 'reviewing', label: 'Start reviewing', primary: true }];
  if (status === 'reviewing') {
    return [
      { step: 'accepted', label: 'Accept', primary: true },
      { step: 'declined', label: 'Decline' },
      { step: 'withdrawn', label: 'Withdraw' },
    ];
  }
  return [];
}

/** A decided request keeps its details as they came in (the API refuses an edit). */
export const editableRequest = (status: unknown) => status === 'new' || status === 'reviewing';

/** Under the Overview's "New intake requests" count. At 0 it said "Waiting for someone to review them" (clicked, 10 Oct). */
export function newRequestsHint(n: number): string {
  if (n <= 0) return 'None waiting';
  return n === 1 ? 'Waiting for someone to review it' : 'Waiting for someone to review them';
}

/** The confirm step before Accept. `clientWord` is the organization's word for a client, lower case. */
export function acceptConfirmText(name: unknown, clientWord = 'client'): string {
  const who = String(name ?? '').trim() || 'this person';
  return `This creates a ${clientWord} named ${who}. Their details are copied from this request, and the request is marked accepted.`;
}

export const WITHDRAW_CONFIRM = "Mark this request withdrawn? Once it's withdrawn it can't be changed.";

export const REASON_MAX = 1000;

/** What is wrong with a decline reason, or null. The API says the same; this saves the round trip. */
export function declineReasonProblem(text: unknown): string | null {
  const t = String(text ?? '').trim();
  if (!t) return 'Say why this request is being declined.';
  if (t.length > REASON_MAX) return `Keep the reason to ${REASON_MAX} characters or fewer.`;
  return null;
}

const joinAnd = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/**
 * Said on the new client when it opens after Accept: that it was made, whose
 * it is, what happened to its person (forgePersonOutcome.ts — the same
 * sentence a client typed on the Clients screen gets), and any field of the
 * organization's own that still has to be filled in.
 */
export function acceptedNotice(result: IntakeStepResult | null | undefined, clientWord = 'client'): string {
  const c = result?.data?.client;
  const name = c?.full_name?.trim() || 'This person';
  const parts = [`Accepted. ${name} is now a ${clientWord}${c?.assigned_user_id ? ', assigned to you' : ''}.`];
  const person = result?.person;
  const said = personOutcomeNotice(person, clientWord);
  if (said) parts.push(said);
  else if (person && 'action' in person && person.action === 'created') parts.push('A new person was added to People for them.');
  const missing = c?.missing_fields ?? [];
  if (missing.length) parts.push(`Fill in ${joinAnd(missing)} on this ${clientWord}.`);
  return parts.join(' ');
}

/** One line saying how a decided request was decided, or null while it is open. `when` formats the date. */
export function decidedLine(row: Record<string, unknown> | null | undefined, when: (v: unknown) => string): string | null {
  if (!row) return null;
  const by = row.decided_by ? ` by ${String(row.decided_by)}` : '';
  const on = row.decided_at ? ` on ${when(row.decided_at)}` : '';
  switch (row.status) {
    case 'accepted': return `Accepted${on}${by}.`;
    case 'declined': return `Declined${on}${by}.${row.decline_reason ? ` Reason: ${String(row.decline_reason)}` : ''}`;
    case 'withdrawn': return `Withdrawn${on}${by}.`;
    default: return null;
  }
}

/* --------------------------------------------------------- the switch */

/** Said where Intake would be when the organization has it off. */
export function intakeOffNotice(canTurnOn: boolean): string {
  return canTurnOn
    ? "Intake isn't turned on for your organization. Turn it on in Organization Setup."
    : "Intake isn't turned on for your organization. An administrator can turn it on in Organization Setup.";
}

/** Said where Intake would be when the organization's setting could not be read. */
export const INTAKE_UNREADABLE = "Intake couldn't be opened just now. Reload the page in a minute.";

/** Today's date where the person is, as YYYY-MM-DD — the default "Received" for a request typed in now. */
export function localToday(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The menu and the Overview show intake only once it is known to be on — it is off until an administrator says otherwise. */
export const intakeShown = (settings: Pick<IntakeSettings, 'enabled'> | null | undefined) => Boolean(settings?.enabled);

export function intakeSwitchLine(enabled: boolean): string {
  return enabled
    ? 'Intake is on. Requests for help wait in the Intake queue until someone reviews them and accepts, declines or withdraws them.'
    : 'Intake is off. Turn it on to keep requests for help in one queue, review them, and accept them as clients.';
}

/* ------------------------------------------------------------ the key */

export const KEY_PURPOSE = 'For a website form, later. Keep it secret.';
export const KEY_SHOWN_ONCE = "Copy this key now and keep it somewhere safe. It won't be shown again.";
export const KEY_REPLACE_WARNING = 'Replacing the key stops the old one working straight away. Anything that uses it will need the new key.';

export function keyStatusLine(key: IntakeSettings['key'], when: (v: unknown) => string): string {
  if (!key?.set) return 'No key has been made yet.';
  const on = key.set_at ? ` on ${when(key.set_at)}` : '';
  const by = key.set_by ? ` by ${key.set_by}` : '';
  return `A key ending ${key.hint ?? '····'} was made${on}${by}.`;
}

/* ----------------------------------------------- the hand-over to Clients */

/** A sentence one screen hands to the next with the record it opens (router state). */
export interface ForgeNotice { id: string; text: string }

type HandedOver = { forgeNotice?: Partial<ForgeNotice> | null } | null | undefined;

export function noticeFromState(state: unknown): ForgeNotice | null {
  const n = (state as HandedOver)?.forgeNotice;
  if (!n || typeof n !== 'object') return null;
  if ((typeof n.id !== 'string' && typeof n.id !== 'number') || typeof n.text !== 'string' || !n.text.trim()) return null;
  return { id: String(n.id), text: n.text };
}
