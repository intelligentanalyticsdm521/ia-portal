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
}

const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const empty = (v: string | null) => v === null || v === '';
/** The id:amount form the fund split was recorded in before it named the funds. */
const FUND_IDS = /^\d+:[\d.]+(, \d+:[\d.]+)*$/;

/**
 * The words after the person's name. `fieldLabel` is the field's name on the
 * form; `hideValues` is for a field whose values are ids (Assigned to), where
 * the line says what changed but never shows the ids.
 */
export function describeActivity(a: HistoryRow, fieldLabel?: string | null, opts: { hideValues?: boolean } = {}): string {
  const label = fieldLabel || (a.field_name ? a.field_name.replace(/_/g, ' ') : '');
  const from = a.old_value;
  const to = a.new_value;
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
