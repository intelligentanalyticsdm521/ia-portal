/**
 * forgeHistory.ts - one History line in plain words.
 *
 * The API records each change as an action code, the field, and the value
 * before and after (hestia.activity). The History tab printed those as they
 * were, so a merge read "merged from Wren (#20614) to Merged in Wren (#20614):
 * 1 donation moved here", a cleared flag read "review_cleared needs_review
 * from 1 to 0", and a gift's funds read "to 4:15, 2:10" (click test,
 * 2026-10-10). Pure, so the wording is tested.
 */

export interface HistoryRow {
  action: string;
  field_name: string | null;
  old_value: string | null;
  new_value: string | null;
  /** For a reference field: the record's name, from the API (null when it may not be shown). */
  old_label?: string | null;
  new_label?: string | null;
}

const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
/* A stored day ("2026-10-29") and a stored amount ("400") read as words in a
   History line: "set meeting date to Oct 29, 2026", "changed Value from
   $400.00 to $300.00" (found clicking 11 Oct). */
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
export const historyDay = (v: string): string => (ISO_DAY.test(v)
  ? new Date(`${v}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
  : v);
const USD = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const historyMoney = (v: string): string => (/^-?\d+(\.\d+)?$/.test(v.trim()) ? USD.format(Number(v)) : v);
const empty = (v: string | null) => v === null || v === '';
/** The id:amount form the fund split was recorded in before it named the funds. */
const FUND_IDS = /^\d+:[\d.]+(, \d+:[\d.]+)*$/;

/**
 * The words after the person's name. `fieldLabel` is the field's name on the
 * form; `hideValues` is for a field whose values are ids (Assigned to), where
 * the line says what changed but never shows the ids.
 */
export function describeActivity(
  a: HistoryRow, fieldLabel?: string | null, opts: { hideValues?: boolean; words?: (v: string) => string } = {},
): string {
  const label = fieldLabel || (a.field_name ? a.field_name.replace(/_/g, ' ') : '');
  /* A 'choice' field stores a value (not_achieved) and shows its words (Not
     achieved); the History says the words too (Wave 2 verifier, 10 Oct). */
  const say = (v: string | null) => (v === null || v === undefined || v === '' ? v
    : opts.words ? opts.words(v) : historyDay(v));
  /* A reference (client, provider, award ...) reads by name: the API sends
     old_label / new_label (found clicking, 10 Oct 2026: "changed Client from
     20939 to 21241"). Two records with one name add their numbers; a client
     the viewer may not see is "another client"; no name found is "#id". */
  const named = a.action === 'updated' && (a.old_label !== undefined || a.new_label !== undefined);
  const refWord = (label: string | null | undefined, value: string | null) => {
    if (value === null || value === undefined || value === '') return value;
    if (label) return label;
    return a.field_name === 'client_id' ? 'another client' : `#${value}`;
  };
  const sameName = named && a.old_label && a.old_label === a.new_label;
  const from = named
    ? (sameName ? `${a.old_label} (#${a.old_value})` : refWord(a.old_label, a.old_value))
    : a.action === 'updated' ? say(a.old_value) : a.old_value;
  const to = named
    ? (sameName ? `${a.new_label} (#${a.new_value})` : refWord(a.new_label, a.new_value))
    : a.action === 'updated' ? say(a.new_value) : a.new_value;
  switch (a.action) {
    case 'created':
      if (to === 'imported') return 'added this record from an import';
      return to ? `created this record for ${to}` : 'created this record';
    /* A client or volunteer joined to this person when it was saved. */
    case 'linked': return to ? `linked ${to} to this record` : 'linked a record to this one';
    case 'archived': return 'archived this record';
    case 'restored': return 'restored this record';
    case 'note_added': return 'added a note';
    /* A merge is recorded as one finished sentence: "Merged in Wren (#20614):
       1 donation moved here; filled in: phone". */
    case 'merged':
      return to ? lowerFirst(to) : 'merged another record into this one';
    case 'merged_into':
      return to ? lowerFirst(to) : 'merged this record into another and archived it';
    case 'review_cleared': return 'confirmed this record and cleared "Needs review"';
    /* Intake (Phase 3, D6). A request's steps, and the client it became. */
    case 'received': return 'sent in this request';
    case 'review_started': return 'started reviewing this request';
    case 'accepted': return to ? `accepted this request and created ${to}` : 'accepted this request';
    case 'declined': return empty(to) ? 'declined this request' : `declined this request: ${to}`;
    case 'withdrawn': return 'marked this request withdrawn';
    case 'created_from_intake': return to ? `created this record from ${to}` : 'created this record from an intake request';
    case 'intake_key_created': return to ? `made the website form's key (${to})` : "made the website form's key";
    case 'intake_key_replaced': return to ? `replaced the website form's key (now ${to})` : "replaced the website form's key";
    /* Documents on a record (Phase 3, D10): the file's name is the value. */
    case 'document_added': return to ? `added the document “${to}”` : 'added a document';
    case 'document_archived': return to ? `archived the document “${to}”` : 'archived a document';
    case 'document_restored': return to ? `brought back the document “${to}”` : 'brought back a document';
    /* Board review (Phase 3, D11). On an award: the decision Apply wrote, and
       the review it came from (field_name holds the review's title). */
    case 'board_decision':
      return a.field_name
        ? `applied the board's decision from “${a.field_name}”: ${to ?? 'no decision'}`
        : `applied the board's decision: ${to ?? 'no decision'}`;
    /* On a review: the awards, the board's decisions and each step. An award
       is named "A-12 for Robin Vale" (the value, or field_name on a decision). */
    case 'award_added': return to ? `put ${to} on this review` : 'put an award on this review';
    case 'award_removed': return to ? `took ${to} off this review` : 'took an award off this review';
    case 'review_opened': return "opened this review for the board's decisions";
    case 'decision_recorded':
      if (!a.field_name) return `recorded a decision: ${to ?? 'none'}`;
      return empty(from)
        ? `recorded the board's decision on ${a.field_name}: ${to}`
        : `changed the board's decision on ${a.field_name} from ${from} to ${to}`;
    case 'review_decided': return to ? `marked this review decided (${to})` : 'marked this review decided';
    case 'review_applied': return to ? `applied the board's decisions to the awards (${to})` : "applied the board's decisions to the awards";
    /* Payments on assistance (Phase 3, stream P: D14). On the award: the
       payment in words, "$500.00 on Oct 10, 2026 by Check". */
    case 'payment_added': return to ? `recorded a payment of ${to}` : 'recorded a payment';
    /* Archiving and bringing back a payment are said on its award too (lead, 10 Oct 2026). */
    case 'payment_archived': return to ? `archived a payment of ${to}` : 'archived a payment';
    case 'payment_restored': return to ? `brought back a payment of ${to}` : 'brought back a payment';
    /* Email (Phase 3, D18), on the donor: field_name is the acknowledgement's
       number, the value the address it went (or would go) to. */
    case 'acknowledgement_queued': {
      const which = a.field_name ? `acknowledgement ${a.field_name}` : 'an acknowledgement';
      return to ? `put ${which} in Waiting to send, for ${to}` : `put ${which} in Waiting to send`;
    }
    case 'acknowledgement_emailed': {
      const which = a.field_name ? `acknowledgement ${a.field_name}` : 'an acknowledgement';
      return to ? `emailed ${which} to ${to}` : `emailed ${which}`;
    }
    case 'acknowledgement_not_sent': {
      const which = a.field_name ? `acknowledgement ${a.field_name}` : 'an acknowledgement';
      return `pressed Send on ${which}, but it was not sent: this person's email preferences don't allow it`;
    }
    case 'acknowledgement_discarded':
      return a.field_name ? `discarded the email for acknowledgement ${a.field_name} without sending it` : 'discarded an acknowledgement email without sending it';
    /* A scheduled report's run (on the schedule): the value is what it did. */
    case 'report_emailed': return to ? `ran the scheduled email: ${lowerFirst(to)}` : 'ran the scheduled email';
    case 'updated': {
      if (a.field_name === 'designations') {
        if (empty(to)) return 'took this gift out of every fund';
        return FUND_IDS.test(String(to)) ? 'changed which funds this gift is in' : `placed this gift in ${to}`;
      }
      if (to === 'imported') return `updated ${label} from an import`;
      /* An id-valued field (Assigned to) says what changed, never the ids;
         "changed Assigned to" read as broken English (2026-10-10). */
      if (opts.hideValues) {
        if (empty(to)) return /^assigned to$/i.test(label) ? 'took the assignment off' : `cleared ${label}`;
        return /^assigned to$/i.test(label) ? 'changed who this is assigned to' : `changed ${label}`;
      }
      if (empty(from)) return empty(to) ? `changed ${label}` : `set ${label} to ${to}`;
      if (empty(to)) return `cleared ${label} (was ${from})`;
      return `changed ${label} from ${from} to ${to}`;
    }
    default:
      return [a.action.replace(/_/g, ' '), label].filter(Boolean).join(' ');
  }
}
