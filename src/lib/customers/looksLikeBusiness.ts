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

/** One line per record made, shown with its Undo. */
export function madeSentence(name: string, m: MadeRow): string {
  const what = m.created_company ? `${name} is now a business.` : `${name} is now filed under the business you already had.`;
  return m.placeholder_main ? `${what} Main contact not known yet.` : `${what} The person is its Primary contact.`;
}
