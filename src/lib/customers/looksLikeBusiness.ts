// looksLikeBusiness — the words of the "These look like businesses" list (scope section 4).
// Pure: the panel (components/customers/LooksLikeBusinessPanel.tsx) draws what LUMEN's
// dry run answers; this file only says each signal in plain words.

export type LooksLikeSignal = "first_name_is_company" | "no_person_name" | "stand_in_name" | "company_text_no_record";

export interface LooksLikeRow {
  contact_id: number;
  legacy_oliver_uuid?: string | null;
  name: string | null;
  company: string | null;
  email?: string | null;
  signal: LooksLikeSignal;
  /** LUMEN's sentence of what will happen to this record. */
  says: string;
  existing_account_id?: number | null;
  /** The business it will be filed under, when one is already here. */
  existing_account_name?: string | null;
  is_oliver_customer?: boolean | number;
  /** false = a stand-in name with no business name on the record: nothing to make yet. */
  can_make?: boolean;
  placeholder_main?: boolean;
}

export interface MadeRow {
  contact_id: number;
  account_id: number;
  created_company: boolean;
  placeholder_main: boolean;
  role?: string;
}

/** Why a record is on the list. */
export const SIGNAL_WORDS: Record<LooksLikeSignal, string> = {
  first_name_is_company: "The first name is the company name.",
  no_person_name: "There is no person's name, only a business name.",
  stand_in_name: "The name is a stand-in, not a real person.",
  company_text_no_record: "A company is typed on this person and there is no company record for it.",
};

/** One line per record made, shown with its Undo.
 *  name: the business made, or (filed under one you had) the person's name; filedUnder: that business.
 *  The role is the one LUMEN saved: a business that already had a Primary gets a Working contact
 *  (D-LOOKS-LIKE-FILED-UNDER-WORDS, 19 Nov 2026). */
export function madeSentence(name: string, m: MadeRow, filedUnder?: string | null): string {
  const what = m.created_company
    ? `${name} is now a business.`
    : `${name} is now filed under ${filedUnder ? `${filedUnder}, ` : ""}the business you already had.`;
  if (m.placeholder_main) return `${what} Main contact not known yet.`;
  if (!m.created_company && m.role && m.role !== "primary") return `${what} The person is a Working contact there.`;
  return `${what} The person is its Primary contact.`;
}

/** The two names the made line needs, kept when Make is pressed (the row leaves the list after). */
export function madeLabels(r: LooksLikeRow): { name: string; filedUnder: string | null } {
  if (r.existing_account_id) return { name: r.name || r.company || "This record", filedUnder: r.existing_account_name || null };
  return { name: r.company || r.name || "This record", filedUnder: null };
}
