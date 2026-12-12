// contactPointsCard: the rules of the "Emails and phones" card on a record (pure).
//
// Shared Add contact drawer (scope SCOPE_ADD_CONTACT_SHARED_2026-11-17, mockup section 3:
// "Extra emails and phones: labeled rows on the person or the business. The first one is
// the main one, used for sends and invoices. Where you see it afterwards: the record's
// contact box"). LUMEN answers GET /api/v1/customers/:kind/:id/contact-points with the
// saved rows and the old columns laid over them, Main first per kind; PUT takes the
// whole list back and copies each kind's first row to the column every sender reads.
import {
  EMAIL_LABELS, PHONE_LABELS, BUSINESS_POINT_LABELS, businessPointKind, looksLikeEmail,
  type PointRow,
} from "./addCustomerModel";

export interface SavedPoint {
  id: number | null;
  kind: "email" | "phone";
  label: string | null;
  value: string;
  is_main: boolean;
  sort_order: number;
}

export type CardKind = "company" | "person";

/** The edit boxes a card opens with: a person keeps emails and phones apart; a business has one mixed list. */
export interface CardEdit { emails: PointRow[]; phones: PointRow[]; mixed: PointRow[] }

const t = (v: unknown) => String(v ?? "").trim();

/** Rows to print, Main first per kind, emails before phones (LUMEN's order). */
export function printedRows(points: readonly SavedPoint[]): { kind: "email" | "phone"; label: string; value: string; main: boolean }[] {
  return points
    .filter((p) => t(p.value))
    .map((p) => ({ kind: p.kind, label: t(p.label) || (p.kind === "email" ? "Email" : "Phone"), value: t(p.value), main: !!p.is_main }));
}

export function editFrom(points: readonly SavedPoint[], kind: CardKind): CardEdit {
  const rows = (k: "email" | "phone") => points.filter((p) => p.kind === k && t(p.value)).map((p) => ({ label: t(p.label) || (k === "email" ? "Work" : "Mobile"), value: t(p.value) }));
  const emails = rows("email");
  const phones = rows("phone");
  if (kind === "company") {
    // A business: phones first (Office phone is its Main), then emails (Billing email).
    const mixed = [...phones.map((r) => ({ ...r, label: /phone/i.test(r.label) || r.label === "Other" ? r.label : "Office phone" })),
      ...emails.map((r) => ({ ...r, label: /email/i.test(r.label) || r.label === "Other" ? r.label : "Billing email" }))];
    return { emails: [], phones: [], mixed: mixed.length ? mixed : [{ label: "Office phone", value: "" }] };
  }
  return {
    emails: emails.length ? emails : [{ label: EMAIL_LABELS[0], value: "" }],
    phones: phones.length ? phones : [{ label: PHONE_LABELS[0], value: "" }],
    mixed: [],
  };
}

/** The PUT body: the first row of each kind is Main. Blank rows are dropped. */
export function putBody(edit: CardEdit, kind: CardKind): { points: { kind: "email" | "phone"; label: string; value: string }[] } {
  const typed = (rows: PointRow[]) => rows.map((r) => ({ label: t(r.label), value: t(r.value) })).filter((r) => r.value);
  if (kind === "company") {
    const rows = typed(edit.mixed).map((r) => ({ kind: businessPointKind(r), ...r }));
    return { points: [...rows.filter((r) => r.kind === "email"), ...rows.filter((r) => r.kind === "phone")] };
  }
  return {
    points: [
      ...typed(edit.emails).map((r) => ({ kind: "email" as const, ...r })),
      ...typed(edit.phones).map((r) => ({ kind: "phone" as const, ...r })),
    ],
  };
}

/** The sentence that stops Save, or null. */
export function editProblem(edit: CardEdit, kind: CardKind): string | null {
  const body = putBody(edit, kind);
  const bad = body.points.find((p) => p.kind === "email" && !looksLikeEmail(p.value));
  return bad ? `Enter a complete email address, like name@example.com (${bad.value}).` : null;
}

export const CARD_LABELS = { email: EMAIL_LABELS, phone: PHONE_LABELS, business: BUSINESS_POINT_LABELS } as const;
