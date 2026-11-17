/**
 * forgePersonOutcome.ts - what happened to the person when a client or a
 * volunteer was saved, in one sentence.
 *
 * Every client and volunteer belongs to a person (People). Saving one either
 * joins an existing person (same email or phone), or makes a new one and flags
 * it when another person looks like the same human, or (on an edit) leaves the
 * person's own value alone when it came from somewhere else. The API returns
 * which, so a screen can say so - its own comment: a UI that merged a new
 * client into someone else's record invisibly "would be worse than no
 * write-through at all". The Portal ignored it: creating "Wren Mergetest"
 * beside an existing Wren Mergetest flagged a possible duplicate and the screen
 * said nothing (click test, 2026-10-10). Pure, so the sentences are tested.
 */

export interface PersonCandidate { person_id: number | string; full_name: string; matched_on?: string; mergeable?: boolean }

/** The API's answer on create (lib/personSync.js syncPersonOnCreate). */
export interface PersonCreateOutcome {
  person_id: number | string;
  action: 'merged' | 'created';
  needs_review: boolean;
  review_kind?: string | null;
  review_reason?: string | null;
  candidates?: PersonCandidate[];
}

/** The API's answer on an edit (syncPersonOnUpdate). */
export interface PersonUpdateOutcome {
  person_id: number | string;
  updated?: string[];
  conflicts?: string[];
}

export type PersonOutcome = PersonCreateOutcome | PersonUpdateOutcome;

const MATCHED: Record<string, string> = {
  email: 'email address', phone: 'phone number', 'email+phone': 'email address and phone number',
};
const words = (cols: string[]) => cols.map((c) => c.replace(/_/g, ' '));
const joinAnd = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const sentence = (s: string) => (/[.!?]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);

/**
 * The sentence for a save, or null when there is nothing to say (a new person
 * with no look-alike, or an edit that copied cleanly). `record` is the record
 * type's own word, lower case ("client", or "participant" once renamed).
 */
export function personOutcomeNotice(o: PersonOutcome | null | undefined, record: string): string | null {
  if (!o) return null;
  if ('action' in o) {
    if (o.action === 'merged') {
      const who = o.candidates?.find((c) => String(c.person_id) === String(o.person_id));
      const name = who ? `${who.full_name} (#${o.person_id})` : `person #${o.person_id}`;
      const how = who?.matched_on ? ` - the ${MATCHED[who.matched_on] ?? who.matched_on.replace(/\+/g, ' and ')} matched` : '';
      const base = `This ${record} was linked to the existing person ${name} in People${how}, so it shares their gifts, roles and notes.`;
      return o.needs_review && o.review_reason ? `${base} Check it: ${sentence(o.review_reason)}` : base;
    }
    if (o.needs_review) {
      const why = o.review_reason ? sentence(o.review_reason) : 'Another person looks like the same human.';
      return `${why} A separate person was added for this ${record}; if it is the same person, open People and merge the two.`;
    }
    return null;
  }
  if (o.conflicts?.length) {
    const f = joinAnd(words(o.conflicts));
    return `Saved. The ${f} on the person in People came from another record, so it was left as it was and the person is flagged for review.`;
  }
  return null;
}
